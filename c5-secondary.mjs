// Optional, read-only snapshot input. The publisher replaces a regular file atomically.
import {open} from 'node:fs/promises';
import {constants} from 'node:fs';
const snapshot = new URL('./run/secondary.jpg',import.meta.url);
export async function freshFrame(file=snapshot,now=Date.now()){
 const handle=await open(file,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try {
  const stat=await handle.stat();
  if(!stat.isFile()||stat.size<4||stat.size>3000000||stat.mtimeMs>now+1000||now-stat.mtimeMs>5000)return;
  const bytes=Buffer.alloc(stat.size);
  const {bytesRead}=await handle.read(bytes);
  if(bytesRead===stat.size&&bytes.readUInt16BE()===0xffd8&&bytes.readUInt16BE(bytesRead-2)===0xffd9)return bytes;
 } finally {await handle.close()}
}
export function secondaryCamera(onFrame,onEnd){
 let timer,closed=false;
 async function next(){
  try{
   const bytes=await freshFrame();
   if(closed)return;
   if(!bytes){onEnd();return}
   onFrame(bytes);
   if(!closed)timer=setTimeout(next,750)
  }catch{if(!closed)onEnd()}
 }
 next();
 return ()=>{closed=true;clearTimeout(timer)}
}
