$ErrorActionPreference='Stop'
[Console]::InputEncoding=[Console]::OutputEncoding=[Text.UTF8Encoding]::new($false)
$tools=@(
    @{name='creator5_camera';description='Read one current JPEG frame from the local Creator 5 Pro camera. No recording or printer changes.';inputSchema=@{type='object';properties=@{};additionalProperties=$false};annotations=@{readOnlyHint=$true;destructiveHint=$false}}
    @{name='creator5_status';description='Read paired printer temperatures and status';inputSchema=@{type='object';properties=@{};additionalProperties=$false};annotations=@{readOnlyHint=$true}}
    @{name='creator5_light';description='Set chamber light on or off';inputSchema=@{type='object';properties=@{on=@{type='boolean'}};required=@('on');additionalProperties=$false};annotations=@{readOnlyHint=$false;destructiveHint=$false;idempotentHint=$true}}
)
$jobSchema=@{type='string';pattern='^[0-9a-f]{16}$'}
$string=@{type='string'}
$tools+=@(
    @{name='creator5_control';description='Control only on explicit request. Use exact current print filename. For Cancel and Resume require explicit job-specific user approval and confirmation CANCEL or RESUME followed by space and filename. Confirm safe conditions before resume. Never retry automatically. PETG only. Speed 30-100%, Cooling 0-100%, Nozzle 230-250 C, Bed 65-85 C. Check confirmed in response.';annotations=@{readOnlyHint=$false;destructiveHint=$true};inputSchema=@{type='object';properties=@{action=@{type='string';enum=@('Pause','Resume','Cancel','Speed','Cooling','Nozzle','Bed')};file=$string;value=@{type='integer'};confirmation=$string};required=@('action','file');additionalProperties=$false}}
    @{name='creator5_journal';description='Read recent alerts, timelapse counts, jobs, usage and filament inventory.';annotations=@{readOnlyHint=$true};inputSchema=@{type='object';properties=@{};additionalProperties=$false}}
    @{name='creator5_spool';description='Add or update a spool, providing existing id for updates. Weight in grams, total price in installation currency or null. Use recorded measurements only.';inputSchema=@{type='object';properties=@{id=$string;name=$string;color=@{type='string';pattern='^#[0-9A-Fa-f]{6}$'};type=@{type='string';enum=@('PETG','PLA','TPU','ABS','ASA')};grams=@{type='number'};remaining=@{type='number'};price=@{type=@('number','null')}};required=@('name','type','color','grams','remaining','price');additionalProperties=$false}}
    @{name='creator5_prepare';description='Prepare only, no printer actions. Place one STL or 3MF under the local inbox directory first. Supply basename. PETG T0. Verify preview before printing.';inputSchema=@{type='object';properties=@{file=$string;orientation=@{type='string';enum=@('auto','flat','keep')};support=@{type='string';enum=@('auto','on','off')};spool=$string;temp=@{type='integer';minimum=235;maximum=245};bed=@{type='integer';minimum=70;maximum=80}};required=@('file');additionalProperties=$false}}
)
foreach ($key in 'check','upload','start') {
    $schema=@{type='object';properties=@{job=$jobSchema};required=@('job');additionalProperties=$false}
    $desc=switch ($key) {
        'check' {'Check local job hash, printer state, tool mapping and PETG. Review stock.review, prior failures and spool feed. Verify plate and heads in person before transfer or start.'}
        'upload' {'Store validated PETG job on idle printer without starting.'}
        'start' {
            $schema.properties.confirmation=@{type='string';pattern='^START [0-9a-f]{16}$'}
            $schema.required+='confirmation'
            'Starts heating and motion. Only after explicit user approval of this exact job and confirmation of clear installed plate and supervision. Supply START followed by space and job ID. Never retry automatically.'
        }
    }
    $tools+=@{name="creator5_$key";description=$desc;inputSchema=$schema;annotations=@{readOnlyHint=($key -eq 'check');destructiveHint=($key -eq 'start');idempotentHint=($key -eq 'check')}}
}
$control=$false
if (Test-Path -LiteralPath "$PSScriptRoot/private.json") {
    $cfg=Get-Content -LiteralPath "$PSScriptRoot/private.json" -Raw | ConvertFrom-Json
    $control=($cfg.control -is [bool] -and $cfg.control)
}
if (!$control) {$tools=@($tools | Where-Object { $_.name -cin 'creator5_status','creator5_check','creator5_journal','creator5_camera' })}
while ($null -ne ($line=[Console]::ReadLine())) {
    $out=@{jsonrpc='2.0';id=$null}
    try {
        $req=ConvertFrom-Json -InputObject $line -AsHashtable
        if (!$req.Contains('id')) {continue}
        $out.id=$req.id
        switch -CaseSensitive ($req.method) {
            'initialize' {
                $v=$req.params.protocolVersion
                if ($v -notin @('2024-11-05','2025-03-26','2025-06-18','2025-11-25')) {$v='2025-06-18'}
                $out.result=@{protocolVersion=$v;serverInfo=@{name='creator5pro';title='AlberiQ 3D Pro';version='12.4.0'};capabilities=@{tools=@{}}}
            }
            'ping' {$out.result=@{}}
            'tools/list' {$out.result=@{tools=$tools}}
            'tools/call' {
                if ($req.params.name -isnot [string] -or $req.params.name -cnotin $tools.name) {$out.error=@{code=-32602;message='Unavailable tool'};break}
                $a=$req.params.arguments ?? @{}
                $action=$null
                if ($a -is [Collections.IDictionary]) {
                    if ($req.params.name -cin 'creator5_control','creator5_journal','creator5_prepare','creator5_spool') {
                        $payload=@{action=$req.params.name.Substring(9);a=$a} | ConvertTo-Json -Depth 6 -Compress
                        $reply=$payload | & node "$PSScriptRoot/c5-hub.mjs" 2>$null
                        $bad=$LASTEXITCODE -ne 0 -or !$reply
                        if (!$reply) {$reply='Local service unavailable'}
                        $out.result=@{isError=$bad;content=@(@{type='text';text=[string]$reply})}
                        break
                    }
                    if ($req.params.name -ceq 'creator5_camera' -and !$a.Count) {
                        try {
                            $jpeg=& node "$PSScriptRoot/c5-camera.mjs" 2>$null
                            if ($LASTEXITCODE -ne 0 -or !$jpeg) {throw 'No frame'}
                            $out.result=@{content=@(@{type='image';mimeType='image/jpeg';data=$jpeg})}
                        } catch {
                            $out.result=@{isError=$true;content=@(@{type='text';text='Camera unavailable. Check network connectivity and LAN Only mode.'})}
                        }
                        break
                    }
                    if ($a.job -is [string] -and $a.job -cmatch '^[0-9a-f]{16}$') {
                        if ($req.params.name -ceq 'creator5_check' -and $a.Count -eq 1) {$action='Check'}
                        if ($req.params.name -ceq 'creator5_upload' -and $a.Count -eq 1) {$action='Upload'}
                        if ($req.params.name -ceq 'creator5_start' -and $a.Count -eq 2 -and $a.confirmation -is [string] -and $a.confirmation -ceq "START $($a.job)") {$action='Start'}
                    }
                    if ($req.params.name -ceq 'creator5_status' -and !$a.Count) {$action='Status'}
                    if ($req.params.name -ceq 'creator5_light' -and $a.Count -eq 1 -and $a.on -is [bool]) {
                        $action=if ($a.on) {'LightOn'} else {'LightOff'}
                    }
                }
                if (!$action) {$out.error=@{code=-32602;message='Invalid tool or arguments'};break}
                $failed=$false
                try {
                        $msg=& (Join-Path $PSScriptRoot 'Creator5Pro.ps1') $action -Job $a.job -Confirmation $a.confirmation | ConvertTo-Json -Depth 7 -Compress
                } catch {
                    $failed=$true
                    $msg=if (Test-Path "$PSScriptRoot/credential.json") {'Check LAN connection, firmware and pairing.'} else {'Missing printer configuration.'}
                    if ($action -in 'Upload','Check','Start') {$msg='Job operation blocked or unconfirmed. Read status and check the printer before any retry.'}
                }
                $out.result=@{isError=$failed;content=@(@{type='text';text=$msg})}
            }
            default {$out.error=@{code=-32601;message='Unknown method'}}
        }
    } catch {$out.error=@{code=-32600;message='Invalid request'}}
    [Console]::WriteLine(($out | ConvertTo-Json -Depth 12 -Compress))
}
