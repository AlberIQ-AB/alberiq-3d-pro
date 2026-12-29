export const launching100=new Set()
export function move100({job,from,to,rev},{queue,get,put,atomic}){
 return atomic(()=>{
  const j=queue().find(x=>x.job===job)
  if(!j||launching100.has(job)||!['Förberedd','Överförd','Sparad','Borttagen'].includes(j.stage))throw Error('Jobbet kan inte flyttas nu.')
  if(from!==j.stage||rev!==j.rev100)throw Error('Kön har ändrats. Uppdatera listan.')
  if(!['queue','later','removed'].includes(to)||to===j.folder100)throw Error('Ogiltigt val.')
  const c=get('center59')
  if(c?.list?.includes(job))put('center59',{...c,rev:c.rev+1,list:c.list.filter(x=>x!==job)})
  put('priority',get('priority',[]).filter(x=>x!==job))
  put('folders100',{...get('folders100',{}),[job]:{to,rev:rev+1}})
  return {ok:true}
 })
}
