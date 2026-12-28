const {chromium}=require('playwright');const assert=require('node:assert/strict');
(async()=>{
let bundled=null;try{bundled=require('@sparticuz/chromium')}catch{}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||(bundled?await bundled.executablePath():undefined),headless:true,args:[...(bundled?.args??[]),'--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const page=await browser.newPage();await page.goto((process.env.GLASS_TEST_BASE??'http://127.0.0.1:8765')+'/tests/media-probe.html');
const frames=await page.evaluate(()=>window.runProbe());console.log(JSON.stringify(frames));
assert.ok(frames[0].averageAlpha>10&&frames[0].averageAlpha<200);
assert.ok(frames[1].nonzero>1000&&frames[1].nonzero<960*540);
assert.ok(frames[2].averageAlpha<5);
await browser.close();console.log('PASS actual muted video decoding with alpha throughout the 4.5s cue.');
})().catch(e=>{console.error(e);process.exit(1)});
