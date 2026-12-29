param([ValidateSet('Pair','Status','LightOn','LightOff','Check','Upload','Start','Pause','Resume','Cancel','Speed','Cooling','Nozzle','Bed','ClearFinished')][string]$Action='Status',
      [string]$Job='', [string]$Confirmation='', [int]$Value=-1, [switch]$LevelTrial)
$ErrorActionPreference='Stop'
if ($Action -notin 'Status','Check') {
    $policy=Get-Content -Raw -LiteralPath "$PSScriptRoot/private.json" | ConvertFrom-Json
    if ($policy.control -isnot [bool] -or !$policy.control) {throw 'Printer control disabled'}
}
if ($LevelTrial -and $Action -ne 'Start') {throw 'Level trial requires a reviewed panel start'}
if ($Action -eq 'Pair') {throw 'Use private server configuration'}
$c=Get-Content -Raw -LiteralPath "$PSScriptRoot/credential.json" | ConvertFrom-Json
$pair=[pscredential]::new($c.user,(ConvertTo-SecureString $c.checkCode -AsPlainText -Force))
$ip,$sn=$pair.UserName.Split('|',2)
if ($ip -notmatch '^(10\.\d+|192\.168|172\.(1[6-9]|2\d|3[01]))\.\d+\.\d+$' -or ([ipaddress]$ip).ToString() -ne $ip) {
    throw 'Expected a private IPv4 address'
}
function Invoke-CreatorRequest([ValidateSet('checkCode','detail','control','gcodeList','printGcode')]$Endpoint, $Payload) {
    $body=@{serialNumber=$sn;checkCode=$pair.GetNetworkCredential().Password}
    if ($Endpoint -eq 'printGcode') { $body += $Payload }
    elseif ($Payload) { $body.payload=$Payload }
    try {
        $reply=Invoke-RestMethod -Uri "http://${ip}:8898/$Endpoint" -Method Post -NoProxy -MaximumRedirection 0 -TimeoutSec 6 -ContentType 'application/json' -Body ($body | ConvertTo-Json -Depth 5 -Compress)
        if ($reply -is [string]) { $reply=ConvertFrom-Json $reply }
    } catch { throw 'Printer request failed. Check LAN mode and address.' }
    if ($reply.code -eq -2) { throw 'Kontrollera att LAN-läget är aktivt på skrivaren.' }
    if ($null -eq $reply.code -or $reply.code -ne 0) { throw 'Printer rejected request. Check pairing or firmware.' }
    if ($Endpoint -eq 'gcodeList') {return $reply.gcodeList}
    return $reply.detail
}
$null=Invoke-CreatorRequest checkCode
$info=Invoke-CreatorRequest detail
if ($info.pid -notin @('29','0x29','41') -or $info.nozzleTemps.Count -ne 4) { throw 'Could not verify Creator 5 Pro' }

