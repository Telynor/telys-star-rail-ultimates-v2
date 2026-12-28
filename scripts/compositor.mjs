import {GEOMETRY, PARTICLES} from "./geometry.mjs";
import {NETWORK,visibleIntervals,edgePoint} from "./fracture.mjs";
export const REFERENCE_WIDTH=960, REFERENCE_HEIGHT=540;
export const EFFECT_SECONDS=4.5, SHATTER_SECONDS=GEOMETRY.breakTime;
export const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
export function durationMs(raw, fallback=4500) {
  const n=Number(raw);
  return Number.isFinite(n)&&n>0 ? clamp(n,250,30000) : fallback;
}
export function normalizedTime(elapsedMs,duration=4500) {
  return clamp(elapsedMs/durationMs(duration))*EFFECT_SECONDS;
}
export function viewportSize(width,height,maxPixels=8294400) {
  const w=Math.max(1,Number(width)||1),h=Math.max(1,Number(height)||1);
  const scale=Math.min(1,Math.sqrt(maxPixels/(w*h)));
  return [Math.round(w*scale),Math.round(h*scale)];
}
export function shardTransform(piece,dt) {
  const [cx,cy]=[piece.center[0]*REFERENCE_WIDTH,piece.center[1]*REFERENCE_HEIGHT];
  const dx=piece.velocity[0]*REFERENCE_WIDTH*dt;
  const dy=piece.velocity[1]*REFERENCE_HEIGHT*dt+0.5*REFERENCE_HEIGHT*GEOMETRY.gravity*dt*dt;
  const roll=piece.spin*dt, c=Math.cos(roll),s=Math.sin(roll),sc=1+1.15*dt;
  const floorAbs=v=>Math.sign(v||1)*Math.max(.095,Math.abs(v));
  const fx=floorAbs(Math.cos(piece.flip*dt)),fy=floorAbs(Math.cos(piece.tilt*dt));
  const a=c*fx*sc,b=s*fx*sc,m=-s*fy*sc,d=c*fy*sc;
  return {a,b,c:m,d,e:cx+dx-a*cx-m*cy,f:cy+dy-b*cx-d*cy,alpha:1-clamp((dt-.55)/.42)};
}
const pathOf=vertices=>{
  const path=new Path2D();
  vertices.forEach(([x,y],i)=>i?path.lineTo(x*REFERENCE_WIDTH,y*REFERENCE_HEIGHT):path.moveTo(x*REFERENCE_WIDTH,y*REFERENCE_HEIGHT));
  path.closePath();return path;
};
function linePortion(points,fraction) {
  const pts=points.map(([x,y])=>[x*REFERENCE_WIDTH,y*REFERENCE_HEIGHT]);
  const len=pts.slice(1).map((b,i)=>Math.hypot(b[0]-pts[i][0],b[1]-pts[i][1]));
  let remaining=len.reduce((x,y)=>x+y,0)*clamp(fraction);
  const path=new Path2D();path.moveTo(...pts[0]);
  for(let i=0;i<len.length&&remaining>0;i++){
    const a=pts[i],b=pts[i+1],f=Math.min(1,remaining/Math.max(len[i],.001));
    path.lineTo(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f);remaining-=len[i];
  }
  return path;
}
function dust(ctx,t) {
  for(const p of PARTICLES){
    let dt=t-p.birth;if(dt<=0||dt>=p.life)continue;
    const fade=Math.min(1,dt/.065)*(1-dt/p.life)**.9*clamp((EFFECT_SECONDS-t)/.08);
    const x=(p.x+p.vx*dt)*REFERENCE_WIDTH;
    const y=(p.y+p.vy*dt)*REFERENCE_HEIGHT+(p.burst?160*dt*dt:6*Math.sin(dt*3+p.phase));
    const angle=p.rotation+p.spin*dt, twinkle=Math.abs(Math.cos(angle*1.18+p.phase))**12;
    const w=p.pixelSize*(p.burst?1+dt*.9:1),h=w*(.22+.78*Math.abs(Math.cos(angle*.72+p.phase))**.55);
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=fade*(.4+.6*twinkle);
    ctx.fillStyle=twinkle>.65?"#ffffff":"#99cffa";ctx.strokeStyle="#d8fbff";ctx.lineWidth=.7;
    if(twinkle>.3){ctx.shadowColor="#69caff";ctx.shadowBlur=5*twinkle;}
    ctx.beginPath();ctx.moveTo(-.85*w,-.66*h);ctx.lineTo(1.1*w,0);ctx.lineTo(-.15*w,.72*h);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  }
}
function fallbackEdge(ctx,t) {
  // Same unique shared boundary network as the media overlay. Fallback
  // remains a continuous hairline fracture if VP9 playback is unavailable.
  for(const primary of [true,false]) {
    const path=new Path2D();
    for(const edge of NETWORK.edges)if(edge.primary===primary)
      for(const [a,b] of visibleIntervals(edge,t)){path.moveTo(...edgePoint(edge,a));path.lineTo(...edgePoint(edge,b));}
    ctx.save();ctx.lineCap="butt";ctx.lineJoin="bevel";ctx.strokeStyle="#284154";ctx.globalAlpha=.56;ctx.lineWidth=primary?1.7:.8;ctx.stroke(path);
    ctx.strokeStyle="#d7eef4";ctx.globalAlpha=.50;ctx.lineWidth=primary?.60:.40;ctx.stroke(path);ctx.restore();
  }
}
export class GlassCompositor {
  constructor(output,oldFrame,newFrame) {
    if(!output||!oldFrame||!newFrame) throw new Error("Missing scene capture.");
    this.output=output;this.old=oldFrame;this.next=newFrame;
    this.ctx=output.getContext("2d",{alpha:false});if(!this.ctx)throw new Error("Canvas2D unavailable.");
    this.paths=GEOMETRY.shards.map(p=>pathOf(p.vertices));
  }
  resize(width,height) {
    const [w,h]=viewportSize(width,height);
    if(this.output.width!==w)this.output.width=w;
    if(this.output.height!==h)this.output.height=h;
  }
  draw(t,overlay=null) {
    const ctx=this.ctx,t0=clamp(t,0,EFFECT_SECONDS),W=REFERENCE_WIDTH,H=REFERENCE_HEIGHT;
    ctx.setTransform(this.output.width/W,0,0,this.output.height/H,0,0);
    ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
    // Preserve the client framebuffer at native size and use high-quality
    // resampling for rotated/folding glass fragments and the 1440p overlay.
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
    ctx.fillStyle="#000";ctx.fillRect(0,0,W,H);
    if(t0<SHATTER_SECONDS) {
      ctx.drawImage(this.old,0,0,W,H);
      if(!overlay){fallbackEdge(ctx,t0);dust(ctx,t0);}
    } else {
      ctx.drawImage(this.next,0,0,W,H);
      const dt=t0-SHATTER_SECONDS;
      if(t0<EFFECT_SECONDS)for(let i=0;i<GEOMETRY.shards.length;i++) {
        const p=GEOMETRY.shards[i],m=shardTransform(p,dt);
        if(m.alpha<=0)continue;
        ctx.save();ctx.globalAlpha=m.alpha;ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f);
        ctx.clip(this.paths[i]);ctx.drawImage(this.old,0,0,W,H);
        if(!overlay) {
          ctx.globalAlpha*=.25;ctx.fillStyle="#59baff";ctx.fillRect(0,0,W,H);
          ctx.globalAlpha=m.alpha;ctx.strokeStyle="#b9ecff";ctx.shadowColor="#6ccaff";ctx.shadowBlur=8;ctx.lineWidth=2.5;ctx.stroke(this.paths[i]);
        }
        ctx.restore();
      }
      if(!overlay)dust(ctx,t0);
    }
    // The approved alpha animation is rendered in the same canonical 16:9
    // coordinates as the 35 pieces. Scale both to the actual client viewport.
    if(overlay&&t0<EFFECT_SECONDS)ctx.drawImage(overlay,0,0,W,H);
    ctx.setTransform(1,0,0,1,0,0);
  }
}
