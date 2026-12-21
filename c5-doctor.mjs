import {existsSync,statSync,readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {validate} from './c5-setup.mjs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const demo=process.argv.includes('--demo');
const required=(ok,label,optional=false)=>{
 console.log((ok?'OK':optional?'OPTIONAL':'MISSING')+'  '+label);
 if(!ok&&!optional)process.exitCode=1
};
required(Number(process.versions.node.split('.')[0])>=24,'Node.js 24+');
for(const pkg of ['jpeg-js','web-push']){try{await import(pkg);required(true,pkg)}catch{required(false,pkg+' · run npm ci --ignore-scripts')}}
if(!demo){
 for(const [bin,args] of [['pwsh',['-NoProfile','-Version']],['ffmpeg',['-version']],['python3',['--version']],['tailscale',['version']]])required(spawnSync(bin,args,{timeout:5000}).status===0,bin,bin!=='pwsh');
 for(const d of ['journal','inbox','jobs','run'])required(existsSync(d)&&statSync(d).isDirectory(),d);
 for(const f of ['private.json','credential.json'])required(existsSync(f)&&(process.platform==='win32'||!(statSync(f).mode&0o077)),f+' · private permissions');
 try{
  const c=JSON.parse(readFileSync('private.json')),k=JSON.parse(readFileSync('credential.json'));
  const [ip,serial]=k.user.split('|');
  validate({...c,host:c.hostName,ip,serial,code:k.checkCode,currency:c.currency||'SEK'});
  required(true,'Configuration format · '+(c.control===true?'control enabled':'printer read only'))
 }catch{required(false,'Configuration format · see setup guide')}
 required(['orca-linux','c5-machine.json','c5-filament.json','c5-process.json','c5lib'].every(x=>existsSync(x)),'Local slicing resources',true);
 required(existsSync('ocr42/bin/python'),'Label recognition environment',true)
}
console.log('Local checks only. No printer connection attempted.');
