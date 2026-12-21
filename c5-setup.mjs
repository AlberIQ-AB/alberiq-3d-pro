import {pushSubject} from './c5-push.mjs';
import http from 'node:http';
import fs from 'node:fs';
import {isIPv4} from 'node:net';
import {randomBytes} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join} from 'node:path';
const root=fileURLToPath(new URL('.',import.meta.url));
const lan=s=>typeof s==='string'&&isIPv4(s)&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(s);
export function validate(a){
 if(!lan(a.ip)||typeof a.serial!=='string'||!/^[A-Za-z0-9_-]{4,80}$/.test(a.serial)||typeof a.code!=='string'||!/^\S{4,128}$/.test(a.code))throw Error('Check LAN address, serial and Device ID.');
 if(typeof a.host!=='string'||!/^[a-z0-9.-]+\.ts\.net$/.test(a.host)||typeof a.login!=='string'||!a.login.trim()||a.login.length>200)throw Error('Check Tailscale host and login.');
 if((a.meterIp||a.meterMac)&&(!lan(a.meterIp)||! /^[A-F0-9]{12}$/.test(a.meterMac)))throw Error('Check optional meter address and MAC.');
 if(a.price!=null&&a.price!==''&&!Number.isFinite(Number(a.price)))throw Error('Invalid fixed price.');
 new Intl.DateTimeFormat('en',{timeZone:a.zone});
 if(!['SEK','EUR','USD','GBP','NOK','DKK','CAD','AUD'].includes(a.currency))throw Error('Select currency.');
 pushSubject(a.pushContact);
 return [{pushContact:a.pushContact||null,hostName:a.host,login:a.login.trim(),name:String(a.name||'Creator 5 Pro').slice(0,40),zone:a.zone,currency:a.currency,language:a.language==='sv'?'sv':'en',control:false,meterIp:a.meterIp||null,meterMac:a.meterMac||null,price:a.price==null||a.price===''?null:Number(a.price)},{user:a.ip+'|'+a.serial,checkCode:a.code}]
}
export function install(a,dir=root){
 const [cfg,cred]=validate(a);
 for(const n of ['private.json','credential.json'])if(fs.existsSync(join(dir,n)))throw Error('Existing installation. Refusing to overwrite.');
 for(const d of ['run','journal','jobs','inbox'])fs.mkdirSync(join(dir,d),{recursive:true,mode:0o700});
 const save=(n,x)=>fs.writeFileSync(join(dir,n),JSON.stringify(x,null,2)+'\n',{flag:'wx',mode:0o600});
 save('credential.json',cred);save('private.json',cfg)
}
function wizard(){
 const token=randomBytes(24).toString('hex'),origin='http://127.0.0.1:18718';
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'");
  if('http://'+req.headers.host!==origin||req.headers.origin&&req.headers.origin!==origin)return res.writeHead(403).end();
  if(req.method==='GET'&&['/','/setup.js'].includes(req.url))return res.writeHead(200,{'Content-Type':req.url==='/'?'text/html; charset=utf-8':'text/javascript; charset=utf-8'}).end(fs.readFileSync(join(root,req.url==='/'?'setup.html':'setup.js')));
  if(req.method!=='POST'||req.url!=='/setup'||req.headers.origin!==origin||req.headers['x-setup']!==token)return res.writeHead(403).end();
  try{
   let body='';for await(const chunk of req){body+=chunk;if(body.length>6000)throw Error()}
   install(JSON.parse(body));res.end('Saved. Run npm run doctor, then follow the live installation guide.');server.close()
  }catch(e){res.writeHead(400).end(e.code||e instanceof SyntaxError||e instanceof RangeError?'Check configuration, timezone and file permissions.':e.message||'Invalid input')}
 });
 server.listen(18718,'127.0.0.1',()=>console.log('Open the one-time setup link locally (expires in ten minutes): '+origin+'/#'+token));
 setTimeout(()=>server.close(),600000).unref()
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)wizard()
