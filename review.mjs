import {execFileSync} from 'node:child_process';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'});
const files=git('ls-files','-z').split('\0').filter(Boolean);
const names=new Set(git('show',':.gitignore').split(/\r?\n/).filter(s=>s.startsWith('!/')).map(s=>s.slice(2)));
export const sensitive=[
 /\b(?!127\.0\.0\.1\b)(?:\d{1,3}\.){3}\d{1,3}\b/,
 /\b(?:[a-f0-9]{2}[:-]){5}[a-f0-9]{2}\b/i,
 /\b[a-f0-9]{12}\b/i,
 /[a-z0-9.-]+\.ts\.net\b/i,
 /(?:[a-z]:[\\/]users[\\/]|\/home\/[^/ ]+\/)/i,
 /[a-z0-9._+-]+@(?!example\.invalid\b)[a-z0-9.-]+\.[a-z]{2,}\b/i,
 /-----BEGIN [A-Z ]*PRIVATE KEY-----|github_pat_[\w]+|gh[pousr]_[\w]+/,
 /\b(?:tskey-[\w-]{10,}|npm_[\w-]{20,}|AKIA[A-Z0-9]{16}|eyJ[\w-]{12,}\.[\w-]+\.[\w-]+)\b/,
 /(?:^|[\s"'[])(?:[a-f0-9]{1,4}:){2,}[a-f0-9:]*:[a-f0-9]{1,4}\b|\b(?:[a-f0-9]{1,4}:){1,6}:[a-f0-9]{1,4}\b/i,
 /https?:\/\/[^/\s"']+:[^/\s"']+@|https:\/\/(?:web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com)\/[\w/-]{10,}/i,
 /"(?:privateKey|p256dh|pushContact|auth|token|password)"\s*:\s*"[^"]{8,}"/i,
 /\bSN[A-Z0-9]{10,18}\b/,
 /"checkCode"\s*:\s*"(?!LOCAL_PAIRING_CODE")/
];
if(!files.length)throw Error('Missing staged files');
for(const f of files){
 const body=git('show',':'+f);
 if(!names.has(f)||body.includes('\0')||sensitive.some(re=>re.test(body)||re.test(f))){
  console.error('Review before sharing:',f);process.exitCode=1;
 }
}
console.log('Reviewed',files.length,'index entries. Manual review is still required.');
