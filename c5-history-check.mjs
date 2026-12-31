import {execFileSync} from 'node:child_process';
import {reviewCommit} from './quality/history.mjs';
import {sensitive} from './review.mjs';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024});
const entries=git('rev-list','--objects','--all').trim().split('\n').map(line=>line.split(' '));
const raw=execFileSync('git',['cat-file','--batch'],{input:entries.map(x=>x[0]).join('\n')+'\n',maxBuffer:64*1024*1024});
let pos=0,blobs=0;
for(const [id,file] of entries){
 const e=raw.indexOf(10,pos),[,kind,length]=raw.subarray(pos,e).toString().split(' ');
 const content=raw.subarray(e+1,e+1+Number(length)).toString();pos=e+2+Number(length);
 if(kind==='tree')continue;
 if(kind==='blob')blobs++;
 const body=kind==='commit'?reviewCommit(content):content;
 if(sensitive.some(re=>re.test(file||''))||body.includes('\0')||sensitive.some(re=>re.test(body))||/^(private\.json|credential\.json|journal\/|jobs\/|run\/|.*\.db$)/i.test(file||'')){
  console.error('Manual review required',id.slice(0,8),kind,file||'');process.exitCode=1
 }
}
// Inspect paths in every tree, including renamed copies of existing blobs.
const commits=git('rev-list','--all').trim().split('\n');
for(const id of commits){
 for(const path of git('ls-tree','-rz','--name-only',id).split('\0').filter(Boolean)){
  if(sensitive.some(re=>re.test(path))||/(^|\/)(?:private\.json|credential\.json|\.env(?:\..*)?|journal|jobs|run|inbox|.*\.(?:db|sqlite|pem|mp4|jpg|gcode))(?:\/|$)/i.test(path)){
   console.error('Review historical path in',id.slice(0,8));process.exitCode=1
  }
 }
}
if(git('rev-parse','--is-shallow-repository').trim()==='true')throw Error('Full history required');
console.log('Scanned',blobs,'historical files and reachable Git metadata');
