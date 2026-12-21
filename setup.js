const token=location.hash.slice(1),form=document.querySelector('form'),submit=form.querySelector('button'),msg=document.querySelector('[role=status]');
history.replaceState(null,'','/');
form.elements.zone.value=Intl.DateTimeFormat().resolvedOptions().timeZone;
const translations={
 'Connect your printer':'Anslut skrivaren',
 'Local setup · Read-only printer access. Keep the printer on your trusted LAN. Nothing will be sent to it during setup.':'Lokal installation · Endast läsning. Behåll skrivaren i ditt betrodda nätverk. Inget skickas till den under installationen.',
 'Printer and built-in camera':'Skrivare och inbyggd kamera','Display name':'Visningsnamn','Private LAN IPv4':'Lokal IPv4-adress','Serial number':'Serienummer','Device ID · LAN Only':'Enhets-ID · LAN Only','The camera uses the same printer address.':'Kameran använder skrivarens adress.',
 'Private access':'Privat åtkomst','Dedicated Tailscale hostname ending in .ts.net':'Eget Tailscale-värdnamn som slutar på .ts.net','Exact Tailscale login':'Exakt inloggningsnamn i Tailscale',
 'Preferences':'Inställningar','Language':'Språk','Time zone':'Tidszon','Accounting currency':'Valuta','Use one currency for all spool prices and electricity rates. No conversion.':'Använd samma valuta för alla rullar och elpriser. Ingen omräkning görs.',
 'Optional energy meter':'Valfri elmätare','Shelly Gen3 LAN IPv4':'Lokal IPv4-adress för Shelly Gen3','MAC · 12 uppercase hex digits':'MAC · 12 hexadecimala tecken med versaler','Fixed price per kWh':'Fast pris per kWh',
 'Optional Web Push':'Valfria pushnotiser','Public contact email for push providers':'Offentlig kontaktadress för pushleverantörer','Use a dedicated public mailbox. Leave blank to keep notifications in the dashboard only.':'Använd en separat offentlig e-postadress. Lämna tomt för att bara visa notiser i panelen.',
 'Save private settings':'Spara privata inställningar','Check the one-time URL.':'Kontrollera engångslänken.',
 'Saved. Run npm run doctor, then follow the live installation guide.':'Sparat. Kör npm run doctor och följ sedan installationsguiden.',
 'Setup unavailable. Check the local process.':'Installationen svarar inte. Kontrollera den lokala processen.',
 'Use a public contact email for Web Push.':'Ange en offentlig kontaktadress för pushnotiser.',
 'Check LAN address, serial and Device ID.':'Kontrollera nätverksadress, serienummer och enhets-ID.',
 'Check Tailscale host and login.':'Kontrollera värdnamn och inloggningsnamn i Tailscale.',
 'Check optional meter address and MAC.':'Kontrollera elmätarens IP- och MAC-adresser.',
 'Invalid fixed price.':'Ogiltigt fast pris.','Select currency.':'Välj valuta.',
 'Existing installation. Refusing to overwrite.':'Det finns redan en installation. Inget skrivs över.',
 'Check configuration, timezone and file permissions.':'Kontrollera inställningar, tidszon och filbehörigheter.',
 'Invalid input':'Ogiltiga uppgifter'
};
const nodes=[...document.querySelectorAll('h1,p,legend,small,label,button')].map(e=>[e.firstChild,e.firstChild?.textContent]).filter(([n])=>n?.nodeType===3);
const local=s=>form.elements.language.value==='sv'?translations[s]||s:s;
function switchLanguage(){
 document.documentElement.lang=form.elements.language.value;
 for(const [node,original] of nodes)node.data=original.replace(/^(\d+\s+)?(.+)$/,(_,n,label)=>(n||'')+local(label));
 msg.textContent='';
}
form.elements.language.onchange=switchLanguage;
switchLanguage();
submit.disabled=!token;
form.onsubmit=async e=>{
 e.preventDefault();submit.disabled=true;
 try{
  const res=await fetch('/setup',{method:'POST',headers:{'X-Setup':token,'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});
  msg.textContent=local(await res.text()||'Check the one-time URL.');
  if(res.ok){form.reset();form.remove()}else submit.disabled=false
 }catch{msg.textContent=local('Setup unavailable. Check the local process.')}
}
