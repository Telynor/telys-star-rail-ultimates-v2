import {GlassCompositor, EFFECT_SECONDS, normalizedTime, durationMs, viewportSize} from "./compositor.mjs";
import {createStartupGuard,queueNativeStartupCancel} from "./startup.mjs";
export const MODULE_ID="telys-glass-shatter-transition";
export const TRANSITION_ID="telysGlassShatter";
export const DEFAULT_DURATION=4500;
const OVERLAY=new URL("../assets/glass-overlay-contiguous.webm",import.meta.url).href;
const SOUND=new URL("../assets/glass-shatter.wav",import.meta.url).href;
const active=new Set();
const clientStartup=createStartupGuard(TRANSITION_ID);
let warmedVideo=null,warmedAudio=null;
function makeVideo(){
  const v=document.createElement("video");v.preload="auto";v.muted=true;v.playsInline=true;v.src=OVERLAY;v.load();return v;
}
function makeAudio(){const a=new Audio(SOUND);a.preload="auto";a.load();return a;}
function safePlay(media){try{const result=media.play();if(result?.catch)result.catch(()=>{});}catch{}}
function cleanupMedia(media){if(!media)return;try{media.pause();media.currentTime=0;}catch{}}
function setMediaRate(media,duration){if(!media)return;try{media.playbackRate=Math.max(.25,Math.min(4,DEFAULT_DURATION/duration));}catch{}}
function blockCanvasGestures(view){
  if(!view?.addEventListener)return ()=>{};
  const stop=event=>{event.preventDefault();event.stopImmediatePropagation();};
  // Lock the map viewport only; chat, sidebar, sheets, and pointer release
  // remain usable. The native capture is already fixed to the screen.
  const types=["wheel","pointerdown","pointermove","contextmenu"];
  for(const type of types)view.addEventListener(type,stop,{capture:true,passive:false});
  return ()=>{for(const type of types)view.removeEventListener(type,stop,true);};
}
function capture(renderer,texture,width,height) {
  if(!texture||!renderer?.extract?.canvas)throw new Error("Render texture extraction not available");
  const frame=width&&height?new PIXI.Rectangle(0,0,width,height):undefined;
  const image=renderer.extract.canvas(texture,frame);
  if(!image?.width||!image.height)throw new Error("Empty scene capture");
  return image;
}
export function createGlassFilter(Base,startupGuard=null) {
  return class GlassShatterFilter extends Base {
    static get defaultUniforms(){return {...super.defaultUniforms,telysFrame:PIXI.Texture.EMPTY,telysUseFrame:0,telysSkipStartup:0};}
    static _createVertexShader(){return `
      attribute vec2 aVertexPosition;
      uniform mat3 projectionMatrix;
      uniform vec4 inputSize;
      uniform vec4 outputFrame;
      varying vec2 vTextureCoord;
      varying vec2 vScreenUV;
      void main(void){
        vec2 pos=aVertexPosition*max(outputFrame.zw,vec2(0.0))+outputFrame.xy;
        gl_Position=vec4((projectionMatrix*vec3(pos,1.0)).xy,0.0,1.0);
        vTextureCoord=aVertexPosition*(outputFrame.zw*inputSize.zw);
        vScreenUV=aVertexPosition;
      }`;}
    static _createFragmentShader(){return `
      varying vec2 vTextureCoord;
      varying vec2 vScreenUV;
      uniform sampler2D uSampler;
      uniform sampler2D targetTexture;
      uniform sampler2D telysFrame;
      uniform float progress;
      uniform float telysUseFrame;
      uniform float telysSkipStartup;
      void main(void){
        if(telysSkipStartup>0.5){gl_FragColor=texture2D(targetTexture,vScreenUV);return;}
        if(telysUseFrame>0.5){gl_FragColor=texture2D(telysFrame,vScreenUV);return;}
        vec4 from=texture2D(uSampler,vTextureCoord);
        vec4 to=texture2D(targetTexture,vScreenUV);
        gl_FragColor=mix(from,to,clamp(progress,0.0,1.0));
      }`;}
    set targetTexture(texture){
      if(this._telysTarget!==texture){
        this._telysStartupSkip=undefined;this._telysStartupCancelQueued=false;
        if(this.uniforms)this.uniforms.telysSkipStartup=0;
      }
      super.targetTexture=texture;this._telysTarget=texture;
    }
    get targetTexture(){return this._telysTarget??this.uniforms?.targetTexture;}
    _setup(manager,input){
      const renderer=manager.renderer??canvas.app.renderer;
      const target=this.targetTexture??this.uniforms.targetTexture;
      const frame=manager.activeState?.sourceFrame??input.filterFrame;
      // Filter input render textures may be allocated at power-of-two dimensions:
      // only extract the visible filter rectangle, not its unused backing area.
      const width=frame?.width??input.width,height=frame?.height??input.height;
      const old=capture(renderer,input,width,height);
      const next=capture(renderer,target);
      const output=document.createElement("canvas");
      const [w,h]=viewportSize(old.width,old.height);output.width=w;output.height=h;
      const compositor=new GlassCompositor(output,old,next);
      const texture=PIXI.Texture.from(output);texture.baseTexture.scaleMode=PIXI.SCALE_MODES.LINEAR;
      const destination=canvas?.scene;
      const duration=durationMs(destination?.transition?.duration,DEFAULT_DURATION);
      const video=warmedVideo??makeVideo();warmedVideo=null;
      const audio=warmedAudio??makeAudio();warmedAudio=null;
      setMediaRate(video,duration);setMediaRate(audio,duration);
      const volume=game.settings?.get(MODULE_ID,"volume")??.65;
      audio.volume=Math.max(0,Math.min(1,Number(volume)||0));
      const state={compositor,texture,video,audio,duration,started:false,start:0,timer:null,unlock:null,videoCallback:null,mediaTime:null};
      this._telys=state;
      const watchFrame=(_now,meta)=>{
        if(this._telys!==state)return;
        state.mediaTime=meta.mediaTime;
        state.videoCallback=video.requestVideoFrameCallback(watchFrame);
      };
      if(video.requestVideoFrameCallback)state.videoCallback=video.requestVideoFrameCallback(watchFrame);
      this.uniforms.telysFrame=texture;active.add(this);
    }
    _tick(manager,input,progress){
      const state=this._telys;
      if(!state.started&&progress>0){
        state.started=true;state.start=performance.now();state.unlock=blockCanvasGestures((manager.renderer??canvas?.app?.renderer)?.view);
        safePlay(state.video);if(state.audio.volume>0)safePlay(state.audio);
      }
      // Use the wall clock to retain the approved timing instead of stretching
      // the crack phases with the core's optional easing function.
      let t=state.started?normalizedTime(performance.now()-state.start,state.duration):0;
      let overlay=null;
      if(state.video.readyState>=2&&!state.video.seeking){
        const actual=Number.isFinite(state.mediaTime)?state.mediaTime:state.video.currentTime;
        if(Math.abs(actual-t)>.27&&t<EFFECT_SECONDS-.05){
          try{state.video.currentTime=t;}catch{}
        }else{overlay=state.video;t=actual;}
      }
      const frame=manager.activeState?.sourceFrame??input.filterFrame;
      const res=input.baseTexture?.resolution??1;
      const width=(frame?.width??input.width)*res,height=(frame?.height??input.height)*res;
      state.compositor.resize(width,height);
      state.compositor.draw(progress>=1?EFFECT_SECONDS:t,overlay);
      state.texture.baseTexture.update();
      this.uniforms.telysUseFrame=1;
      // Native filter removal does not guarantee a destroy() call on all
      // Foundry builds. Stop audio and release screenshots after cancellation.
      clearTimeout(state.timer);state.timer=setTimeout(()=>{this._telysExpired=true;this._dispose();},2500);
    }
    _dispose(){
      const state=this._telys;if(!state)return;
      this._telys=null;clearTimeout(state.timer);state.unlock?.();
      if(state.videoCallback!==null)state.video.cancelVideoFrameCallback?.(state.videoCallback);
      cleanupMedia(state.video);cleanupMedia(state.audio);
      try{state.texture.destroy(true);}catch{}
      this.uniforms.telysUseFrame=0;this.uniforms.telysFrame=PIXI.Texture.EMPTY;
      active.delete(this);
      // Warm the same media again; only one native core transition runs at once.
      if(!warmedVideo)warmedVideo=state.video;
      if(!warmedAudio)warmedAudio=state.audio;
    }
    apply(manager,input,output,clear){
      const progress=Number(this.uniforms.progress)||0;
      // The first load is not a departure. Core's "from black" transition
      // can instantiate a filter after canvasReady; the per-client guard
      // records whether any previously rendered scene was deactivated.
      if(this.targetTexture&&this._telysStartupSkip===undefined){
        this._telysStartupSkip=startupGuard?.claimStartupSkip()??false;
      }
      if(this._telysStartupSkip){
        this.uniforms.telysSkipStartup=1;
        this.uniforms.telysUseFrame=0;
        this._dispose();
        if(!this._telysStartupCancelQueued){
          this._telysStartupCancelQueued=queueNativeStartupCancel(globalThis.canvas?.transition,err=>console.warn(MODULE_ID,"Startup transition cleanup",err));
        }
        // Destination only; do not construct the compositor, start media,
        // or block camera gestures, even for an intermediate native frame.
        super.apply(manager,input,output,clear);
        return;
      }
      try{
        if(progress>=1){this._dispose();}
        else if(!this._telysFailed&&!this._telysExpired&&this.targetTexture){
          if(!this._telys)this._setup(manager,input);
          this._tick(manager,input,progress);
        }
      }catch(error){
        this._dispose();this._telysFailed=true;this.uniforms.telysUseFrame=0;
        console.warn(MODULE_ID,"Glass compositor failed; falling back to core-style fade.",error);
      }
      // Base updates its target sampler and other native filter state before
      // delegating to Pixi's filter manager. No map layer, socket or scene hook.
      super.apply(manager,input,output,clear);
    }
    destroy(...args){this._dispose();return super.destroy(...args);}
  };
}
export function registerTransition(config=globalThis.CONFIG,api=globalThis.foundry) {
  const registry=config?.Canvas?.sceneTransitions;
  const Base=api?.canvas?.rendering?.filters?.TextureTransitionFilter;
  if(!registry||!Base)return false;
  registry[TRANSITION_ID]={id:TRANSITION_ID,label:"Glass Shatter (HSR)",filterClass:createGlassFilter(Base,clientStartup),
    filterType:Base.TYPES?.FADE??"fade",defaultDuration:DEFAULT_DURATION};
  return true;
}
if(globalThis.Hooks){
  Hooks.on("canvasReady",c=>clientStartup.noteReady(c?.scene));
  Hooks.on("canvasTearDown",()=>clientStartup.noteTearDown());
  Hooks.once("init",()=>{
    if(!registerTransition())console.warn(MODULE_ID,"Foundry v14 native transition API not found.");
    game.settings.register(MODULE_ID,"volume",{name:"Glass shatter volume",hint:"Local volume of the glass cracking and crash.",scope:"client",config:true,type:Number,default:.65,range:{min:0,max:1,step:.05}});
  });
  Hooks.once("ready",()=>{try{warmedVideo=makeVideo();warmedAudio=makeAudio();}catch(error){console.warn(MODULE_ID,"Media preload unavailable.",error);}});
  // A disconnected page may not render a final filter frame.
  globalThis.addEventListener?.("pagehide",()=>{for(const filter of active)filter._dispose();});
}
