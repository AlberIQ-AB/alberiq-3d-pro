import {readFileSync} from 'node:fs';
import * as webpush from 'web-push';
import {get,put,atomic} from './c5-store.mjs';
const keys=atomic(()=>get('keys')||put('keys',webpush.generateVAPIDKeys()));
export const publicKey=keys.publicKey;
import {publicNotice,pushSubject} from './c5-push.mjs';
const config=JSON.parse(readFileSync(new URL('./private.json',import.meta.url),'utf8'));
const subject=pushSubject(config.pushContact);
if(subject)webpush.setVapidDetails(subject,keys.publicKey,keys.privateKey);
export function subscribe(sub){
 if(!subject)throw Error('Konfigurera en separat kontaktadress för Web Push i installationen.');
 const url=new URL(sub.endpoint);
 if(url.protocol!=='https:'||url.port||url.username||url.password||!['web.push.apple.com','fcm.googleapis.com','updates.push.services.mozilla.com'].includes(url.hostname)||!sub.keys||!['auth','p256dh'].every(k=>/^[\w-]{15,180}$/.test(sub.keys[k])))throw Error('Ogiltig notisprenumeration.');
 const clean={language:sub.language==='sv'?'sv':'en',endpoint:url.href,keys:{auth:sub.keys.auth,p256dh:sub.keys.p256dh}};
 atomic(()=>put('subs',[clean,...get('subs',[]).filter(s=>s.endpoint!==clean.endpoint)].slice(0,6)));
 return clean
}
export function unsubscribe(endpoint){atomic(()=>put('subs',get('subs',[]).filter(s=>s.endpoint!==endpoint)))}
export async function send(sub,event){
 if(!subject)return false;
 try{await webpush.sendNotification(sub,JSON.stringify(publicNotice(event,sub.language||config.language)),{TTL:event.kind==='cooldown'?60:1800,timeout:10000,urgency:'high'});return true}
 catch(e){if([404,410].includes(e.statusCode))unsubscribe(sub.endpoint);return false}
}
export function notify(title,body,frame=null){
 const ev={title,body,frame,time:Date.now()};
 atomic(()=>put('events',[ev,...get('events',[])].slice(0,100)));
 void Promise.all(get('subs',[]).map(s=>send(s,ev)));
}
