// Exercise the real playback entry point with the actual alpha media and CSS.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const http = require("node:http");
const root = path.resolve(__dirname,"..");
const base = "/modules/telys-star-rail-ultimates/";
(async()=>{
 const server=http.createServer(async(req,res)=>{
  try{
   const url=new URL(req.url,"http://local");
   if(url.pathname==="/"){
    res.setHeader("Content-Type","text/html");
    res.end(`<!doctype html><html><head><style>html,body{margin:0;background:#33aaff;width:100%;height:100%}</style><link rel="stylesheet" href="/styles/ultimates.css"><link rel="stylesheet" href="/styles/finality.css"></head><body><script type="module">window.finality=await import('/scripts/finality.mjs');window.ready=true;</script></body></html>`);return;
   }
   if(url.pathname==="/portrait.svg"){
    res.setHeader("Content-Type","image/svg+xml");
    res.end('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" fill="red"/></svg>');return;
   }
   const rel=url.pathname.startsWith(base)?url.pathname.slice(base.length):url.pathname.slice(1);
   const file=path.resolve(root,rel);
   if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
   const content=await fs.readFile(file);
   const mime=rel.endsWith(".webm")?"video/webm":rel.endsWith(".css")?"text/css":/\.m?js$/.test(rel)?"text/javascript":"application/octet-stream";
   res.setHeader("Content-Type",mime);
   if(req.headers.range){
    const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
    if(match){const start=Number(match[1]),end=match[2]?Math.min(+match[2],content.length-1):content.length-1;
     res.writeHead(206,{"Accept-Ranges":"bytes","Content-Range":`bytes ${start}-${end}/${content.length}`,"Content-Length":end-start+1});res.end(content.subarray(start,end+1));return;}
   }
   res.setHeader("Accept-Ranges","bytes");res.setHeader("Content-Length",content.length);res.end(content);
  }catch(error){res.writeHead(404);res.end(error.message);}
 });
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||undefined,args:["--no-sandbox","--autoplay-policy=no-user-gesture-required"]});
  const page=await browser.newPage({viewport:{width:1920,height:1055}});
  await page.goto(`http://127.0.0.1:${server.address().port}`);
  await page.waitForFunction(()=>window.ready);
  await page.evaluate(()=>{window.stop=finality.playClock({portrait:"/portrait.svg",serial:"viewport-test",startedAt:Date.now()},{preview:true});});
  await page.waitForFunction(()=>{const e=document.querySelector(".tsru-finality-cinematic");return e&&+e.dataset.finalityFrameTime>.18&&+e.dataset.finalityFrameTime<1.35;},null,{timeout:10000});
  // Freeze the real decoded frame and check immediate resizing while paused.
  await page.evaluate(()=>document.querySelector(".tsru-finality-clock-stage video").pause());
  const sizes=[{width:1920,height:1055},{width:2560,height:1080},{width:1280,height:800},{width:1920,height:1080},{width:900,height:1280}];
  for(const size of sizes){
   await page.setViewportSize(size);
   const actual=await page.evaluate(()=>{
    const stage=document.querySelector(".tsru-finality-clock-stage"),video=stage.querySelector("video"),portrait=stage.querySelector(".tsru-finality-clock-portrait");
    const {radius}=finality.clockAperture(+stage.parentElement.dataset.finalityFrameTime);
    const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}};
    return {stage:rect(stage),video:rect(video),portrait:rect(portrait),diameter:radius*2*1.035,fit:getComputedStyle(video).objectFit};
   });
   for(const r of [actual.stage,actual.video]){
    assert.equal(r.x,0);assert.equal(r.y,0);
    assert.equal(r.width,size.width);assert.equal(r.height,size.height);
   }
   assert.equal(actual.fit,"fill");
   assert.ok(actual.diameter>0);
   const near=(a,b)=>assert.ok(Math.abs(a-b)<1.1,`${a} != ${b}`);
   near(actual.portrait.width,actual.diameter*size.width*9/16);
   near(actual.portrait.height,actual.diameter*size.height);
   near(actual.portrait.x+actual.portrait.width/2,size.width/2);
   near(actual.portrait.y+actual.portrait.height/2,size.height/2);
   console.log(`PASS Finality viewport ${size.width}x${size.height}: edge-to-edge video and aligned portrait`);
  }
  await page.evaluate(()=>window.stop());
  assert.equal(await page.locator(".tsru-finality-cinematic").count(),0);
 }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
