const http=require('http'),fs=require('fs'),path=require('path');
const root=__dirname,port=Number(process.env.KLIK_PREVIEW_PORT)||4173;
http.createServer((req,res)=>{
 let pathname;try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)}catch{res.writeHead(400).end();return}
 const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
 if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return}
 fs.stat(file,(err,stat)=>{
  if(err||!stat.isFile()){res.writeHead(404).end('Not found');return}
  const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.png':'image/png','.mp4':'video/mp4','.xml':'application/xml; charset=utf-8'};
  const headers={'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache','Accept-Ranges':'bytes'};
  const range=req.headers.range&&/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
  let start=0,end=stat.size-1,status=200;
  if(req.headers.range){
   if(!range){res.writeHead(416,{'Content-Range':`bytes */${stat.size}`}).end();return}
   start=Number(range[1]);end=range[2]?Math.min(Number(range[2]),end):end;
   if(start>end){res.writeHead(416,{'Content-Range':`bytes */${stat.size}`}).end();return}
   status=206;headers['Content-Range']=`bytes ${start}-${end}/${stat.size}`;
  }
  headers['Content-Length']=end-start+1;res.writeHead(status,headers);
  if(req.method==='HEAD'){res.end();return}
  fs.createReadStream(file,{start,end}).on('error',()=>res.destroy()).pipe(res);
 });
}).listen(port,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:'+port));
