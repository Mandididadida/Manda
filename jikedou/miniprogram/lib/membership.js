/* Compatibility policy: all creation features are open to everyone. */
(function(root){
 const PREVIEW=true;
 function policy(){return {beads:20000,colors:221,borders:true,focus:true}}
 function clamp(unused,options){return {mode:options.mode,expanded:!!options.expanded,maxColors:Math.max(4,Math.min(221,Number(options.maxColors)||4))}}
 const api={PREVIEW,policy,clamp};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BeadMembership=api;
})(typeof globalThis!=='undefined'?globalThis:this);
