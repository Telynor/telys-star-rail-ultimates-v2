// Render the real DM Combat menu inside a compact Foundry application shell.
// The pop-out is an actual same-origin Chromium window and uses the live parent Actor docs.
const {chromium}=require("playwright"), assert=require("node:assert/strict"), fs=require("node:fs/promises"), path=require("node:path"), http=require("node:http"), vm=require("node:vm");
const root=path.resolve(__dirname,".."), ID="telys-star-rail-ultimates";
(async()=>{
 const existing=await fs.readFile(path.join(__dirname,"alternate-orb-ui.cjs"),"utf8"),box={require,__dirname};
 vm.createContext(box);vm.runInContext(existing.slice(0,existing.indexOf("(async()=>{"))+"\nthis.fixtureBootstrap=bootstrap;",box);
 const base=box.fixtureBootstrap.slice(0,box.fixtureBootstrap.indexOf("const alt=await import"));
 const bootstrap=base+`
 // Model the documented v14 ApplicationV2 lifecycle. Block raw window.open
 // as the Electron desktop app does; only the native detach API may open it.
 const nativeBrowserOpen=window.open.bind(window);
 window.rawPopups=0;window.nativeDetaches=0;window.nativeAttaches=0;window.rejectNativeDetach=false;
 window.open=()=>{window.rawPopups++;return null};
 foundry.applications.api.ApplicationV2=class {
   constructor(){this.options=this.constructor.DEFAULT_OPTIONS;this.rendered=false;this.element=null;this.detachedWindow=null;}
   _canRender(){} _onRender(){} _onDetach(){} _onAttach(){} _onClose(){} bringToFront(){}
   async render(options={}){if(this._canRender(options)===false)return this;
     if(!this.element){this.element=document.createElement("section");this.element.className="application tsru-dm-combat-window";this.element.innerHTML='<div class="window-header">HSR DM Combat menu</div><div class="window-content"></div>';document.body.append(this.element);}
     const markup=await this._renderHTML();this._replaceHTML(markup,this.element.querySelector(".window-content"));this.rendered=true;this._onRender({},options);return this;
   }
   async detachWindow(){
     if(window.rejectNativeDetach)throw Error("simulated native popup denial");
     const popup=nativeBrowserOpen("about:blank","tsru-native-detach-test","popup,width=520,height=650");
     if(!popup)throw Error("test popup failed");
     window.nativeDetaches++;this.detachedWindow=popup;const doc=popup.document;
     const base=doc.createElement("base");base.href=document.baseURI;doc.head.append(base);
     for(const style of document.querySelectorAll('head link[rel="stylesheet"],head style'))doc.head.append(doc.importNode(style,true));
     doc.body.append(doc.adoptNode(this.element));this._onDetach(document,doc);
     popup.addEventListener("pagehide",()=>{if(this.detachedWindow===popup)this.attachWindow()},{once:true});
     this.closePoll=window.setInterval(()=>{if(this.detachedWindow===popup&&popup.closed)this.attachWindow()},100);
     return this.render({force:false});
   }
   async attachWindow(){
     if(!this.detachedWindow)return this;
     const popup=this.detachedWindow,old=this.element.ownerDocument;this.detachedWindow=null;
     window.clearInterval(this.closePoll);
     document.body.append(document.adoptNode(this.element));this._onAttach(old,document);
     window.nativeAttaches++;if(!popup.closed)popup.close();
     return this.render({force:false});
   }
   async close(){if(this.detachedWindow){const popup=this.detachedWindow;this.detachedWindow=null;window.clearInterval(this.closePoll);popup.close();}this.element?.remove();this.element=null;this.rendered=false;this._onClose({});return this;}
 };
 window.renderTemplate=async(url,data)=>Handlebars.compile(await(await fetch("/templates/"+url.split("/").at(-1))).text())(data);
 Handlebars.registerHelper("checked",v=>v?"checked":"");
 const core=await import("/scripts/module.js");window.core=core;
 const make=(id,name,mainParty,enabled=true)=>({ ...a,id,uuid:"Actor."+id,name,type:"character",flags:{[ID]:{ultimate:{mainParty,enhancedStanceEnabled:enabled,enhancedStanceActive:false}}},
 getFlag(_,k){return this.flags[ID][k]},async update(changes){window.stanceUpdates.push(this.uuid);for(const [p,v] of Object.entries(changes))set(this,p,v);}});
 window.stanceUpdates=[];window.notices=[];window.turns=0;
 window.partyActor=make("party","Main Party",true);window.activeActor=make("active","Live Initiative",false);window.ineligible=make("other","Offstage Character",false);
 window.disabled=make("disabled","No Enhanced Stance",true,false);
 window.synthetic=make("synthetic","Unlinked Live Token",false);synthetic.uuid="Scene.map.Token.token.Actor.synthetic";
 window.temp=make("temp","Temporary-only Entry",false);
 const entry=(actor,flag="")=>({id:actor.id+"-turn",actor,actorId:actor.id,name:actor.name,getFlag:(_,key)=>key===flag});
 const extras=Array.from({length:25},(_,i)=>make("extra"+i,"Party Extra "+String(i).padStart(2,"0"),true));
 game.actors.splice(0,game.actors.length,partyActor,activeActor,ineligible,disabled,temp,...extras);
 combat.combatants=[entry(activeActor),entry(synthetic),entry(temp,"temporaryUltimate"),entry(activeActor,"temporaryUltimate")];
 combat.combatants.get=id=>combat.combatants.find(v=>v.id===id);combat.turns=combat.combatants;combat.combatant=combat.combatants[0];combat.nextTurn=async()=>{window.turns++};

 const elements=["fire","ice","wind","physical","quantum","imaginary","lightning","lumin"].map(id=>({id,name:id,icon:"/test-art/red.svg",color:"#ff6666"}));settings.elements=elements;
 window.weakTokens={};window.weakBatches=[];
 const weak=(id,source,name,{locked=false,ally=false,override=["ice"]}={})=>{
  const actor={id:source,type:"npc",name,uuid:"Actor."+source,img:"/test-art/red.svg",getFlag:(_,key)=>key==="toughness"?{weaknesses:["fire"]}:undefined};
  const doc={id,uuid:"Scene.map.Token."+id,actorId:source,actor,documentName:"Token",disposition:ally?1:-1,flags:{miniWeaknessLocked:locked,miniWeaknessOverride:override,weaknessMode:""},
    getFlag(_,k){return this.flags[k]},async setFlag(_,k,v){this.flags[k]=structuredClone(v)},async unsetFlag(_,k){delete this.flags[k]}};
  weakTokens[id]=doc;return {document:doc,actor,name,id};
 };
 canvas.tokens={placeables:[weak("source","spirit","Air Spirit",{override:["fire","wind"]}),weak("peer","spirit","Renamed Air Spirit"),weak("locked","spirit","Air Spirit",{locked:true}),weak("unrelated","other","Air Spirit"),weak("friend","spirit","Ally Spirit",{ally:true})]};
 canvas.scene={id:"map",async updateEmbeddedDocuments(name,updates){
  if(name!=="Token")throw Error("wrong batch");weakBatches.push(updates.map(u=>u._id));
  for(const u of updates){const doc=weakTokens[u._id];for(const [k,v] of Object.entries(u))if(k.startsWith("flags."))doc.flags[k.split(".").at(-1)]=structuredClone(v);}
 }};
 window.fromUuid=async uuid=>Object.values(weakTokens).find(t=>t.uuid===uuid)||game.actors.find(a=>a.uuid===uuid);
 settings.skillPoints=2;settings.punchline=2;
 window.menu=new core.DMCombatMenu();menu.tab="stances";await menu.render(true);
 window.testReady=true;`;
 const css='html,body{margin:0;background:#1b2832;font:13px Arial}.application{position:absolute;left:4px;top:4px;width:480px;height:560px;display:flex;flex-direction:column;overflow:hidden}.window-header{height:30px;flex:0 0 30px;background:#333;color:white}.window-content{flex:1 1 0;min-height:0;display:flex;flex-direction:column}button{width:100%;margin:0;line-height:1.2}';
 const server=http.createServer(async(req,res)=>{try{
  const url=new URL(req.url,"http://local"),pathname=url.pathname.replace("/modules/"+ID,"");
  if(pathname==="/"){res.setHeader("Content-Type","text/html");res.end('<!doctype html><html><head><script src="/handlebars.js"></script><script src="/jquery.js"></script>'+["ultimates","finality","help","alternate-ultimates","multitype"].map(n=>'<link rel="stylesheet" href="/styles/'+n+'.css">').join("")+'<style>'+css+'</style></head><body><script type="module">'+bootstrap+'</script></body></html>');return;}
  if(pathname==="/handlebars.js"||pathname==="/jquery.js"){res.setHeader("Content-Type","text/javascript");res.end(await fs.readFile(require.resolve(pathname==="/jquery.js"?"jquery":"handlebars/dist/handlebars.js")));return;}
  if(pathname.startsWith("/test-art/")){res.setHeader("Content-Type","image/svg+xml");res.end('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="red"/></svg>');return;}
  const file=path.resolve(root,"."+pathname);if(!file.startsWith(root+path.sep))throw Error("Invalid path");let content=await fs.readFile(file);
  if(pathname==="/scripts/module.js")content=content.toString()+"\nrefreshToughnessBars=()=>{};export {DMCombatMenu,state};";
  res.setHeader("Content-Type",pathname.endsWith(".css")?"text/css":/\.m?js$/.test(pathname)?"text/javascript":pathname.endsWith(".json")?"application/json":"application/octet-stream");res.end(content);
 }catch(e){res.writeHead(404);res.end(e.message)}});
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||undefined,args:["--no-sandbox","--disable-dev-shm-usage"]});
  const page=await browser.newPage({viewport:{width:1000,height:850}}),errors=[];page.on("pageerror",e=>{errors.push(e.message);console.error(e.stack)});
  await page.goto(`http://127.0.0.1:${server.address().port}`);await page.waitForFunction(()=>window.testReady);
  const roster=await page.locator("[data-dm-stance]").evaluateAll(nodes=>nodes.map(n=>n.dataset.dmStance));
  assert.ok(roster.includes("Actor.party"));assert.ok(roster.includes("Actor.active"));assert.ok(roster.includes("Scene.map.Token.token.Actor.synthetic"));assert.ok(!roster.includes("Actor.other"));assert.ok(!roster.includes("Actor.disabled"));assert.ok(!roster.includes("Actor.temp"));assert.equal(roster.length,28);
  const measure=async p=>p.locator(".tsru-dm-combat-menu").evaluate(form=>{
   const rect=n=>{const r=n.getBoundingClientRect();return {top:r.top,bottom:r.bottom,width:r.width,height:r.height,left:r.left}};
   const body=form.querySelector(".tsru-dm-scroll");
   return {nav:rect(form.querySelector(".tsru-dm-tabs")),tabs:[...form.querySelectorAll("[data-dm-tab]")].map(rect),body:rect(body),footer:rect(form.querySelector(".tsru-dm-footer")),scrollHeight:body.scrollHeight,clientHeight:body.clientHeight};
  });
  const verify=m=>{assert.equal(m.tabs.length,8);m.tabs.forEach(t=>assert.ok(Math.abs(t.height-34)<.1));assert.ok(m.nav.bottom<=m.body.top+.5);assert.ok(m.body.bottom<=m.footer.top+.5);assert.ok(m.body.height>20);assert.ok(m.tabs.every(t=>t.bottom<=m.nav.bottom+.5));};
  for(const [width,height] of [[476,558],[524,511],[720,750],[350,420]]){
   await page.evaluate(([width,height])=>Object.assign(menu.element.style,{width:width+"px",height:height+"px"}),[width,height]);
   await page.locator('[data-dm-tab="stances"]').click();await page.waitForSelector('[data-dm-stance="Actor.party"]');
   const tall=await measure(page);verify(tall);assert.ok(tall.scrollHeight>tall.clientHeight);
   await page.locator('[data-dm-tab="dot"]').click();await page.waitForSelector("[data-dm-dot-panel]");
   const short=await measure(page);verify(short);assert.deepEqual(short.tabs,tall.tabs);assert.deepEqual(short.nav,tall.nav);
   console.log("PASS fixed navigation",width,height);
  }
  await page.locator('[data-dm-tab="stances"]').click();await page.waitForSelector('[data-dm-stance="Actor.party"]');
  // Automatic combat refresh must preserve the existing menu DOM/focus when
  // its visible state did not change (even during large update bursts).
  const stable=await page.evaluate(async()=>{
    const before=menu.element.querySelector('[data-dm-stance="Actor.party"]');
    const scroller=menu.element.querySelector('[data-dm-scroll]');scroller.scrollTop=130;
    for(let i=0;i<100;i++)menu.refresh({ifChanged:true});
    await new Promise(r=>setTimeout(r,75));
    return {same:before===menu.element.querySelector('[data-dm-stance="Actor.party"]'),scroll:scroller.scrollTop};
  });
  assert.equal(stable.same,true);assert.ok(stable.scroll>0);
  // A native detachment refusal must leave the live docked menu usable.
  await page.evaluate(()=>{window.rejectNativeDetach=true});
  await page.locator("[data-dm-popout]").click();
  await page.waitForFunction(()=>notices.some(n=>n.includes("Foundry could not detach")));
  assert.ok(await page.locator(".application").isVisible());
  await page.evaluate(()=>{window.rejectNativeDetach=false});
  const popupPromise=page.waitForEvent("popup");await page.locator("[data-dm-popout]").click();const popup=await popupPromise;
  popup.on("pageerror",e=>{errors.push(e.message);console.error(e.stack)});
  await popup.waitForSelector('[data-dm-stance="Actor.party"]');await popup.waitForFunction(()=>getComputedStyle(document.querySelector(".tsru-dm-tabs")).gridAutoRows==="34px");
  verify(await measure(popup));assert.equal(await page.locator(".application").isVisible(),false);
  await popup.locator('[data-dm-stance="Scene.map.Token.token.Actor.synthetic"]').click();
  await popup.waitForFunction(()=>document.querySelector('[data-dm-stance="Scene.map.Token.token.Actor.synthetic"]').textContent.includes("Normal"));
  assert.deepEqual(await page.evaluate(()=>stanceUpdates),["Scene.map.Token.token.Actor.synthetic"]);
  await popup.locator('[data-dm-turn="next"]').click();await page.waitForFunction(()=>turns===1);
  // Global combat updates use the same refresh path while the popup is open.
  await page.evaluate(()=>{game.combat.combatants=game.combat.combatants.filter(c=>c.actor!==activeActor);menu.refresh({ifChanged:true})});
  await popup.waitForFunction(()=>!document.querySelector('[data-dm-stance="Actor.active"]'));
  await popup.locator('[data-dm-tab="weaknesses"]').click();await popup.waitForSelector('[data-dm-collapse-weakness="Scene.map.Token.source"]');verify(await measure(popup));
  assert.equal(await popup.locator(".tsru-dm-weakness-row").count(),4,"ally excluded");
  const row=popup.locator(".tsru-dm-weakness-row").filter({has:popup.locator('[data-dm-collapse-weakness="Scene.map.Token.source"]')});
  const toggle=row.locator("[data-dm-collapse-weakness]");assert.equal(await toggle.getAttribute("aria-expanded"),"false");
  assert.ok((await row.boundingBox()).height<48,"collapsed row is one line");
  await toggle.click();assert.equal(await toggle.getAttribute("aria-expanded"),"true");
  const boxes=await row.locator(".tsru-dm-elements button").evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().width));assert.ok(boxes.every(w=>w<150),"compact weakness chips");
  await row.locator("[data-dm-apply-like]").click();await page.waitForFunction(()=>weakBatches.length===1);
  await popup.waitForFunction(()=>document.querySelector('[data-dm-collapse-weakness="Scene.map.Token.source"]').getAttribute("aria-expanded")==="true");
  assert.deepEqual(await page.evaluate(()=>weakBatches[0]),["peer"]);
  assert.deepEqual(await page.evaluate(()=>weakTokens.peer.flags.miniWeaknessOverride),["fire","wind"]);
  assert.deepEqual(await page.evaluate(()=>weakTokens.locked.flags.miniWeaknessOverride),["ice"]);
  assert.deepEqual(await page.evaluate(()=>weakTokens.unrelated.flags.miniWeaknessOverride),["ice"]);
  assert.deepEqual(await page.evaluate(()=>weakTokens.friend.flags.miniWeaknessOverride),["ice"]);
  await row.locator('[data-dm-mode="Scene.map.Token.source"][data-mode="none"]').click();
  await popup.waitForFunction(()=>document.querySelector('[data-dm-collapse-weakness="Scene.map.Token.source"]').closest("article").querySelector(".tsru-dm-weakness-summary").textContent.includes("None active"));
  await row.locator("[data-dm-apply-like]").click();await page.waitForFunction(()=>weakBatches.length===2);
  assert.equal(await page.evaluate(()=>weakTokens.peer.flags.weaknessMode),"none");
  await toggle.click();assert.equal(await toggle.getAttribute("aria-expanded"),"false");
  await popup.locator('[data-dm-tab="dot"]').click();await popup.waitForSelector("[data-dm-dot-panel]");verify(await measure(popup));
  await popup.locator("[data-dm-popout]").click();await page.waitForSelector(".application",{state:"visible"});
  await page.waitForSelector("[data-dm-dot-panel]");assert.ok(popup.isClosed());
  // Reopen and close via the browser-window close control, restoring docked menu.
  const reopen=page.waitForEvent("popup");await page.locator("[data-dm-popout]").click();const p2=await reopen;await p2.waitForSelector("[data-dm-dot-panel]");await p2.close();await page.waitForSelector(".application",{state:"visible"});
  assert.deepEqual(await page.evaluate(()=>[nativeDetaches,nativeAttaches,rawPopups]),[2,2,0]);
  assert.deepEqual(errors,[]);
  console.log("PASS native v14 detach/attach lifecycle with raw popup blocked; roster, live stance/initiative and grouped weaknesses");
 }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
