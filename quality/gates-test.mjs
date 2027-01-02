import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {checks,collect,template,review} from './gates.mjs';

const build={schema:1,scope:'community',version:'1.0.0',sha:'a'.repeat(40),run:'123',attempt:'1',digest:'b'.repeat(64)};
const ok=Object.fromEntries(checks.map(k=>[k,'success']));
const report=collect(build,ok);
function accepted(){
  const r=structuredClone(template(report));
  r.reviewer='test';
  r.date='2026-01-02';
  for(const row of Object.values(r.checks))Object.assign(row,{decision:'approved',evidence:'fixture'});
  return r;
}
test('every CI step has a corresponding outcome and the last step always runs',()=>{
  const source=readFileSync('.github/workflows/check.yml','utf8').replace(/\r\n/g,'\n');
  const [yaml,windows,...extra]=source.split('\n  portable:\n');
  assert.equal(extra.length,0);
  assert.match(yaml,/^  test:\n    needs: portable\n    runs-on: ubuntu-latest/m);
  assert.match(windows,/runs-on: windows-latest/);
  assert.ok(windows.includes('node --test c5-151-test.mjs c5-157-test.mjs'));
  assert.ok(windows.includes('npm run test:release')&&windows.includes('node c5-release-test.mjs'));
  assert.equal((windows.match(/^\s{6}- /gm)||[]).length,6);
  assert.doesNotMatch(source,/continue-on-error|if:.*failure\(/);
  assert.deepEqual([...source.matchAll(/^  ([a-z]+):$/gm)].map(m=>m[1]),['test','portable']);
  assert.deepEqual([...yaml.matchAll(/^\s*- id: (\w+)/gm)].map(m=>m[1]),checks);
  assert.equal((yaml.match(/^\s{6}- /gm)||[]).length,checks.length+1);
  for(const k of checks)assert.ok(yaml.includes('CHECK_'+k+': $'+'{{ steps.'+k+'.outcome }}'));
  assert.ok(yaml.includes('if: always()'));
});
test('automation alone cannot approve a release',()=>{
  assert.equal(review(build,report,template(report)),'pending');
  assert.equal(review(build,report,accepted()),'approved');
  for(const key in template(report).checks){
    const r=accepted();
    r.checks[key].decision='rejected';
    assert.equal(review(build,report,r),'blocked');
    delete r.checks[key];
    assert.throws(()=>review(build,report,r));
  }
});
test('missing or unsuccessful automation blocks even with manual approval',()=>{
  for(const k of checks)for(const value of [undefined,'skipped','cancelled','failure','private text']){
    const bad=collect(build,{...ok,[k]:value});
    assert.equal(review(build,bad,accepted()),'blocked');
    assert.ok(!JSON.stringify(bad).includes('private text'));
    assert.throws(()=>review(build,{...bad,automated:'passed'},accepted()));
  }
});
test('reject stale evidence, incomplete signatures and invalid decisions',()=>{
  for(const key in build){
    const r=accepted();
    r.build[key]='changed';
    assert.throws(()=>review(build,report,r));
    assert.throws(()=>review(r.build,report,r));
  }
  for(const field of ['date','reviewer']){
    const r=accepted();
    r[field]=' ';
    assert.throws(()=>review(build,report,r));
  }
  const r=accepted();
  r.checks.supervisedPrint.evidence=' ';
  assert.throws(()=>review(build,report,r));
  r.checks.supervisedPrint.decision='yes';
  assert.throws(()=>review(build,report,r));
});
