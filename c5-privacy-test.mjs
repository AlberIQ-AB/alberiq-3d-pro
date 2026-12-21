import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {publicNotice,pushSubject} from './c5-push.mjs';
import {pages} from './c5-web.mjs';
const source=fs.readFileSync('c5-locale.js','utf8');
function language(language){
 const C5={language,currency:'EUR'};
 const ignore=()=>{};
 const doc={documentElement:{},addEventListener:ignore};
 vm.runInNewContext(source,{window:{C5,confirm:ignore,alert:ignore,prompt:ignore},document:doc});
 assert.equal(doc.documentElement.lang,language);
 return C5
}
const en=language('en'),sv=language('sv');
const pairs=[
 ['Skrivaren har svalnat','Printer has cooled down'],
 ['Belysning av','Light off'],
 ['Kontrollera kameran','Check camera'],
 ['Kamerabild saknas','No camera image'],
 ['Jobbet kan inte återupptas. Skriv AVBRYT för att bekräfta.','This cannot be resumed. Type CANCEL to confirm.'],
 ['Pris under jobbet','Rates during print'],
 ['Kostnad i kr','Cost in EUR'],
 ['Lager 2 av 30','Layer 2 of 30'],
 ['Ta bort kopplingen på M1?','Remove assignment from M1?'],
 ['Simulerad avvikelse','Simulated anomaly'],
 ['Kontrollera rullval och mängd för M1','Check spool assignment and remaining material for M1'],
 ['Rullen är tom','Spool empty']
];
for(const [a,b] of pairs){
 assert.equal(en.translate(a),b,a);
 assert.equal(sv.translate(a),a.replace(/\bkr\b/g,'EUR'),a)
}
en.protect({rolls:[{name:'Grön 1,75'}],jobs:[{model:'Min rulle 2,5'}]});
assert.equal(en.translate('Koppla Grön 1,75 till M1?'),'Assign Grön 1,75 to M1?');
assert.equal(en.translate('Min rulle 2,5'),'Min rulle 2,5');
const privateEvent={title:'Klar',body:'private-job',frame:'private-frame',time:12345,other:'secret'};
for(const lang of ['sv','en']){
 const result=publicNotice(privateEvent,lang);
 assert.equal(result.title,lang==='sv'?'Klar':'Print complete');
 for(const ev of [privateEvent,{...privateEvent,title:'secret'},{...privateEvent,kind:'cooldown'},{...privateEvent,kind:'test'}]){
  const msg=publicNotice(ev,lang);
  assert.deepEqual(Object.keys(msg),['title','body','time']);
  assert.doesNotMatch(JSON.stringify(msg),/secret|private/);
 }
 assert.match(publicNotice({kind:'cooldown'},lang).body,lang==='sv'?/Strömmen/:/Power stays on/);
}
assert.equal(pushSubject(null),null);
assert.throws(()=>pushSubject('private'));
assert.throws(()=>pushSubject(['local@host','ts','net'].join('.')));
const address=['alerts','example.org'].join('@');
assert.equal(pushSubject(address),'mailto:'+address);
pages({pushContact:address,hostName:'private-host',login:'private-login'})({method:'GET',url:'/preferences.js'},
 {writeHead(){return this},end(src){assert.ok(!src.includes(address)&&!src.includes('private-host')&&!src.includes('private-login'))}});
console.log('OK: EN/SV, custom labels, notification privacy, public settings');
