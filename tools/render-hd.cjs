const fs=require('fs');fs.mkdirSync('work',{recursive:true});const cp=require('child_process');const {createCanvas,Path2D,loadImage}=require('@napi-rs/canvas');
(async()=>{
const {GEOMETRY:G,PARTICLES:P}=await import('../scripts/geometry.mjs');
const {shardTransform}=await import('../scripts/compositor.mjs');
const W=960,H=540,OUTW=2560,OUTH=1440,S=OUTW/W;
const c=createCanvas(OUTW,OUTH),ctx=c.getContext('2d');
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const rgba=(r,g,b,a)=>'rgba('+[Math.round(r),Math.round(g),Math.round(b),clamp(a)].join(',')+')';
const paths=G.paths.map(p=>p.map(([x,y])=>[x*W,y*H]));
const polygons=G.shards.map(p=>p.vertices.map(([x,y])=>[x*W,y*H]));
function pathOf(points,closed=false){const p=new Path2D();points.forEach((v,i)=>i?p.lineTo(...v):p.moveTo(...v));if(closed)p.closePath();return p;}
const polyPaths=polygons.map(p=>pathOf(p,true));
function line(q,stroke,width){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(pathOf(q));}
function subPath(p,f){const len=p.slice(1).map((b,i)=>Math.hypot(b[0]-p[i][0],b[1]-p[i][1]));let rem=len.reduce((a,b)=>a+b,0)*clamp(f),out=[p[0]];for(let i=0;i<len.length&&rem>0;i++){const a=p[i],b=p[i+1],k=clamp(rem/len[i]);out.push([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]);rem-=len[i];}return out;}
function edgeGrad(a,b,i,j,t,power=1,color='white'){
 const vx=b[0]-a[0],vy=b[1]-a[1];if(Math.hypot(vx,vy)<.001)return rgba(255,255,255,0);
 const theta=Math.atan2(vy,vx),reflect=.28+.72*Math.abs(Math.cos(theta-.78));
 const front=((.9+(t-(i<3?.22:1.13))*1.05+i*.037+j*.13)%1.55+1.55)%1.55;
 const second=(.21+t*.61+i*.123+j*.21)%1.4;
 const g=ctx.createLinearGradient(...a,...b);
 for(let n=0;n<=32;n++){
  const u=n/32,spec=clamp((Math.exp(-1*((u-front)/.105)**2)+.7*Math.exp(-1*((u-second)/.22)**2))*reflect);
  g.addColorStop(u,color==='blue'?rgba(68,185,255,spec*power):rgba(246,255,255,spec*power));
 }
 return g;
}
function facet(i,fade=1,pulse=0,glint=0){
 const p=polygons[i],path=polyPaths[i],strength=G.shards[i].shade;
 const a=p[i%p.length],b=p[(i+1)%p.length],center=G.shards[i].center.map((v,k)=>v*(k?H:W));
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.max(.001,Math.hypot(dx,dy));let nx=-dy/len,ny=dx/len;
 const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;if((center[0]-mx)*nx+(center[1]-my)*ny<0){nx=-nx;ny=-ny;}
 const grad=ctx.createLinearGradient(mx,my,mx+nx*(65+65*strength),my+ny*(65+65*strength));
 const scale=fade*(1+.65*pulse+.20*glint);
 grad.addColorStop(0,rgba(198,241,255,.64*scale));
 grad.addColorStop(.06,rgba(150,223,255,.55*scale));
 grad.addColorStop(.23,rgba(85,180,255,.37*scale));
 grad.addColorStop(.65,rgba(43,130,246,.22*scale));
 grad.addColorStop(1,rgba(i%5===1?30:62,i%5===1?104:155,255,(.14+.11*strength)*scale));
 ctx.fillStyle=grad;ctx.fill(path);
 // A very narrow directional bevel with soft lip; no hard raster step edges.
 ctx.save();ctx.clip(path);ctx.strokeStyle=rgba(117,211,255,.25*fade);ctx.lineWidth=2.4;ctx.stroke(path);ctx.restore();
}
function pre(t){
 if(t>1.4){const fade=clamp((t-1.4)/.28),pulse=Math.exp(-1*((t-1.53)/.13)**2);for(let i=0;i<polygons.length;i++)facet(i,fade,pulse);}
 for(let i=0;i<paths.length;i++){
  const start=i<3?.22:1.13+((i*17)%10)*.016,dur=i<3?.55:.22;
  if(t<=start)continue;const q=subPath(paths[i],(t-start)/dur);if(q.length<2)continue;
  const amp=clamp((i<3&&t<1.1?.72:.43)+.4*Math.exp(-1*((t-1.42)/.23)**2)+.3*Math.exp(-1*((t-3.26)/.1)**2));
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
  // High-resolution Gaussian light scatter with antialiased vector strokes.
  ctx.shadowColor=rgba(35,141,255,.70*amp);ctx.shadowBlur=12*S;line(q,rgba(67,167,255,.48*amp),5.3);
  ctx.shadowBlur=4*S;line(q,rgba(112,209,255,.74*amp),3.1);
  ctx.shadowBlur=0;line(q,rgba(237,253,255,.9*amp),.95);
  for(let j=0;j<q.length-1;j++){
   const a=q[j],b=q[j+1];if(Math.hypot(b[0]-a[0],b[1]-a[1])<.001)continue;
   ctx.shadowColor=rgba(60,184,255,.6);ctx.shadowBlur=7*S;
   line([a,b],edgeGrad(a,b,i,j,t,.76,'blue'),5.1);
   ctx.shadowBlur=1.6*S;line([a,b],edgeGrad(a,b,i,j,t,1,'white'),2.2);
   ctx.shadowBlur=0;line([a,b],edgeGrad(a,b,i,j,t,.94,'white'),.87);
  }
  const age=t-(i<3?.22:1.13),life=i<3?.7:.38;
  if(age<life){const last=q[q.length-1],f=1-age/life,r=2+6*f,g=ctx.createRadialGradient(...last,0,...last,r);
    g.addColorStop(0,rgba(255,255,255,.95*f));g.addColorStop(.25,rgba(183,241,255,.8*f));g.addColorStop(1,rgba(80,188,255,0));ctx.fillStyle=g;ctx.beginPath();ctx.arc(...last,r,0,Math.PI*2);ctx.fill();}
  ctx.restore();
 }
}
function shards(t){
 const dt=t-G.breakTime;
 for(let i=0;i<G.shards.length;i++){
  const p=G.shards[i],m=shardTransform(p,dt);if(m.alpha<=0)continue;
  ctx.save();ctx.globalAlpha=m.alpha;ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f);ctx.lineJoin='round';ctx.lineCap='round';
  const pulse=Math.exp(-1*((dt-.11)/.18)**2)*p.shade,gleam=Math.abs(Math.sin(p.spin*dt*1.5+p.flip*dt*.65+i*.96))**5;
  facet(i,1,pulse,gleam);
  ctx.shadowColor=rgba(65,188,255,.55+.2*pulse);ctx.shadowBlur=(5+6*pulse)*S;
  ctx.strokeStyle=rgba(100,208,255,.45+.33*pulse);ctx.lineWidth=3.0;ctx.stroke(polyPaths[i]);
  ctx.shadowBlur=1.8*S;ctx.strokeStyle=rgba(214,250,255,.82);ctx.lineWidth=1.3;ctx.stroke(polyPaths[i]);ctx.shadowBlur=0;
  const j=(i+Math.floor(dt*4))%polygons[i].length,a=polygons[i][j],b=polygons[i][(j+1)%polygons[i].length];
  if(Math.hypot(b[0]-a[0],b[1]-a[1])>.001){
   const anchor=.5+.5*Math.sin(p.spin*dt*2+i*1.4),span=.10+.22*gleam;
   const g=ctx.createLinearGradient(...a,...b);
   for(let n=0;n<=24;n++){const u=n/24,k=Math.exp(-1*((u-anchor)/(span*.5+.02))**2);g.addColorStop(u,rgba(255,255,255,k));}
   ctx.shadowColor=rgba(130,223,255,.65);ctx.shadowBlur=8*S;line([a,b],g,2.8);ctx.shadowBlur=0;line([a,b],g,1.5);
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
for(const t of [.5,1.5,2.5,3.43,3.67,4.1,4.466]){render(t);fs.writeFileSync('work/hd-'+t+'.png',c.toBuffer('image/png'));}
console.log('HD stills rendered');
if(process.argv.includes('--stills'))return;
const ff=cp.spawn('ffmpeg',['-y','-v','error','-f','rawvideo','-pixel_format','rgba','-video_size',OUTW+'x'+OUTH,'-framerate','30','-i','-','-c:v','libvpx-vp9','-pix_fmt','yuva420p','-crf','19','-b:v','0','-deadline','good','-cpu-used','6','-row-mt','1','-threads','6','-auto-alt-ref','0','work/glass-overlay-hd.webm'],{stdio:['pipe','inherit','inherit']});
for(let i=0;i<135;i++){render(i/30);const data=ctx.getImageData(0,0,OUTW,OUTH).data;if(!ff.stdin.write(Buffer.from(data.buffer,data.byteOffset,data.byteLength)))await new Promise(resolve=>ff.stdin.once('drain',resolve));if(i%30===0)console.log('HD frames',i);}
ff.stdin.end();await new Promise((r,j)=>ff.on('close',code=>code===0?r():j(Error('ffmpeg '+code))));console.log('HD export complete');
})().catch(e=>{console.error(e);process.exit(1)});
