// Read-only, loopback-only viewer. No Vite or external dependency at runtime.
import { createServer } from 'node:http'
import { createReadStream,existsSync,readFileSync,realpathSync,statSync } from 'node:fs'
import { dirname,extname,join,resolve,sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
import { pipeline } from 'node:stream'

const here=dirname(fileURLToPath(import.meta.url))
const types={
  '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8',
  '.glb':'model/gltf-binary','.bin':'application/octet-stream','.mp4':'video/mp4',
  '.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp'
}
const host='127.0.0.1'
const dist=join(here,'dist')
const gallery=join(here,'gallery')
const ready=()=>existsSync(join(gallery,'media','collection.json'))
function identify(){
  const hash=createHash('sha256').update(here).update(readFileSync(join(dist,'index.html')))
  return hash.digest('hex').slice(0,24)
}
function interval(value,size){
  const m=/^bytes=(\d*)-(\d*)$/.exec(value)
  if(!m||(!m[1]&&!m[2]))return null
  const start=m[1]?+m[1]:Math.max(0,size-Number(m[2]))
  const end=m[1]&&m[2]?Math.min(+m[2],size-1):size-1
  if(start>end||end>=size)return null
  return [start,end]
}
export function createPreview(base='/'){
  if(!/^\/(?:[a-zA-Z0-9_-]+\/)*$/.test(base))throw Error('路径应为 / 或 /island/ 这样的目录')
  const id=identify()
  return createServer((req,res)=>{
    const end=(code,headers={})=>{res.writeHead(code,headers);res.end()}
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; connect-src 'self' blob: data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'")
    if(![host,'localhost'].includes(req.headers.host?.split(':')[0]))return end(403)
    if(req.method!=='HEAD'&&req.method!=='GET')return end(405,{'Allow':'GET, HEAD'})
    const path=req.url.split('?')[0]
    if(base!=='/'&&path===base.slice(0,-1))return end(308,{Location:base})
    if(!path.startsWith(base))return end(404)
    const route=path.slice(base.length)
    if(req.url===base&&ready())return end(302,{Location:base+'gallery/','Cache-Control':'no-store','X-Ocean-Terminus':id})
    if(route==='gallery'&&ready())return end(308,{Location:base+'gallery/'})
    const extra=route.startsWith('gallery/')
    if(extra&&!ready())return end(404)
    const name=(extra?route.slice('gallery/'.length):route)||'index.html'
    const mime=types[extname(name)]
    if(!mime||!name.split('/').every(s=>/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*$/.test(s)))return end(404)
    const root=extra?gallery:dist
    let file,stat
    try{
      file=realpathSync(join(root,name))
      if(!file.startsWith(root+sep))return end(404)
      stat=statSync(file)
    }catch{return end(404)}
    if(!stat.isFile())return end(404)
    const tag='"'+[stat.ino,stat.size,stat.mtimeMs].join('-')+'"'
    const hashed=/^assets\/[\w-]+-[\w-]{8,}\.(?:js|css)$/.test(name)
    res.setHeader('Content-Type',mime)
    res.setHeader('Cache-Control',hashed?'public, max-age=31536000, immutable':'no-cache')
    res.setHeader('ETag',tag)
    res.setHeader('Accept-Ranges','bytes')
    res.setHeader('X-Ocean-Terminus',id)
    if(req.headers['if-none-match']===tag)return end(304)
    const range=req.headers.range&&(!req.headers['if-range']||req.headers['if-range']===tag)
    const span=range?interval(req.headers.range,stat.size):[0,stat.size-1]
    if(!span)return end(416,{'Content-Range':'bytes */'+stat.size})
    const [start,endAt]=span
    res.setHeader('Content-Length',endAt-start+1)
    if(range)res.setHeader('Content-Range',`bytes ${start}-${endAt}/${stat.size}`)
    res.writeHead(range?206:200)
    if(req.method==='HEAD'||!stat.size)return res.end()
    pipeline(createReadStream(file,{start,end:endAt}),res,()=>{})
  })
}
async function launch(){
  const options=process.argv.slice(2)
  const value=(prefix,fallback)=>options.find(a=>a.startsWith(prefix))?.slice(prefix.length)??fallback
  const port=Number(value('--port=','4176')),base=value('--base=','/')
  const open=options.includes('--open')
  if(!Number.isInteger(port)||port<0||port>65535)throw Error('无效端口')
  if(!existsSync(join(dist,'index.html')))throw Error('缺少 realtime/dist。请先构建，或重新解压完整离线包。')
  const server=createPreview(base)
  const url=p=>'http://'+host+':'+p+base
  const visit=address=>{
    console.log('海边终着站  '+address)
    if(ready())console.log('沿线影集    '+address+'gallery/')
    if(open&&process.platform==='darwin')spawn('/usr/bin/open',[address],{stdio:'ignore',detached:true}).unref()
  }
  server.on('listening',()=>{
    visit(url(server.address().port))
    console.log('保持此窗口打开。按 Control + C 停止服务。')
  })
  server.once('error',async e=>{
    if(e.code==='EADDRINUSE'&&open){
      const existing=await fetch(url(port),{method:'HEAD',redirect:'manual',signal:AbortSignal.timeout(1400)}).catch(()=>null)
      if(existing?.headers.get('x-ocean-terminus')===identify()){visit(url(port));return}
      server.listen(0,host);return
    }
    console.error(e.code==='EADDRINUSE'?'该端口正在使用，可指定 --port=4177':e.message)
    process.exitCode=1
  })
  server.listen(port,host)
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))launch().catch(e=>{console.error(e.message);process.exitCode=1})
