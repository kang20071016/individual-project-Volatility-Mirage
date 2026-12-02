import http from "node:http";
import worker from "../dist/server/index.js";
const port=Number(process.env.PORT||8510);
http.createServer(async(req,res)=>{
  const body=req.method==="POST"?await new Promise(resolve=>{const parts=[];req.on("data",x=>parts.push(x));req.on("end",()=>resolve(Buffer.concat(parts)))}):undefined;
  const request=new Request("http://127.0.0.1:"+port+req.url,{method:req.method,headers:req.headers,body});
  const response=await worker.fetch(request,{});
  res.writeHead(response.status,Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
}).listen(port,"127.0.0.1",()=>console.log("Preview at http://127.0.0.1:"+port));
