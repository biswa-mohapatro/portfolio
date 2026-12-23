const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// Exercise the worker's loader with tiny assets and no runtime or network.
const source = fs.readFileSync(require.resolve('../assistant/engine.js'),'utf8')
  .replace(/^import .*$/gm,'').replaceAll('import.meta.url',"'https://example.org/assistant/engine.js'");
function fixture(navigator = {}) {
  const cache = new Map(), calls = [], messages = [];
  let running = 0, peak = 0;
  const context = vm.createContext({
    URL, Response, navigator,
    self:{postMessage:m=>messages.push(m)},
    caches:{open:async()=>({match:k=>cache.get(k)?.clone(),put:(k,r)=>cache.set(k,r)})},
    async fetch(url) {
      calls.push(url);
      peak = Math.max(peak,++running);
      await new Promise(resolve=>setImmediate(resolve));
      running--;
      return new Response(Uint8Array.of(url.endsWith('smol-aa')?1:2));
    }
  });
  vm.runInContext(source + '\nfor(const key of Object.keys(sizes)) sizes[key]=1;',context);
  return {context,calls,cache,messages,load:()=>context.loadFiles(),peak:()=>peak};
}

test('two downloads at most, ordered model parts and zero repeat downloads',async()=>{
  const f=fixture();
  const first=await f.load();
  assert.deepEqual([...first.chat],[1,2]);
  assert.equal(f.peak(),2);
  assert.equal(f.calls.length,7);
  assert.equal(f.messages.at(-1).progress,100);
  f.messages.length=0;
  assert.equal((await f.load()).cached,true);
  assert.equal(f.calls.length,7);
  assert.deepEqual(f.messages.map(m=>m.phase),['cache']);
});

test('repair a partial cache without refetching valid files',async()=>{
  const f=fixture();
  await f.load();
  const broken=f.calls[0], missing=f.calls[2];
  f.cache.set(broken,new Response(new Uint8Array(0)));
  f.cache.delete(missing);
  f.calls.length=0;
  assert.deepEqual([...(await f.load()).chat],[1,2]);
  assert.deepEqual(f.calls,[broken,missing]);
});

test('data saver, low core count and low memory limit concurrent transfers',async()=>{
  for(const device of [{connection:{saveData:true}},{hardwareConcurrency:2},{deviceMemory:4}]){
    const f=fixture(device);
    await f.load();
    assert.equal(f.peak(),1);
  }
});

test('denied storage and non-streaming responses still work in memory',async()=>{
  const f=fixture();
  f.context.caches.open=async()=>{ throw Error('denied'); };
  f.context.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)});
  const files=await f.load();
  assert.equal(files.cached,false);
  assert.equal(files.chat.length,2);
});

test('incomplete downloads never reach inference',async()=>{
  const f=fixture();
  f.context.fetch=async()=>new Response(new Uint8Array(0));
  await assert.rejects(f.load(),/Incomplete asset/);
});

test('a saved GPU preference retries WebAssembly after failed GPU initialization',async()=>{
  const f=fixture();
  const selected=[];
  Object.assign(f.context,{
    navigator:{gpu:{}},
    loadFiles:async()=>({cached:true}),
    configure:()=>{},
    startEncoder:async(model,provider)=>{
      selected.push(provider);
      if(provider==='webgpu') throw Error('adapter unavailable');
    },
    initDecoder:async()=>{},
    indexPassages:async()=>[]
  });
  await f.context.setup([],true);
  assert.deepEqual(selected,['webgpu','wasm']);
  assert.equal(f.messages.at(-1).cached,true);
});

test('default startup never requires a GPU even when available',async()=>{
  const f=fixture();
  const selected=[];
  Object.assign(f.context,{
    navigator:{gpu:{}},
    loadFiles:async()=>({cached:false}),
    configure:()=>{},
    startEncoder:async(model,provider)=>selected.push(provider),
    initDecoder:async()=>{},
    indexPassages:async()=>[]
  });
  await f.context.setup([],false);
  assert.deepEqual(selected,['wasm']);
});
