// The worker ends after each ranking pass. No dashboard text goes into network requests.
self.onmessage=async({data:{references,candidates}})=>{
  try{
    const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2');
    env.allowLocalModels=false;
    env.backends.onnx.wasm.numThreads=1;
    const encoder=await pipeline('feature-extraction','Xenova/all-MiniLM-L6-v2',{dtype:'q8',device:'wasm'});
    async function embed(text){
      return (await encoder(text.slice(0,1300),{pooling:'mean',normalize:true})).data;
    }
    const vectors=[];
    for(const ref of references)vectors.push(await embed(ref.text));
    const results=[];
    for(const [id,text] of candidates){
      const vector=await embed(text);
      const scores=vectors.map(v=>v.reduce((sum,n,i)=>sum+n*vector[i],0));
      const value=Math.max(...scores);
      results.push([id,{value,label:references[scores.indexOf(value)].label}]);
    }
    self.postMessage(results);
  }catch{self.postMessage({error:true});}
};