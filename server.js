// Optional authenticated inference relay. No customer ledger is stored on the server.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {timingSafeEqual} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {instructions,validate} from './dist/core.js'

const assets={'/':'index.html','/index.html':'index.html','/style.css':'style.css','/app.js':'app.js','/core.js':'core.js'}
export function server(config=process.env,request=fetch){
 let recent=[]
 return createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
  const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
  try{
   const path=req.url.split('?')[0]
   if(req.method==='GET'&&Object.hasOwn(assets,path)){
    const file=assets[path]
    const bytes=await readFile(new URL('./dist/'+file,import.meta.url))
    res.writeHead(200,{'Content-Type':({'html':'text/html','css':'text/css','js':'text/javascript'})[file.split('.')[1]]+'; charset=utf-8'})
    return res.end(bytes)
   }
   if(req.method!=='POST'||!['/api/check','/api/plan'].includes(path))return send(404,{error:'Unknown route'})
   const {ACCESS_CODE,OPENAI_API_KEY,MODEL='gpt-4.1-mini'}=config
   if(!OPENAI_API_KEY||!ACCESS_CODE||ACCESS_CODE.length<16)return send(503,{error:'Inference disabled'})
   const supplied=Buffer.from(req.headers.authorization||''),expected=Buffer.from('Bearer '+ACCESS_CODE)
   if(supplied.length!==expected.length||!timingSafeEqual(supplied,expected))return send(401,{error:'Unauthorized'})
   if(path==='/api/check')return send(204)
   let raw=''
   req.setEncoding('utf8')
   for await(const chunk of req){raw+=chunk;if(raw.length>4096)return send(413,{error:'Too large'})}
   let q
   try{q=JSON.parse(raw)?.q}catch{}
   if(typeof q!=='string'||!q.trim()||q.length>500)return send(400,{error:'Invalid command'})
   recent=recent.filter(t=>t>Date.now()-60000)
   if(recent.length>=12)return send(429,{error:'Try again later'})
   recent.push(Date.now())
   const response=await request('https://api.openai.com/v1/chat/completions',{
    method:'POST',signal:AbortSignal.timeout(20000),
    headers:{Authorization:'Bearer '+OPENAI_API_KEY,'Content-Type':'application/json'},
    body:JSON.stringify({model:MODEL,messages:[{role:'system',content:instructions},{role:'user',content:q}],response_format:{type:'json_object'},max_completion_tokens:100})
   })
   if(!response.ok)throw Error()
   const data=await response.json()
   send(200,validate(JSON.parse(data.choices[0].message.content)))
  }catch{send(502,{error:'Request failed'})}
 })
}
if(import.meta.url===pathToFileURL(process.argv[1]).href)server().listen(Number(process.env.PORT||3000),'0.0.0.0')
