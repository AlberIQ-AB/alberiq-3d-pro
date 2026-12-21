import http from 'node:http';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {isIPv4} from 'node:net';
const ip=JSON.parse(readFileSync(new URL('./credential.json',import.meta.url),'utf8')).user.split('|')[0];
if(!isIPv4(ip)||! /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip))throw Error('Private printer address required');
export function camera(frame,ended){
  let buf=Buffer.alloc(0), closed=false;
  const start=Buffer.from([255,216,255]), end=Buffer.from([255,217]);
  function stop(){
    if(closed)return;
    closed=true;clearTimeout(timer);req.destroy();ended();
  }
  const timer=setTimeout(stop,9000);
  const req=http.get({host:ip,port:8080,path:'/?action=stream',agent:false},res=>{
    if(res.statusCode!==200||!/^multipart\/x-mixed-replace/i.test(res.headers['content-type']||''))return stop();
    res.on('error',stop).on('close',stop).on('data',chunk=>{
      buf=Buffer.concat([buf,chunk]);
      if(buf.length>3000000)return stop();
      while(!closed){
        const i=buf.indexOf(start),j=buf.indexOf(end,i+3);
        if(i<0||j<0)break;
        const jpeg=buf.subarray(i,j+2);buf=buf.subarray(j+2);
        timer.refresh();frame(jpeg);
      }
    });
  });
  req.on('error',stop);
  return stop;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  process.exitCode=1;
  const stop=camera(jpg=>{process.stdout.write(jpg.toString('base64'));process.exitCode=0;stop()},()=>{});
}
