const fs=require('fs');fs.mkdirSync('work',{recursive:true});const cp=require('child_process');const {createCanvas,Path2D,loadImage}=require('@napi-rs/canvas');
(async()=>{
const {GEOMETRY:G,PARTICLES:P}=await import('../scripts/geometry.mjs');
const {shardTransform}=await import('../scripts/compositor.mjs');
const {NETWORK,visibleIntervals,edgePoint,edgeProgress}=await import('../scripts/fracture.mjs');
const W=960,H=540,OUTW=2560,OUTH=1440,S=OUTW/W;
const c=createCanvas(OUTW,OUTH),ctx=c.getContext('2d');
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const rgba=(r,g,b,a)=>'rgba('+[Math.round(r),Math.round(g),Math.round(b),clamp(a)].join(',')+')';
const paths=G.paths.map(p=>p.map(([x,y])=>[x*W,y*H]));
const polygons=G.shards.map(p=>p.vertices.map(([x,y])=>[x*W,y*H]));
function pathOf(points,closed=false){const p=new Path2D();points.forEach((v,i)=>i?p.lineTo(...v):p.moveTo(...v));if(closed)p.closePath();return p;}
const polyPaths=polygons.map(p=>pathOf(p,true));
function line(q,stroke,width){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(pathOf(q));}
// Build a single compound silhouette of all shared fracture boundaries.
// No independent round-capped strokes. Newly exposed edges taper to a sharp
// growth front; once the front reaches a junction the connected branches grow.
function addWedge(path,e,u0,u1,factor=1,offset=0){
 if(u1-u0<1e-6)return;
 const dx=e.b[0]-e.a[0],dy=e.b[1]-e.a[1],nx=-dy/e.len,ny=dx/e.len;
 const steps=Math.max(2,Math.ceil(e.len*(u1-u0)/14)),left=[],right=[];
 for(let n=0;n<=steps;n++){
  const u=u0+(u1-u0)*n/steps,p=edgePoint(e,u);
  const taperLeft=u0>1e-6?clamp((u-u0)*e.len/9):1;
  const taperRight=u1<1-1e-6?clamp((u1-u)*e.len/9):1;
  const w=.5*e.weight*factor*(.90+.10*Math.sin(u*7+e.theta))*Math.min(taperLeft,taperRight);
  const ox=nx*e.weight*offset,oy=ny*e.weight*offset;
  left.push([p[0]+ox+nx*w,p[1]+oy+ny*w]);right.push([p[0]+ox-nx*w,p[1]+oy-ny*w]);
 }
 const pts=left.concat(right.reverse());path.moveTo(...pts[0]);for(const v of pts.slice(1))path.lineTo(...v);path.closePath();
}
function silhouette(t,factor,offset=0,join=true){
 const path=new Path2D(),nodes=new Map();
 for(const e of NETWORK.edges)for(const [u,v] of visibleIntervals(e,t)){
  addWedge(path,e,u,v,factor,offset);
  if(u===0){const a=e.keys[0],n=nodes.get(a)||{p:e.a,count:0,w:Infinity};n.count++;n.w=Math.min(n.w,e.weight*factor/2);nodes.set(a,n);}
  if(v===1){const a=e.keys[1],n=nodes.get(a)||{p:e.b,count:0,w:Infinity};n.count++;n.w=Math.min(n.w,e.weight*factor/2);nodes.set(a,n);}
 }
 // tiny junction fills, only where at least two real crack branches meet.
 if(join)for(const {p,count,w} of nodes.values())if(count>1&&w>.05){path.moveTo(p[0]+w,p[1]);path.arc(p[0],p[1],w,0,Math.PI*2);path.closePath();}
 return path;
}
const paneEdges=polygons.map((_p,i)=>NETWORK.edges.filter(e=>e.faces.includes(i)).sort((a,b)=>b.len*(.6+.4*Math.abs(Math.cos(b.theta-.5)))-a.len*(.6+.4*Math.abs(Math.cos(a.theta-.5)))));
function facet(i,fade=1,pulse=0,glint=0,t=9){
 const p=polygons[i],path=polyPaths[i],strength=G.shards[i].shade;
 // Shade only from an actual shared interior fracture edge, never the screen border.
 const eds=paneEdges[i].filter(e=>edgeProgress(e,t)>.45);
 if(!eds.length)return;
 const e=eds[i%Math.min(3,eds.length)],a=e.a,b=e.b,center=G.shards[i].center.map((v,k)=>v*(k?H:W));
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.max(.001,Math.hypot(dx,dy));let nx=-dy/len,ny=dx/len;
 const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;if((center[0]-mx)*nx+(center[1]-my)*ny<0){nx=-nx;ny=-ny;}
 const grad=ctx.createLinearGradient(mx,my,mx+nx*(38+58*strength),my+ny*(38+58*strength));
 const scale=fade*(1+.72*pulse+.22*glint);
 // Silver-blue reflection hugging the fractured bevel, tapering to clear
 // glass. Slightly dark/cool opposite side conveys glass refraction on white.
 grad.addColorStop(0,rgba(221,246,255,.57*scale));
 grad.addColorStop(.045,rgba(177,223,250,.46*scale));
 grad.addColorStop(.22,rgba(115,188,229,.30*scale));
 grad.addColorStop(.53,rgba(64,133,190,.12*scale));
 grad.addColorStop(1,rgba(39,78,117,.035*scale));
 ctx.fillStyle=grad;ctx.fill(path);
}
function specular(t,e,u){
 const p=edgePoint(e,u),theta=e.theta;
 // A continuous light field over the screen, evaluated at the same junction
 // coordinates for adjacent branches. No individual beam heads.
 const wave=.38+.39*Math.sin((p[0]*.0035+p[1]*.0047)-t*1.6)+.19*Math.cos(p[0]*.0103-p[1]*.0061+t*1.15);
 const direction=.40+.60*Math.abs(Math.cos(theta-.6+.16*Math.sin(t*1.3)));
 return clamp(wave)*direction;
}
function pre(t){
 if(t<=.22)return;
 if(t>1.13){
  for(let i=0;i<polygons.length;i++){
   const born=paneEdges[i].reduce((max,e)=>Math.max(max,Math.min(e.aTime,e.bTime)),1.13);
   const fade=clamp((t-born)/.24),pulse=Math.exp(-1*((t-1.53)/.13)**2);
   if(fade>0)facet(i,fade,pulse,0,t);
  }
 }
 const pulse=Math.exp(-1*((t-1.41)/.19)**2)+.6*Math.exp(-1*((t-3.25)/.11)**2);
 ctx.save();ctx.lineJoin='bevel';ctx.lineCap='butt';
 // Very soft local light bleed from the *union* of the network. Keep the
 // visible seam itself a sharp hairline, with no additive glow at crossings.
 ctx.shadowColor=rgba(102,187,235,.22+.14*pulse);ctx.shadowBlur=4.5*S;
 ctx.fillStyle=rgba(149,213,241,.17+.10*pulse);ctx.fill(silhouette(t,1.8,0,true));ctx.shadowBlur=0;
 // Dark inner fracture remains legible on light maps; bright offset bevel
 // gives the crack dimensionality on darker maps, not uniform blue lasers.
 ctx.fillStyle=rgba(20,37,51,.55);ctx.fill(silhouette(t,1.00,0,true));
 ctx.fillStyle=rgba(235,250,255,.77);ctx.fill(silhouette(t,.45,.46,false));
 for(const e of NETWORK.edges){
  for(const [u,v] of visibleIntervals(e,t)){
   const a=edgePoint(e,u),b=edgePoint(e,v);if(Math.hypot(b[0]-a[0],b[1]-a[1])<.001)continue;
   const path=new Path2D();addWedge(path,e,u,v,.82,.10);
   const grad=ctx.createLinearGradient(...a,...b);
   for(let k=0;k<=20;k++){
    const x=u+(v-u)*k/20,brightness=specular(t,e,x),atFront=(u>0?clamp((x-u)*e.len/8):1)*(v<1?clamp((v-x)*e.len/8):1);
    const frontGlow=(u>0?Math.exp(-1*(x-u)*e.len/18):0)+(v<1?Math.exp(-1*(v-x)*e.len/18):0);
    grad.addColorStop(k/20,rgba(240,254,255,atFront*clamp(.12+.83*brightness+.18*pulse+.4*frontGlow)));
   }
   ctx.fillStyle=grad;ctx.fill(path);
  }
 }
 ctx.restore();
}
function shards(t){
 const dt=t-G.breakTime;
 for(let i=0;i<G.shards.length;i++){
  const p=G.shards[i],m=shardTransform(p,dt);if(m.alpha<=0)continue;
  ctx.save();ctx.globalAlpha=m.alpha;ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f);ctx.lineJoin='bevel';ctx.lineCap='butt';
  const pulse=Math.exp(-1*((dt-.11)/.18)**2)*p.shade,gleam=Math.abs(Math.sin(p.spin*dt*1.5+p.flip*dt*.65+i*.96))**5;
  facet(i,1,pulse,gleam);
  ctx.strokeStyle=rgba(18,39,55,.50);ctx.lineWidth=1.65;ctx.stroke(polyPaths[i]);
  ctx.shadowColor=rgba(144,209,242,.34+.18*pulse);ctx.shadowBlur=(2.5+3*pulse)*S;
  ctx.strokeStyle=rgba(219,245,255,.68+.20*pulse);ctx.lineWidth=.9;ctx.stroke(polyPaths[i]);ctx.shadowBlur=0;
  const j=(i+Math.floor(dt*4))%polygons[i].length,a=polygons[i][j],b=polygons[i][(j+1)%polygons[i].length];
  if(Math.hypot(b[0]-a[0],b[1]-a[1])>.001){
   const anchor=.5+.5*Math.sin(p.spin*dt*2+i*1.4),span=.10+.22*gleam;
   const g=ctx.createLinearGradient(...a,...b);
   for(let n=0;n<=24;n++){const u=n/24,k=Math.exp(-1*((u-anchor)/(span*.5+.02))**2);g.addColorStop(u,rgba(255,255,255,k));}
   ctx.shadowColor=rgba(164,224,250,.4);ctx.shadowBlur=4*S;line([a,b],g,1.6);ctx.shadowBlur=0;line([a,b],g,.75);
  }
  ctx.restore();
 }
}
function particles(t){
 for(const p of P){const dt=t-p.birth;if(dt<=0||dt>=p.life)continue;
  const k=dt/p.life,fade=Math.min(1,dt/.065)*(1-k)**.9*clamp((4.46-t)/.09);
  let x=(p.x+p.vx*dt)*W,y=(p.y+p.vy*dt)*H+(p.burst?160*dt*dt:6*Math.sin(dt*3+p.phase));
  if(x< -20||x>W+20||y< -20||y>H+20)continue;
  const angle=p.rotation+p.spin*dt,twinkle=Math.abs(Math.cos(angle*1.18+p.phase))**12;
  const size=p.pixelSize*(p.burst?1+dt*.9:1),ar=.22+.78*Math.abs(Math.cos(angle*.72+p.phase))**.55;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.globalAlpha=fade;ctx.fillStyle=rgba(95+158*twinkle,184+71*twinkle,255,.4+.59*twinkle);
  if(twinkle>.3){ctx.shadowColor=rgba(103,205,255,.7*twinkle);ctx.shadowBlur=3.2*S;}
  const points=[[-.85*size,-.66*size*ar],[1.1*size,0],[-.15*size,.72*size*ar]],path=pathOf(points,true);
  ctx.fill(path);ctx.shadowBlur=0;line(points.slice(0,2),rgba(235,252,255,.43+.57*twinkle),.55);
  ctx.restore();
  if(twinkle>.75&&size>2.6){const r=size*1.9;ctx.save();ctx.globalAlpha=twinkle*fade;const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(255,255,255,.7)');g.addColorStop(1,'rgba(130,218,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();line([[x-r,y],[x+r,y]],rgba(200,246,255,.42),.45);line([[x,y-r*.54],[x,y+r*.54]],rgba(225,251,255,.32),.45);ctx.restore();}
 }
}
function render(t){
 ctx.resetTransform();ctx.clearRect(0,0,OUTW,OUTH);ctx.setTransform(S,0,0,S,0,0);
 if(t<G.breakTime)pre(t);else shards(t);
 const flash=.35*Math.exp(-1*((t-1.52)/.055)**2)+.45*Math.exp(-1*((t-3.26)/.054)**2)+(t>=G.breakTime?.43*Math.exp(-1*((t-G.breakTime)/.075)**2):0);
 if(flash>.004){ctx.fillStyle=rgba(222,246,255,clamp(flash));ctx.fillRect(0,0,W,H);}
 particles(t);
 ctx.resetTransform();
}
for(const t of [.4,.65,.85,1.16,1.25,1.4,1.5,2.5,3.43,3.67,4.1,4.466]){render(t);fs.writeFileSync('work/contiguous-'+t+'.png',c.toBuffer('image/png'));}
console.log('HD stills rendered');
if(process.argv.includes('--stills'))return;
const ff=cp.spawn('ffmpeg',['-y','-v','error','-f','rawvideo','-pixel_format','rgba','-video_size',OUTW+'x'+OUTH,'-framerate','30','-i','-','-c:v','libvpx-vp9','-pix_fmt','yuva420p','-crf','24','-b:v','0','-deadline','good','-cpu-used','7','-row-mt','1','-threads','6','-auto-alt-ref','0','work/glass-overlay-contiguous.webm'],{stdio:['pipe','inherit','inherit']});
for(let i=0;i<135;i++){render(i/30);const data=ctx.getImageData(0,0,OUTW,OUTH).data;if(!ff.stdin.write(Buffer.from(data.buffer,data.byteOffset,data.byteLength)))await new Promise(resolve=>ff.stdin.once('drain',resolve));if(i%30===0)console.log('HD frames',i);}
ff.stdin.end();await new Promise((r,j)=>ff.on('close',code=>code===0?r():j(Error('ffmpeg '+code))));console.log('HD export complete');
})().catch(e=>{console.error(e);process.exit(1)});
