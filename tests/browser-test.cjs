const {chromium}=require('playwright');const assert=require('node:assert/strict');const fs=require('fs');
(async()=>{
 let bundled=null;try{bundled=require('@sparticuz/chromium')}catch{};const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||(bundled?await bundled.executablePath():undefined),headless:true,args:[...(bundled?.args??[]),'--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 fs.mkdirSync('work',{recursive:true});const errors=[];let passed=0;const page=await browser.newPage();page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log('browser',m.text());});
 for(const [w,h,client] of [[960,540,0],[1920,1080,1],[1200,500,1],[600,800,1]]){
  await page.setViewportSize({width:w,height:h});
  await page.goto((process.env.GLASS_TEST_BASE??'http://127.0.0.1:8765')+'/tests/browser-harness.html?w='+w+'&h='+h+'&client='+client);
  await page.waitForFunction(()=>window.ready===true,{timeout:30000});
  const old=await page.evaluate(()=>window.testAPI.renderAt(0));
  console.log('old',w,h,client,old);assert.equal(old.failed,false);assert.equal(old.hasFrame,true);assert.ok(old.color[0]>170&&old.color[1]>120);
  const native=await page.evaluate(()=>window.testAPI.renderAt(.05));assert.equal(native.failed,false);
  // Force the actual filter clock into the breakup phase and seek the same overlay frame.
  await page.evaluate(async()=>{let f=window.testAPI.filter;f._telys.video.pause();f._telys.video.currentTime=3.45;await new Promise((r,j)=>{f._telys.video.addEventListener('seeked',r,{once:true});setTimeout(r,600);});f._telys.start=performance.now()-3450;});
  const mid=await page.evaluate(()=>window.testAPI.renderAt(.77));assert.equal(mid.failed,false);
  await page.screenshot({path:'work/native-glass-'+w+'x'+h+'.png'});
  const after=await page.evaluate(()=>window.testAPI.renderAt(1));
  console.log('end',w,h,client,after);assert.equal(after.hasFrame,false);assert.equal(after.failed,false);assert.ok(after.color[1]>150&&after.color[2]>150);
  const png=await page.evaluate(()=>window.testAPI.visualAt(3.5));fs.writeFileSync('work/browser-glass-'+w+'x'+h+'.png',Buffer.from(png.split(',')[1],'base64'));
  await page.evaluate(()=>window.testAPI.dispose());
  passed++;
 }
 await page.setViewportSize({width:960,height:540});
 await page.goto((process.env.GLASS_TEST_BASE??'http://127.0.0.1:8765')+'/tests/browser-harness.html?startup=1');
 await page.waitForFunction(()=>window.ready===true,{timeout:30000});
 const startup=await page.evaluate(()=>window.testAPI.renderAt(0));
 console.log('startup',startup);assert.equal(startup.skip,true);assert.equal(startup.hasFrame,false);
 assert.ok(startup.color[1]>150&&startup.color[2]>150,"the target should appear immediately at progress zero");
 const later=await page.evaluate(()=>window.testAPI.renderAt(.5));assert.equal(later.hasFrame,false);assert.equal(later.skip,true);
 const cancels=await page.evaluate(()=>window.testAPI.getCancelCount());assert.equal(cancels,1);
 const next=await page.evaluate(()=>window.testAPI.nextActivation());assert.equal(next.skip,false);assert.equal(next.hasFrame,true);assert.ok(next.color[0]>170&&next.color[1]>120);
 await page.evaluate(()=>window.testAPI.dispose());
 assert.deepEqual(errors,[]);console.log('PASS',passed,'actual Pixi WebGL + browser alpha video scenarios and startup/next-scene regression');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
