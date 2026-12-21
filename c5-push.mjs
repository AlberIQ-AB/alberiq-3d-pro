// Only allow fixed messages onto a device lock screen. Keep the event itself local.
const titles = new Map([
 ['Skrivaren har svalnat','Printer has cooled down'],
 ['Klar','Print complete'],['Avbruten','Print cancelled'],
 ['Avslutad – kontrollera resultatet','Print ended – check result'],
 ['Kontrollera kameran','Check camera'],['Kontakt återställd','Connection restored'],
 ['Skrivarfel','Printer error'],['Utskrift pågår','Printing'],
 ['Utskriften pausad','Print paused'],['Kontrollera utskriften','Check print'],
 ['Kameran svarar inte','Camera unavailable'],['Lite filament kvar','Low filament'],
 ['Ingen kontakt','Connection lost']
]);
export function publicNotice(event,language){
 const sv=language==='sv',cool=event.kind==='cooldown',test=event.kind==='test';
 const key=cool?'Skrivaren har svalnat':event.title;
 const title=!test&&titles.has(key)?(sv?key:titles.get(key)):'AlberiQ 3D Pro';
 const body=test?(sv?'Notiser är aktiverade.':'Notifications enabled.'):
  cool?(sv?'Kontrollera skrivaren på plats. Strömmen är kvar.':'Check the printer in person. Power stays on.'):
  (sv?'Öppna panelen för mer information.':'Open the dashboard for details.');
 return {title,body,time:Number.isSafeInteger(event.time)?event.time:Date.now()};
}
export function pushSubject(address){
 if(!address)return null;
 if(typeof address!=='string'||address.length>200||!/^[-a-z0-9._+]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(address)||/\.(?:ts\.net|local|internal|invalid|lan)$/i.test(address))throw Error('Use a public contact email for Web Push.');
 return 'mailto:'+address;
}
