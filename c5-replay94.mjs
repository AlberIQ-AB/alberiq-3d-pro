// Read archived images only. No notification or printer interfaces.
import fs from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import jpeg from 'jpeg-js'
import {contact58} from './c5-contact58.mjs'
import {describe,inspect56} from './c5-vision56.mjs'
import {check58} from './c5-sight58.mjs'
import {camera78,tiles78,decision78} from './c5-camera78.mjs'
export function replay94(h,work,code,trace=[],warnings=[]){
 const model={zones:contact58(code)?.zones||[]},alerts=[]
 let hidden=0,known=0,read=0
 for(let i=0;i<h.frames;i++){
  const path=join(work,String(h.id),i+'.jpg')
  if(!fs.existsSync(path))continue
  const b=fs.readFileSync(path),at=trace[i]?.at??Math.round(fs.statSync(path).mtimeMs)
  const frame=h.id+'/'+i,layer=trace[i]?.layer||warnings.find(x=>x.frame===frame)?.layer||0
  if(layer)known++
  if(at<h.start-10000||at>h.end+10000)throw Error('Missing capture timestamps')
  const raw=jpeg.decode(b,{maxResolutionInMP:3,maxMemoryUsageInMB:48}),f=describe(raw)
  const base=check58(model,raw,model.zones,f.head,i,at,layer,inspect56(model,f,i,at,layer))
  const v=camera78(model,tiles78(f),i,at,base,createHash('sha256').update(b).digest('hex'))
  read++;if(v.hidden)hidden++
  const action=decision78(v,alerts,h.id,at)
  if(action!=='none')alerts.unshift({at,frame,action,kind:v.kind,seconds:Math.round((at-h.start)/1000)})
 }
 return {id:h.id,read,hidden,known,alerts:alerts.reverse()}
}
