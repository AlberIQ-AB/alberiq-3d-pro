import fs from 'node:fs';
const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
export function pages(config={},demo=false){
 const control=!demo&&config.control===true;
 const info={secondaryCamera:!demo&&config.secondaryCamera===true,pushEnabled:!!config.pushContact,control,demo,name:String(config.name||'Creator 5 Pro').slice(0,40),zone:config.zone||'Europe/Stockholm',currency:config.currency||'SEK',language:config.language==='sv'?'sv':'en'};
 const source=read('c5-panel.html'),js=source.split('<script>')[1].split('</script>')[0];
 const html=source.replace('<title>','<link rel="icon" href="/creator5/icon.svg"><link rel="manifest" href="/creator5/manifest.webmanifest"><link rel="stylesheet" href="/creator5/app.css"><script src="/creator5/preferences.js"></script><script defer src="/creator5/app.js"></script><title>').replace('<script>'+js+'</script>','<script src="/creator5/telemetry.js"></script>').replace('Endast visning ·',demo?'DEMO ·':'Tailscale ·');
 const pages=new Map([['/',['text/html',html]],['/preferences.js',['text/javascript','window.C5='+JSON.stringify(info)+';\n'+read('c5-locale.js')]],['/telemetry.js',['text/javascript',js]],['/app.js',['text/javascript',read('c5-display.js')+'\n'+read(demo?'c5-simulator.js':'c5-app.js')]],['/app.css',['text/css',read('c5-app.css')]],['/manifest.webmanifest',['application/manifest+json',read('c5.webmanifest')]],['/icon.svg',['image/svg+xml',read('creator5.svg')]]]);
 return (req,res)=>{
  if(req.method!=='GET'||!pages.has(req.url))return false;
  const [type,body]=pages.get(req.url);
  res.writeHead(200,{'Content-Type':type+'; charset=utf-8',
   'Referrer-Policy':'no-referrer','Permissions-Policy':'microphone=(), geolocation=(), payment=()',
   'X-Content-Type-Options':'nosniff','Cache-Control':'no-store'}).end(body);return true
 }
}
export const csp="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src blob:; connect-src 'self'; worker-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
