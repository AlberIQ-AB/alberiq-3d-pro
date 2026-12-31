import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,writeFileSync,readFileSync,rmSync,symlinkSync,unlinkSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {snapshot,verify,compare,rehearse} from './release.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const tool=join(root,'quality','release.mjs');
function folder(t){
  const dir=mkdtempSync(join(tmpdir(),'release-test-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  return dir;
}
const current=snapshot(root,'community');
const version=JSON.parse(readFileSync(join(root,'package.json'))).version;
const short=version.split('.').slice(0,2).join('.');
function fixture(t,tag){
  const path=folder(t);
  const subset=snapshot(root,'panel',version);
  for(const name of Object.keys(subset.files)){
    const value=readFileSync(join(root,name),'utf8').replaceAll(short,tag.split('.').slice(0,2).join('.'));
    writeFileSync(join(path,name),value);
  }
  writeFileSync(join(path,'unlisted.txt'),'fixture');
  return [path,snapshot(path,'panel',tag)];
}

test('community scope matches the tracked application inventory and exact versions',()=>{
  const tracked=execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0');
  const expected=tracked.filter(n=>/^[^/]+\.(m?js|py|ps1|css|html|svg|webmanifest|json|service|timer)$/.test(n)
    && !/(?:-test\.(?:mjs|py)|\.example\.json)$/.test(n)
    && !['review.mjs','c5-history-check.mjs','c5-rights.mjs','demo.svg','quickstart.svg'].includes(n));
  assert.deepEqual(Object.keys(current.files).sort(),expected.sort());
  assert.equal(current.version,version);
  assert.ok(verify(root,current).match);
  const subset=snapshot(root,'panel',version);
  const partial=compare(current,subset);
  assert.equal(partial.match,false);
  assert.deepEqual(partial.changed,[]);
  assert.equal(partial.onlyLeft.length,expected.length-9);
  assert.deepEqual(partial.onlyRight,[]);
  assert.equal(compare(current,{...current,version:'0.0.1'}).match,false);
});

test('release snapshots exclude unrelated files and reject malformed input',t=>{
  const [dir,m]=fixture(t,'1.2.0');
  assert.ok(!JSON.stringify(m).includes('unlisted'));
  assert.ok(!JSON.stringify(m).includes(dir));
  assert.throws(()=>snapshot(dir,'panel','1.3.0'),/Version mismatch/);
  assert.throws(()=>snapshot(dir,'panel','1.2'),/exact/);
  assert.throws(()=>verify(dir,{...m,extra:true}),/Unexpected/);
  assert.throws(()=>verify(dir,{...m,files:{}}),/incomplete/);
  assert.throws(()=>verify(dir,{...m,files:{...m.files,'../other':'a'.repeat(64)}}),/Unexpected/);
  assert.throws(()=>verify(dir,{...m,files:{...m.files,'c5-app.css':'123'}}),/digest/);
  const css=join(dir,'c5-app.css');
  unlinkSync(css);
  assert.throws(()=>verify(dir,m),/Missing/);
  if(process.platform!=='win32'){
    symlinkSync(join(root,'c5-app.css'),css);
    assert.throws(()=>verify(dir,m),/linked/);
  }
});

test('isolated upgrade and rollback preserve inputs and refuse drift in either copy',t=>{
  const a=fixture(t,'1.0.0'), b=fixture(t,'1.1.0');
  const before=readdirSync(a[0]);
  assert.deepEqual(rehearse(...a,...b),{sequence:['1.0.0','1.1.0','1.0.0'],changed:['c5-app.js','c5-display.js'],verified:true});
  assert.ok(verify(...a).match && verify(...b).match);
  assert.deepEqual(readdirSync(a[0]),before);
  assert.equal(readFileSync(join(a[0],'unlisted.txt'),'utf8'),'fixture');
  assert.throws(()=>rehearse(...a,...a),/Two releases/);
  assert.throws(()=>rehearse(...a,root,current),/Mixed scopes/);
  writeFileSync(join(a[0],'c5-app.css'),'changed');
  assert.throws(()=>rehearse(...a,...b),/drift/);
  assert.throws(()=>rehearse(...b,...a),/drift/);
  assert.ok(verify(...b).match);
});

test('CLI reports distinct drift and validation failure exit codes',t=>{
  const dir=folder(t);
  const run=(...args)=>spawnSync(process.execPath,[tool,...args],{encoding:'utf8'});
  const a=join(dir,'a.json'), b=join(dir,'b.json');
  writeFileSync(a,run('snapshot','community',root).stdout);
  writeFileSync(b,JSON.stringify({...current,version:'0.0.1'}));
  assert.equal(run('verify',root,a).status,0);
  assert.equal(run('compare',a,b).status,2);
  assert.equal(run('verify',root,b).status,1);
  assert.equal(run('verify',root,join(dir,'absent')).status,1);
});
