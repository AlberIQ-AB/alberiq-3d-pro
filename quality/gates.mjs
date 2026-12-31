// Public CI evidence only. Operator records stay offline.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {appendFileSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual as equal} from 'node:util';
import {snapshot} from './release.mjs';

export const checks = ['checkout','node','dependencies','tooling','lint','rights','history',
  'offline','release','inventory','browsers','ui','recovery','image','container'];
const manual = ['cleanInstall','physicalSafari','supervisedPrint','serviceRecovery','rightsAndPrivacy'];
function requireValid(value){
  if(!value)throw Error('Missing, invalid or mismatched release evidence');
}
function binding(run,attempt){
  for(const value of [run,attempt])requireValid(typeof value==='string' && /^[1-9]\d{0,19}$/.test(value));
  const sha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
  requireValid(/^[0-9a-f]{40}$/.test(sha));
  const manifest=snapshot('.','community');
  const digest=createHash('sha256').update(JSON.stringify(manifest,null,2)+'\n').digest('hex');
  return {schema:1,scope:manifest.scope,version:manifest.version,sha,run,attempt,digest};
}
export function collect(build,results){
  const outcomes=Object.fromEntries(checks.map(k=>{
    const v=results[k];
    return [k,['success','failure','cancelled','skipped'].includes(v)?v:'missing'];
  }));
  const automated=checks.every(k=>outcomes[k]==='success')?'passed':'blocked';
  return {build,outcomes,automated,operator:'pending'};
}
export function template(report){
  return {build:report.build,reviewer:'',date:'',checks:Object.fromEntries(
    manual.map(k=>[k,{decision:'pending',evidence:''}]))};
}
export function review(build,report,record){
  requireValid(equal(report,collect(build,report.outcomes)) && equal(build,record.build));
  requireValid(equal(Object.keys(record.checks).sort(),[...manual].sort()));
  const filled=v=>typeof v==='string' && v.trim().length>0;
  let status=report.automated==='passed'?'approved':'blocked';
  for(const key of manual){
    const row=record.checks[key];
    requireValid(['approved','pending','rejected'].includes(row.decision));
    if(row.decision==='rejected')status='blocked';
    if(row.decision==='approved')requireValid(filled(row.evidence));
    if(row.decision==='pending' && status!=='blocked')status='pending';
  }
  if(status==='approved'){
    requireValid(filled(record.reviewer) && typeof record.date==='string' &&
      /^\d{4}-\d\d-\d\d$/.test(record.date) &&
      new Date(record.date).toISOString().slice(0,10)===record.date);
  }
  return status;
}
function main([cmd,file,manualFile,...extra]){
  requireValid(!extra.length);
  if(cmd==='ci' && !file){
    const env=process.env;
    const build=binding(env.GITHUB_RUN_ID,env.GITHUB_RUN_ATTEMPT);
    requireValid(build.sha===env.GITHUB_SHA);
    const report=collect(build,Object.fromEntries(checks.map(k=>[k,env['CHECK_'+k]])));
    const summary=['## Release checks · '+build.version+' · '+report.automated,
      'Revision '+build.sha+' · Run '+build.run+' / '+build.attempt,
      '', 'Community inventory SHA-256 · '+build.digest,'','| Check | Result |','| --- | --- |',
      ...checks.map(k=>'| '+k+' | '+report.outcomes[k]+' |'),'',
      'Operator acceptance pending · '+manual.join(', '),'',
      'See RELEASE.md for the private review procedure.',''];
    appendFileSync(env.GITHUB_STEP_SUMMARY,summary.join('\n'));
    console.log('RELEASE_REPORT='+JSON.stringify(report));
    if(report.automated!=='passed')process.exitCode=2;
    return;
  }
  const read=name=>JSON.parse(readFileSync(name,'utf8'));
  const report=read(file);
  const build=binding(report.build.run,report.build.attempt);
  const blank=template(report);
  if(cmd==='template' && !manualFile){
    review(build,report,blank);
    console.log(JSON.stringify(blank,null,2));
    return;
  }
  requireValid(cmd==='review' && manualFile);
  const result=review(build,report,read(manualFile));
  console.log('Release assessment · '+result);
  if(result!=='approved')process.exitCode=2;
}
if(process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  try{main(process.argv.slice(2))}
  catch{console.error('Cannot verify release evidence. Check the revision and inputs in RELEASE.md.');process.exitCode=1}
}
