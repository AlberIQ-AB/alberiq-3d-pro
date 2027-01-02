// Standalone opt-in receiver. Run on a separate host behind a rate-limiting HTTPS proxy.
import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {pathToFileURL} from 'node:url';
export function collector151(db,clock=()=>new Date()){
 db.exec('CREATE TABLE IF NOT EXISTS totals(day TEXT,version TEXT,n INTEGER NOT NULL,PRIMARY KEY(day,version))');
 const add=db.prepare('INSERT INTO totals VALUES(?,?,1) ON CONFLICT(day,version) DO UPDATE SET n=n+1 WHERE n<1000000');
 const expire=db.prepare('DELETE FROM totals WHERE day<?');
 const trim=()=>expire.run(new Date(clock().getTime()-89*86400000).toISOString().slice(0,10));
 function report(){
  trim();
  return {at:clock().toISOString(),days:db.prepare('SELECT day,version,n FROM totals ORDER BY day DESC, version').all()};
 }
 const server=createServer({maxHeaderSize:4096,requestTimeout:5000,headersTimeout:4000},async(req,res)=>{
  const finish=status=>res.writeHead(status,{'Cache-Control':'no-store','Connection':'close'}).end();
  if(req.method!=='POST'||req.url!=='/v1/active')return finish(404);
  if(req.headers['content-type']!=='application/json'||req.headers.cookie||req.headers.authorization||req.headers.origin)return finish(400);
  if(!req.headers['content-length']||Number(req.headers['content-length'])>48)return finish(413);
  try{
   let raw='';
   for await(const part of req){
    if(raw.length+part.length>48)return finish(413);
    raw+=part;
   }
   const version=JSON.parse(raw)?.version;
   if(!['15.1.0','15.7.0'].includes(version)||raw!==JSON.stringify({version}))return finish(400);
   const day=clock().toISOString().slice(0,10);
   trim();
   return finish(add.run(day,version).changes?204:429);
  }catch{return finish(400)}
 });
 server.maxConnections=32;
 server.setTimeout(5000,socket=>socket.destroy());
 return {server,report};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(!['serve','report'].includes(process.argv[2]))throw Error('Choose serve or report');
 process.umask(0o077);
 const db=new DatabaseSync('daily.db');
 const service=collector151(db);
 if(process.argv[2]==='report'){
  console.log(JSON.stringify(service.report()));db.close();
 }else{
  service.server.listen(18721,'127.0.0.1');
  setInterval(()=>service.report(),86400000).unref();
 }
}
