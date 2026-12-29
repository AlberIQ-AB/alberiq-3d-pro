export function bind82(settings,input,sources){
 settings.layout.forEach((row,i)=>{
  const {force='',diameter=null,low=null,high=null}=input.items[i];
  if(!['','X','Y','Z'].includes(force))throw Error('Ange dragriktning i modellens koordinater.');
  if([diameter,low,high].some(x=>x!==null)&&
     (![diameter,low,high].every(Number.isFinite)||diameter<=0||diameter>150||low<0||low>high||high>20))
    throw Error('Del '+(i+1)+' · ange diameter och både minsta och största diameterspel i mm, eller lämna alla tre tomma.');
  row.fit82={force,diameter,low,high}
 })
}
export function review82(report,j){
 const warnings=[];
 for(const [i,p] of (j.plan81?.parts||[]).entries()){
  const f=p.fit82;if(!f)continue;
  const label='Del '+(i+1)+' · ';
  if(f.across)warnings.push(label+'angiven dragkraft går tvärs genom lagren. Kontrollera lagerriktningen.');
  const holes=f.holes.filter(h=>h.shape==='round');
  if(f.target!=null&&(!holes.length||holes.some(h=>!h.within)))warnings.push(label+'alla hål kunde inte matchas mot valt spel. Kontrollera vilket hål som avses.');
  if(holes.some(h=>!h.vertical))warnings.push(label+'liggande hål. Granska ovansidan och eventuella stöd i hålet.');
  if(f.limited)warnings.push(label+'begränsad hålanalys. Kontrollera måtten manuellt.')
 }
 report.checks.push(...new Set(warnings));return report
}
