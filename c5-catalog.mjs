import fs from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
export function catalog55({root,get,put,atomic,queue}){
 const base=join(root,'ready55'),archive=join(root,'archive55');
 function index(){
  let list=[];
  try{list=JSON.parse(fs.readFileSync(join(base,'index.json'),'utf8'))}catch{}
  return list.filter(x=>/^[a-f0-9]{64}$/.test(x.sha)&&/^[A-Za-z0-9_-]{1,100}$/.test(x.id)&&/\.(stl|3mf)$/i.test(x.name));
 }
 function list(){
  const files=index().map(({name,id,folder,sizeMM,tools,colors,sha,url})=>({name,id,folder,sizeMM,tools,colors,sha,url}));
  let state={};
  try{state=JSON.parse(fs.readFileSync(join(base,'state.json')))}catch{}
  return {files,marks:get('marks55',{}),state};
 }
 function mark(a){
  return atomic(()=>{
   const all=get('marks55',{}),key=a.key;
   if(typeof key!=='string'||!(/^sp-[\w-]{1,100}$/.test(key)&&index().some(f=>'sp-'+f.id===key)||/^job-[a-f0-9]{16}$/.test(key)&&queue().some(j=>'job-'+j.job===key)))throw Error('Modellen saknas.');
   const old=all[key]||{};
   if((old.rev||0)!==a.rev)throw Error('Biblioteket ändrades. Öppna på nytt.');
   if(typeof a.favorite!=='boolean'||typeof a.category!=='string'||a.category.length>40||/[\x00-\x1f]/.test(a.category))throw Error('Kontrollera kategori.');
   all[key]={category:a.category.trim(),favorite:a.favorite,rev:a.rev+1};
   put('marks55',all);return all[key];
  });
 }
 function file(sha,thumb){
  const row=index().find(f=>f.sha===sha);
  if(!row)throw Error('Modellen har uppdaterats. Öppna biblioteket igen.');
  const suffix=thumb?'.png':row.name.slice(-4).toLowerCase();
  const path=join(base,sha+suffix),st=fs.lstatSync(path);
  if(!st.isFile()||st.size>33554432)throw Error('Ogiltig modell.');
  const raw=fs.readFileSync(path);
  if(!thumb&&createHash('sha256').update(raw).digest('hex')!==sha)throw Error('Modellen har ändrats.');
  return raw;
 }
 function media(id,film){
  if(!/^\d{13}$/.test(String(id)))return null;
  const path=join(archive,id+(film?'.mp4':'.jpg'));
  return fs.existsSync(path)&&fs.lstatSync(path).isFile()?path:null;
 }
 return {list,file,mark,media}
}
