// Read-only inputs. Only the drill writes, inside its own disposable directory.
import {createHash} from 'node:crypto';
import {lstatSync, readFileSync, mkdtempSync, writeFileSync, rmSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';

const panel = [
  'c5-77.mjs','c5-app.css','c5-app.js','c5-display.js','c5-foot97.mjs',
  'c5-hub.mjs','c5-lessons.mjs','c5-panel.mjs','c5-reads.mjs'
];
const community = `Creator5Pro.ps1 audit112.py c5-77.mjs c5-alert.mjs c5-app.css
c5-app.js c5-assist80.mjs c5-backup.py c5-camera.mjs c5-camera78.mjs
c5-care79.mjs c5-catalog.mjs c5-center59.mjs c5-community.mjs c5-contact58.mjs c5-cool.mjs
c5-coupon59.py c5-demo.mjs c5-display.js c5-doctor.mjs c5-energy.mjs
c5-fit82.mjs c5-foot97.mjs c5-history73.mjs c5-hub.mjs c5-import.mjs
c5-lab.mjs c5-lessons.mjs c5-level101.mjs c5-library.mjs c5-locale.js
c5-model.py c5-moon89.mjs c5-multi.py c5-ocr.py c5-options103.mjs
c5-panel.html c5-panel.mjs c5-planner.mjs c5-power74.mjs c5-production109.mjs
c5-products110.mjs c5-push.mjs c5-quality87.mjs c5-queue100.mjs c5-reads.mjs
c5-regions72.mjs c5-replay94.mjs c5-review93.mjs c5-secondary.mjs c5-setup.mjs
c5-shelly.mjs c5-shift63.mjs c5-sight58.mjs c5-sim85.mjs c5-simulator.js
c5-slice.py c5-store.mjs c5-studio.mjs c5-support135.mjs c5-sw.js
c5-tech120.mjs c5-trace95.mjs c5-usage61.mjs c5-verify-plate.py c5-vision56.mjs
c5-watch.mjs c5-web.mjs c5-workbench.mjs c5.webmanifest collector151.mjs creator5-backup.service
creator5-backup.timer creator5-mcp.ps1 creator5.svg fit82.py layout54.py
package-lock.json package.json pose81.py setup.html setup.js
support100.py`.split(/\s+/);

function names(scope) {
  if(scope==='panel')return panel;
  if(scope==='community')return community;
  throw Error('Expected panel or community scope');
}
function version(value){
  if(typeof value!=='string'||!/^(?:0|[1-9]\d{0,5})(?:\.(?:0|[1-9]\d{0,5})){2}$/.test(value))
    throw Error('Expected an exact x.y.z version');
  return value;
}
function read(root,name){
  try{
    const path=join(root,name);
    const st=lstatSync(path);
    if(st.isFile() && st.size>0 && st.size<=16*1024*1024)return readFileSync(path);
  }catch{/* Do not print machine paths. */}
  throw Error('Missing, linked or invalid release file: '+name);
}
function digest(body){return createHash('sha256').update(body).digest('hex')}
function checkKeys(object,expected){
  if(!object||typeof object!=='object'||Array.isArray(object)||
    Object.keys(object).length!==expected.length||!expected.every(n=>Object.hasOwn(object,n)))
    throw Error('Unexpected manifest fields or incomplete file set');
}
function validate(m){
  checkKeys(m,['schema','scope','version','files']);
  if(m.schema!==1)throw Error('Unknown manifest schema');
  version(m.version);
  checkKeys(m.files,names(m.scope));
  for(const hash of Object.values(m.files)){
    if(typeof hash!=='string'||!(/^[a-f0-9]{64}$/).test(hash))throw Error('Invalid digest');
  }
  return m;
}
function checkLabels(root,scope,release){
  const short=release.split('.').slice(0,2).join('.');
  function expect(file,marker){
    if(!read(root,file).toString().includes(marker))throw Error('Version mismatch in '+file);
  }
  expect('c5-app.js',"document.title='Creator 5 Pro · AlberiQ "+short+"'");
  if(scope==='panel')return;
  const lock=JSON.parse(read(root,'package-lock.json'));
  if(lock.version!==release||lock.packages?.['']?.version!==release)
    throw Error('Version mismatch in lockfile');
  expect('c5-panel.html','<title>AlberiQ 3D Pro · '+short+'</title>');
  expect('c5-locale.js',"'AlberiQ 3D Pro · "+short+"'");
  expect('setup.html','&nbsp; '+short+'</b>');
  expect('c5-demo.mjs',"version:'"+release+"'");
  expect('creator5-mcp.ps1',"version='"+release+"'");
}
export function snapshot(root,scope,declared){
  const list=names(scope);
  const release=version(scope==='panel'?declared:JSON.parse(read(root,'package.json')).version);
  checkLabels(root,scope,release);
  const files=Object.fromEntries(list.map(n=>[n,digest(read(root,n))]));
  return {schema:1,scope,version:release,files};
}
export function compare(a,b){
  validate(a);validate(b);
  const changed=names(a.scope).filter(n=>Object.hasOwn(b.files,n)&&a.files[n]!==b.files[n]);
  const onlyLeft=names(a.scope).filter(n=>!Object.hasOwn(b.files,n));
  const onlyRight=names(b.scope).filter(n=>!Object.hasOwn(a.files,n));
  const match=a.version===b.version&&a.scope===b.scope&&!changed.length;
  return {match,left:a.version,right:b.version,changed,onlyLeft,onlyRight};
}
export function verify(root,m){
  validate(m);
  const report=compare(m,snapshot(root,m.scope,m.version));
  if(!report.match)throw Error('Release drift: '+report.changed.join(', '));
  return report;
}
export function rehearse(previous,oldManifest,current,newManifest){
  validate(oldManifest);validate(newManifest);
  if(oldManifest.scope!==newManifest.scope)throw Error('Mixed scopes');
  if(oldManifest.version===newManifest.version)throw Error('Two releases required');
  verify(previous,oldManifest);
  verify(current,newManifest);
  const stage=mkdtempSync(join(tmpdir(),'panel-rehearsal-'));
  function install(root,manifest){
    for(const n of names(manifest.scope)){
      const buffer=read(root,n);
      if(digest(buffer)!==manifest.files[n])throw Error('Input changed: '+n);
      writeFileSync(join(stage,n),buffer,{mode:0o600});
    }
    verify(stage,manifest);
    return manifest.version;
  }
  try{
    const sequence=[install(previous,oldManifest),install(current,newManifest),install(previous,oldManifest)];
    return {sequence,changed:compare(oldManifest,newManifest).changed,verified:true};
  }finally{rmSync(stage,{recursive:true,force:true})}
}

function main([command,...args]){
  const manifest=file=>validate(JSON.parse(readFileSync(file,'utf8').replace(/^\uFEFF/,'')));
  if(command==='snapshot' && ((args[0]==='community'&&args.length===2)||(args[0]==='panel'&&args.length===3)))
    return snapshot(args[1],args[0],args[2]);
  if(command==='compare'&&args.length===2)return compare(manifest(args[0]),manifest(args[1]));
  if(command==='verify'&&args.length===2)return verify(args[0],manifest(args[1]));
  if(command==='rehearse'&&args.length===4)return rehearse(args[0],manifest(args[1]),args[2],manifest(args[3]));
  throw Error('See RELEASE.md for snapshot, compare, verify and rehearse usage');
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  try{
    const report=main(process.argv.slice(2));
    console.log(JSON.stringify(report,null,2));
    if(report.match===false)process.exitCode=2;
  }catch(error){
    console.error(error instanceof SyntaxError||error.code?'Unreadable release input':error.message);
    process.exitCode=1;
  }
}
