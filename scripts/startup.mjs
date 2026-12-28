/**
 * Per-client lifecycle; never persists flags or changes the scene document.
 * Core may prepare the first transition filter after canvasReady fires, so
 * simply checking canvas.ready at filter.apply would miss the startup case.
 */
export function createStartupGuard(transitionId) {
  let firstReady=false,readyScene=null,completed=false;
  return {
    noteReady(scene){
      const id=scene?.id??scene?._id??null;
      if(!id)return;
      if(!firstReady){
        firstReady=true;
        // If the initial scene uses another transition, normal future
        // Glass Shatter previews should still work.
        if(scene?.transition?.type!==transitionId)completed=true;
      }
      readyScene=id;
    },
    noteTearDown(){
      // A canvas actually reached ready before this teardown. Subsequent
      // scene transitions have a legitimate outgoing render.
      if(readyScene!==null)completed=true;
      readyScene=null;
    },
    claimStartupSkip(){
      if(completed)return false;
      completed=true;
      return true;
    }
  };
}
/** Cancel just the native startup animation when its captured destination
 * is already being drawn. Take a promise identity lease so that a later
 * legitimate activation can never be cancelled by this queued cleanup. */
export function queueNativeStartupCancel(container,onError=()=>{}){
  if(!container?.isRunning||typeof container.cancel!=="function")return false;
  const promise=container.promise;
  queueMicrotask(()=>{
    if(!container.isRunning||container.promise!==promise)return;
    try{Promise.resolve(container.cancel()).catch(onError);}catch(error){onError(error);}
  });
  return true;
}
