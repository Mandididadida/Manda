importScripts('ort.wasm.min.js');
ort.env.wasm.numThreads=1;
ort.env.wasm.wasmPaths=new URL('./',self.location.href).href;
let session;
onmessage=async({data})=>{
 try{
  session ||=await ort.InferenceSession.create(new URL('u2netp.onnx',location.href).href,{executionProviders:['wasm']});
  const n=320*320,x=new Float32Array(3*n);
  for(let c=0;c<3;c++)for(let i=0;i<n;i++)x[c*n+i]=(data[i*4+c]/255-[.485,.456,.406][c])/[.229,.224,.225][c];
  const result=await session.run({[session.inputNames[0]]:new ort.Tensor('float32',x,[1,3,320,320])});
  const mask=result[session.outputNames[0]].data.slice();
  postMessage(mask,[mask.buffer]);
 }catch(e){postMessage(String(e))}
};
