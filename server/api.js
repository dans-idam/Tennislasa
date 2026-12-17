import { openStore } from './database.js';
export function databaseMiddleware(path) {
  const store=openStore(path);
  const middleware=async(req,res,next)=>{
    const route=req.url?.split('?')[0];
    if(!route?.startsWith('/api/')) return next();
    const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
    try {
      const host=req.headers.host||'';
      if(!/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(host)) return send(403,{error:'Akses hanya dari komputer lokal.'});
      if(req.headers.origin && req.headers.origin!==`http://${host}`) return send(403,{error:'Origin tidak diizinkan.'});
      if(route==='/api/state' && req.method==='GET')return send(200,store.read());
      if(!((route==='/api/state' && req.method==='PUT') || (route==='/api/migrate' && req.method==='POST')))return send(404,{error:'Endpoint tidak tersedia.'});
      if(!req.headers['content-type']?.startsWith('application/json'))return send(415,{error:'Gunakan JSON.'});
      let raw='',size=0;for await(const chunk of req){size+=chunk.length;if(size>5*1024*1024){send(413,{error:'Data terlalu besar.'});return;}raw+=chunk;}
      let body;try{body=JSON.parse(raw);}catch{return send(400,{error:'JSON tidak valid.'});}
      const result=route==='/api/migrate'?store.migrate(body.state):store.update(body.state,body.revision);
      send(200,result);
    } catch(error){send(error.status||500,{error:error.status?error.message:'Database lokal tidak dapat diakses.'});}
  };
  return {middleware,close:store.close};
}
export function localDatabasePlugin(path){
  const setup=server=>{const api=databaseMiddleware(path);server.middlewares.use(api.middleware);server.httpServer?.once('close',api.close);};
  return {name:'tennislasa-local-database',configureServer:setup,configurePreviewServer:setup};
}
