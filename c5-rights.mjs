import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const read=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');
const json=f=>JSON.parse(read(f));
assert.equal(createHash('sha256').update(read('LICENSE')).digest('hex'),
 '758c96f22e6728be23e83721f92b2db7cfa6e8c02033484afd0e6e3496a58dcc','Review changes to the community license');
assert.match(read('NOTICE'),/Copyright 2026 AlberIQ AB/);
const projectLicense='SEE LICENSE IN LICENSE';
assert.equal(json('package.json').license,projectLicense);
for(const file of ['README.md','INSTALL.md','CONTRIBUTING.md','CHANGELOG.md','NOTICE']){
 assert.doesNotMatch(read(file),/Apache[- ]2\.0/i,file);
}
for(const file of ['LICENSE','README.md','INSTALL.md','NOTICE','CHANGELOG.md']){
 assert.match(read(file),/individuals, schools and nonprofit associations/i,file);
 assert.doesNotMatch(read(file),/personal[ -]use[ -]only/i,file);
}
assert.match(read('LICENSE'),/Commercial use is prohibited for everyone/);
assert.match(read('LICENSE'),/no company, public\s+authority or other organization may use/i);
assert.match(read('LICENSE'),/public and independent schools/);
const lock=json('package-lock.json').packages;
assert.equal(lock[''].license,projectLicense);
const notes=read('THIRD_PARTY.md');
const rows=notes.split('\n').filter(l=>l.startsWith('| ['));
assert.equal(rows.length,Object.keys(lock).length-1,'Review changed dependency list');
for(const [path,p] of Object.entries(lock)){
 if(path==='')continue;
 const info=json(path+'/package.json');
 const {name,version,license}=info;
 assert.equal(path,'node_modules/'+name);
 assert.equal(p.version,version,name);
 assert.equal(p.license,license,name);
 assert.match(p.integrity,/^sha512-/);
 assert.ok(['MIT','Apache-2.0','ISC','BSD-3-Clause','MPL-2.0'].includes(license),name);
 const hasFile=fs.readdirSync(path).some(n=>/^(license|licence|copying)(\.|$)/i.test(n));
 if(!hasFile)assert.ok(['http_ece','proxy-agent-negotiate'].includes(name),'Resolve missing notice for '+name);
 assert.ok(rows.includes('| ['+name+'](https://www.npmjs.com/package/'+name+'/v/'+version+') | '+version+' | '+license+' | '+(hasFile?'Yes':'No')+' |'),name);
}
if(fs.existsSync('.git')){
 const files=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(Boolean);
 for(const f of files){
  assert.ok(!/(^|\/)(node_modules|vendor|dist|profiles|weights|third_party)\//i.test(f),f);
  assert.match(f,/^(?:LICENSE|NOTICE|Dockerfile|\.gitignore|\.dockerignore|.+\.(?:md|mjs|js|ps1|py|svg|html|css|service|timer|webmanifest|json|ya?ml))$/i);
  if(f.endsWith('.json'))assert.ok(['package.json','package-lock.json','private.example.json','credential.example.json','quality/package.json','quality/package-lock.json'].includes(f),f);
  if(f.endsWith('.svg'))assert.doesNotMatch(read(f),/<(?:image|script|foreignObject)\b|(?:href|src)\s*=|data:|@font-face/i);
 }
}
console.log('OK: community license and '+rows.length+' locked packages. Source only. See THIRD_PARTY.md for notice gaps.');