if ($Action -eq 'ClearFinished') {
    if ($Confirmation -cne "CLEAR $Job" -or $Job -cnotmatch '^(Plate-[a-f0-9]{16}\.3mf|Stand-[a-f0-9]{16}\.gcode)$' -or
        $info.status -cne 'completed' -or $info.printFileName -cne $Job -or
        $null -eq $info.errorCode -or $info.errorCode -notin '','0' -or
        $info.targetPrintLayer -le 0 -or $info.printLayer -ne $info.targetPrintLayer -or
        $null -eq $info.platTargetTemp -or $info.platTargetTemp -ne 0 -or
        $info.nozzleTargetTemps.Count -ne 4 -or ($info.nozzleTargetTemps | Where-Object {$_ -ne 0} | Measure-Object).Count -ne 0) {
        throw 'Finished job changed or incomplete'
    }
    $null=Invoke-CreatorRequest control @{cmd='stateCtrl_cmd';args=@{action='setClearPlatform'}}
    foreach ($attempt in 1..4) {
        Start-Sleep -Milliseconds 650
        $after=Invoke-CreatorRequest detail
        if ($after.status -cne 'completed' -or $after.printFileName -cne $Job) {break}
    }
    $ok=$after.status -cin 'ready','idle' -and $after.printFileName -ceq '' -and $null -ne $after.errorCode -and $after.errorCode -in '','0'
    return @{action=$Action;confirmed=$ok;status=$after.status;firmware=$info.firmwareVersion}
}
if ($Action -in 'LightOn','LightOff') {
    # $Value is the integer control parameter. PowerShell names ignore case.
    $lightMode=if ($Action -eq 'LightOn') {'open'} else {'close'}
    if ($info.lightStatus -cne $lightMode) {
        $null=Invoke-CreatorRequest control @{cmd='lightControl_cmd';args=@{status=$lightMode}}
        foreach ($attempt in 1..3) {
            Start-Sleep -Milliseconds 350
            $info=Invoke-CreatorRequest detail
            if ($info.lightStatus -ceq $lightMode) {break}
        }
        if ($info.lightStatus -cne $lightMode) {throw 'Chamber light change unconfirmed'}
    }
}
$slot=@($info.matlStationInfo.slotInfos | Where-Object slotId -eq 1)
$blocks=@(
    if ($info.status -notin @('ready','idle')) {'printer_not_idle'}
    if ($null -eq $info.errorCode -or $info.errorCode -notin @('','0')) {'printer_error'}
    if ($slot.Count -ne 1 -or $slot[0].hasFilament -ne $true -or $slot[0].materialName -ne 'PETG') {'check_slot_1_PETG'}
)
if ($Action -in 'Pause','Resume','Cancel','Speed','Cooling','Nozzle','Bed') {
    if (!$Job -or $Job -cne $info.printFileName -or $info.status -notin 'printing','paused','pause') {throw 'Job changed or inactive'}
    if ($Action -eq 'Pause' -and $info.status -ne 'printing') {throw 'Not printing'}
    if ($Action -eq 'Cancel' -and $Confirmation -cne "CANCEL $Job") {throw 'Confirmation required'}
    if ($Action -notin 'Pause','Cancel' -and ($blocks -contains 'printer_error' -or $info.doorStatus -ne 'close')) {throw 'Check door or error'}
    if ($Action -eq 'Resume' -and ($info.status -notin 'paused','pause' -or $Confirmation -cne "RESUME $Job" -or ($Job -cnotmatch '^Plate-[a-f0-9]{16}\.3mf$' -and $blocks -contains 'check_slot_1_PETG'))) {throw 'Cannot resume'}
    if ($Job -cmatch '^Plate-([a-f0-9]{16})\.3mf$' -and $Action -eq 'Resume') {
        $current=Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot "jobs/$($Matches[1]).json") | ConvertFrom-Json
        if($current.tools.Count -notin @(1,2,3,4) -or $current.filename -cne $Job){throw 'Unknown plate'}
        foreach($t in $current.tools){
            $loaded=@($info.matlStationInfo.slotInfos | Where-Object slotId -eq $t.slotId)
            if($loaded.Count -ne 1 -or $loaded[0].hasFilament -ne $true -or $loaded[0].materialName -ne 'PETG' -or $loaded[0].materialColor -ne $t.slotColor){throw 'Check all selected slots'}
        }
    }
    if ($Action -in 'Pause','Resume','Cancel') {
        $verb=@{Pause='pause';Resume='continue';Cancel='cancel'}[$Action]
        $cmd=@{cmd='jobCtl_cmd';args=@{action=$verb;jobID=''}}
    } else {
        if ($info.status -ne 'printing' -or $info.printLayer -lt 1 -or $blocks -contains 'check_slot_1_PETG' -or $Job -cnotmatch '^Stand-[a-f0-9]{16}\.gcode$') {throw 'Requires active PETG job'}
        switch ($Action) {
            Speed {
                if ($Value -lt 30 -or $Value -gt 100) {throw 'Speed range'}
                $cmd=@{cmd='printerCtl_cmd';args=@{speed=$Value}}
            }
            Cooling {
                if ($Value -lt 0 -or $Value -gt 100) {throw 'Fan range'}
                $fan=$Value
                $cmd=@{cmd='printerCtl_cmd';args=@{coolingFan=$fan}}
            }
            Nozzle {
                if ($Value -lt 230 -or $Value -gt 250 -or $info.nozzleTargetTemps[0] -lt 220) {throw 'Nozzle range'}
                $cmd=@{cmd='temperatureCtl_cmd';args=@{nozzles=@($Value,-200,-200,-200);platform=-200;chamber=-200}}
            }
            Bed {
                if ($Value -lt 65 -or $Value -gt 85 -or $info.platTargetTemp -lt 60) {throw 'Bed range'}
                $cmd=@{cmd='temperatureCtl_cmd';args=@{nozzles=@(-200,-200,-200,-200);platform=$Value;chamber=-200}}
            }
        }
    }
    $null=Invoke-CreatorRequest control $cmd
    foreach($attempt in 1..3) {
        Start-Sleep -Milliseconds 750
        $after=Invoke-CreatorRequest detail
        $verified=switch ($Action) {
            Pause {$after.status -in 'paused','pause'}
            Resume {$after.status -eq 'printing'}
            Cancel {$after.status -in 'cancel','cancelled','canceled','ready','idle'}
            Speed {$after.printSpeedAdjust -eq $Value}
            Cooling {$after.coolingFanSpeed -eq $fan}
            Nozzle {$after.nozzleTargetTemps[0] -eq $Value}
            Bed {$after.platTargetTemp -eq $Value}
        }
        if ($Action -ne 'Cancel' -and $after.printFileName -cne $Job) {$verified=$false}
        if ($verified) {break}
    }
    return @{action=$Action;confirmed=[bool]$verified;status=$after.status;errorCode=$after.errorCode}
}
if ($Action -notin @('Check','Upload','Start')) {
    $info | Select-Object firmwareVersion,autoShutdown,autoShutdownTime,status,nozzleTemps,nozzleTargetTemps,platTemp,platTargetTemp,chamberTemp,chamberTargetTemp,chamberFanSpeed,internalFanStatus,externalFanStatus,lightStatus,errorCode,doorStatus,printFileName,printProgress,estimatedTime,printLayer,targetPrintLayer,printDuration,printSpeedAdjust,currentPrintSpeed,coolingFanSpeed,@{n='currentSlot';e={$_.matlStationInfo.currentSlot}},@{n='slots';e={$_.matlStationInfo.slotInfos}},@{n='blocks';e={$blocks}}
    return
}
if ($Job -cnotmatch '^[0-9a-f]{16}$') {throw 'Invalid job'}
if ($Action -eq 'Start' -and $info.autoShutdown -eq 'open') {throw 'Avbryt avstängningstimern före en ny utskrift.'}
$base=Join-Path $PSScriptRoot "jobs/$Job"
$meta=Get-Content -Raw -LiteralPath "$base.json" | ConvertFrom-Json
$multi=$meta.filename -ceq "Plate-$Job.3mf"
$ext=if($multi){'3mf'}else{'gcode'}
$filename=if($multi){"Plate-$Job.3mf"}else{"Stand-$Job.gcode"}
if ($multi) {
    if($meta.tools.Count -notin @(1,2,3,4) -or $info.doorStatus -ne 'close'){throw '1-4 tools and closed door required'}
    # Use the locally verified archive as the source of physical tool indices.
    $archive=[IO.Compression.ZipFile]::OpenRead("$base.3mf")
    try {
        $reader=[IO.StreamReader]::new($archive.GetEntry('Metadata/plate_1.json').Open())
        try {$plate=ConvertFrom-Json $reader.ReadToEnd()} finally {$reader.Dispose()}
    } finally {$archive.Dispose()}
    if($plate.filament_ids.Count -ne $meta.tools.Count -or $plate.filament_colors.Count -ne $meta.tools.Count){throw 'Wrong tool count'}
    $mapping=@(for($i=0;$i -lt $meta.tools.Count;$i++){
        $tool=$meta.tools[$i]
        $selected=$tool.toolId
        if ($selected -isnot [long] -and $selected -isnot [int]){throw 'Invalid tool index'}
        if ($selected -notin @(0,1,2,3) -or ($i -gt 0 -and $selected -le $meta.tools[$i-1].toolId)){throw 'Invalid mapping order'}
        if($plate.filament_ids[$i] -ne $selected -or $plate.filament_colors[$i] -ne $tool.fileColor){throw 'Archive mapping mismatch'}
        $physical=@($info.matlStationInfo.slotInfos | Where-Object slotId -eq ($selected+1))
        if ($tool.slotId -ne ($selected+1) -or $tool.fileColor -notmatch '^#[a-f0-9]{6}$' -or $tool.slotColor -notmatch '^#[a-f0-9]{6}$'){throw 'Invalid tool data'}
        if ($physical.Count -ne 1 -or $physical[0].hasFilament -ne $true -or $physical[0].materialName -ne 'PETG' -or $physical[0].materialColor -ne $tool.slotColor){throw "Check PETG and color M$($selected+1)"}
        @{toolId=$selected;slotId=($selected+1);materialName='PETG';toolMaterialColor=$tool.fileColor;slotMaterialColor=$physical[0].materialColor}
    })
    if($meta.tools.slotId -notcontains 1){
        $blocks=@($blocks | Where-Object {$_ -ne 'check_slot_1_PETG'})
    }
    if (!(Test-Path -LiteralPath "$PSScriptRoot/c5-store.mjs")){throw 'Stock unavailable'}
}
$hash=(Get-FileHash -LiteralPath "$base.$ext").Hash.ToLowerInvariant()
if ($hash -cne $meta.sha256 -or $hash.Substring(0,16) -cne $Job -or $filename -cne $meta.filename) {throw 'Job mismatch'}
if ([IO.File]::Exists((Join-Path $PSScriptRoot 'c5-store.mjs'))) {
    Push-Location $PSScriptRoot
    try {
        $stockInfo=& node --input-type=module -e "import {queue,get,root,mounts} from './c5-store.mjs';import {review} from './c5-lessons.mjs';import {levelState122} from './c5-level101.mjs';const jobs=queue(),j=jobs.find(x=>x.job===process.argv[1]);console.log(JSON.stringify({review:review(j,jobs,get,root),enough:j?.enough,cost:j?.cost,placement:j?.placement,level:j?.tools?levelState122(j,get,mounts,process.argv[2]):null}))" $Job $info.firmwareVersion
        if ($LASTEXITCODE -ne 0) {throw 'Stock unavailable'}
        $stockInfo=ConvertFrom-Json $stockInfo
        if ($stockInfo.placement -ne $true) {$blocks+='check_assigned_spool_1'}
        if ($stockInfo.enough -ne $true) {$blocks+='insufficient_filament'}
    } finally {Pop-Location}
}
if ($Action -eq 'Check') {
    return @{job=$meta;status=$info.status;firmwareVersion=$info.firmwareVersion;blocks=$blocks;slot=$slot;door=$info.doorStatus;stock=$stockInfo;verifyManually='Read stock.review, plate flat and clear, correct spools, clean stable heads, attend first layer'}
}
if ($multi -and (Test-Path -LiteralPath "$base.start-requested")){throw 'Already requested'}
if ($blocks.Count) {throw 'Preflight blocked'}
$files=@(Invoke-CreatorRequest gcodeList)
if ($Action -eq 'Upload') {
    if ($files -contains $filename) {throw 'Already stored'}
    $fileInfo=Get-Item -LiteralPath "$base.$ext"
    $headers=@{serialNumber=$sn;checkCode=$pair.GetNetworkCredential().Password;fileSize=[string]$fileInfo.Length;printNow='false';levelingBeforePrint='true';flowCalibration='false';timeLapseVideo='false'}
    $form=[Net.Http.MultipartFormDataContent]::new()
    try {
        $bytes=[IO.File]::ReadAllBytes($fileInfo.FullName)
        if ([Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($bytes)) -ne $hash) {throw 'Changed file'}
        $form.Add([Net.Http.ByteArrayContent]::new($bytes),'gcodeFile',$filename)
        $reply=Invoke-RestMethod -Uri "http://${ip}:8898/uploadGcode" -Method Post -NoProxy -MaximumRedirection 0 -TimeoutSec 35 -Headers $headers -Body $form
        if ($reply -is [string]) {$reply=ConvertFrom-Json $reply}
        if ($null -eq $reply.code -or $reply.code -ne 0) {throw 'Upload rejected'}
    } finally {$form.Dispose()}
    if (@(Invoke-CreatorRequest gcodeList) -cnotcontains $filename) {throw 'Upload unconfirmed'}
    Set-Content -LiteralPath "$base.uploaded" -Value $hash
    return @{uploaded=$filename;started=$false}
}
if ($Confirmation -cne "START $Job" -or $files -cnotcontains $filename -or (Get-Content -LiteralPath "$base.uploaded") -cne $hash) {throw 'Start blocked'}
if ($info.doorStatus -ne 'close') {throw 'Check door'}
if ($LevelTrial) {
    if (!$multi -or $info.firmwareVersion -cnotin '2.0.0','2.0.2') {throw 'Unsupported leveling trial'}
    Push-Location $PSScriptRoot
    try {
        $allowed=& node --input-type=module -e "import {get,mounts,queue} from './c5-store.mjs';import {validTrial122} from './c5-level101.mjs'; const j=queue().find(x=>x.job===process.argv[1]);console.log(validTrial122(j,get,mounts,process.argv[2]))" $Job $info.firmwareVersion
        if ($LASTEXITCODE -ne 0 -or $allowed -cne 'true') {throw 'Level trial expired or invalid'}
    } finally {Pop-Location}
} elseif ($multi) {
    Push-Location $PSScriptRoot
    try {
        & node --input-type=module -e "import {get,put,atomic,mounts,queue} from './c5-store.mjs';import {direct123} from './c5-level101.mjs';atomic(()=>direct123(queue().find(x=>x.job===process.argv[1]),process.argv[2],get,put,mounts))" $Job $info.firmwareVersion
        if ($LASTEXITCODE -ne 0) {throw 'Cannot record leveling request'}
    } finally {Pop-Location}
}
[IO.File]::Move("$base.uploaded","$base.start-requested")
$request=@{fileName=$filename;levelingBeforePrint=(-not $LevelTrial);flowCalibration=$false;timeLapseVideo=$false}
if($multi){$request.materialMappings=$mapping}
$null=Invoke-CreatorRequest printGcode $request
return @{startAccepted=$filename;checkStatus=$true}
