// Questions and role excerpts stay in memory. Only public assets and the public index are cached.
import * as ort from './model/ort.mjs';

import {initDecoder, generate} from './generate.js?v=18';

const files = {
  first: 'smol-aa', second: 'smol-ab', config: 'chat-tokenizer_config.json', tokens: 'chat-tokenizer.json', wasm: 'runtime.wasm', model: 'model.onnx', vocabulary: 'vocab.txt' };
const cacheName = 'bm-portfolio-chat-12fd25f7-751bff37-ort1311';
const url = name => new URL('./model/' + files[name], import.meta.url).href;
const sizes = { first: 70000000, second: 67147981, config: 3764, tokens: 2104556, model: 22972370, vocabulary: 231508, wasm: 28747738 };
let session, vocab, vectors, backend;

async function loadFiles() {
  let cache;
  try { cache = await caches.open(cacheName); } catch { /* Private browsing. */ }
  const buffers = {chat: new Uint8Array(sizes.first + sizes.second)};
  const keys = Object.keys(files);
  let cached = true;
  async function read(key, response, progress) {
    const bytes = key === 'first' ? buffers.chat.subarray(0,sizes.first) :
      key === 'second' ? buffers.chat.subarray(sizes.first) : new Uint8Array(sizes[key]);
    let offset = 0;
    function append(value) {
      bytes.set(value,offset);
      offset += value.length;
      progress(value.length);
    }
    if (response.body?.getReader) {
      const reader = response.body.getReader();
      while (true) {
        const {done,value} = await reader.read();
        if (done) break;
        append(value);
      }
    } else append(new Uint8Array(await response.arrayBuffer()));
    if (offset !== bytes.length) throw Error('Incomplete asset');
    buffers[key] = bytes;
  }

  // Read cached assets serially to bound memory. Only misses use the network.
  const missing = [];
  self.postMessage({phase:'cache'});
  for (const key of keys) {
    try {
      const saved = await cache?.match(url(key));
      if (saved?.ok) {
        await read(key,saved,()=>{});
        continue;
      }
    } catch { /* A stale or truncated cache entry is a miss. */ }
    missing.push(key);
  }
  if (missing.length) {
    const total = missing.reduce((n,k)=>n+sizes[k],0);
    let received = 0, percent = -1;
    function progress(n) {
      received += n;
      const next = Math.floor(received / total * 100);
      if (next !== percent) self.postMessage({phase:'download',progress:next,mb:Math.max(1,Math.round(total/1e6))});
      percent = next;
    }
    progress(0);
    const constrained = navigator.connection?.saveData || navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 2;
    async function download() {
      while (missing.length) {
        const key = missing.shift();
        const response = await fetch(url(key), {mode:'same-origin'});
        if (!response.ok) throw Error('Asset unavailable');
        await read(key,response,progress);
        if (cache) {
          try { await cache.put(url(key),new Response(buffers[key])); }
          catch { cached = false; }
        }
      }
    }
    await Promise.all(Array.from({length:constrained ? 1 : 2},download));
  }
  buffers.cached = !!cache && cached;
  return buffers;
}

// English, uncased BERT WordPiece. Keep the beginning and end special tokens.
function tokenize(text) {
  const ids = [101];
  const clean = text.toLowerCase().normalize('NFD').replace(/\p{Mn}/gu, '');
  for (const word of clean.match(/[a-z0-9]+|[^a-z0-9\s]/gu) || []) {
    let pos = 0;
    const pieces = [];
    while (pos < word.length && word.length <= 100) {
      let end = word.length, id;
      while (end > pos) {
        id = vocab.get((pos ? '##' : '') + word.slice(pos, end));
        if (id !== undefined) break;
        end--;
      }
      if (end === pos) break;
      pieces.push(id);
      pos = end;
    }
    if (pos === word.length) ids.push(...pieces);
    else ids.push(100);
    if (ids.length >= 127) break;
  }
  return [...ids.slice(0, 127), 102];
}

// Group similar lengths to keep padding small. Attention and mean pooling
// both exclude padding. Restore original order for the search index.
async function embedBatch(rows) {
  const width = Math.max(...rows.map(ids => ids.length));
  const shape = [rows.length, width];
  const tensor = data => new ort.Tensor('int64', data, shape);
  const ids = new BigInt64Array(width * rows.length);
  const mask = new BigInt64Array(ids.length);
  rows.forEach((row,i) => {
    ids.set(row.map(BigInt), i*width);
    mask.fill(1n,i*width,i*width + row.length);
  });
  const feeds = {input_ids:tensor(ids),attention_mask:tensor(mask),token_type_ids:tensor(new BigInt64Array(ids.length))};
  let output;
  try {
    output = await session.run(feeds);
    const {data,dims} = output.last_hidden_state;
    if (dims[0] !== rows.length || dims[1] !== width) throw Error('Unexpected embedding shape');
    return rows.map((row,i) => {
      const pooled = new Float32Array(dims[2]);
      const offset = i * width * pooled.length;
      for (let j = 0; j < row.length * pooled.length; j++) pooled[j % pooled.length] += data[offset+j];
      const norm = Math.hypot(...pooled) || 1;
      return pooled.map(value => value / norm);
    });
  } finally {
    for (const t of [...Object.values(feeds), ...Object.values(output || {})]) t.dispose();
  }
}

let batchSize = 6;
async function encodeAll(texts, active = () => true) {
  const sorted = texts.map((text,i) => ({i,ids:tokenize(text)})).sort((a,b) => a.ids.length-b.ids.length);
  const rows = new Array(texts.length);
  for (let start = 0; start < sorted.length;) {
    if (!active()) return;
    const group = sorted.slice(start, start + batchSize);
    try {
      const values = await embedBatch(group.map(item => item.ids));
      group.forEach(({i},j) => rows[i] = values[j]);
      start += group.length;
    } catch (error) {
      // Some devices can only allocate a single sequence at a time.
      if (group.length === 1) throw error;
      batchSize = 1;
    }
  }
  return rows;
}

// Cache only the public corpus. Require exact content, order, encoder
// revision and provider before reusing it. Queries never enter this cache.
async function indexPassages(passages) {
  let cache;
  const key = new URL('./public-index',import.meta.url).href;
  const source = JSON.stringify([cacheName,backend,passages]);
  try {
    cache = await caches.open('bm-portfolio-passages-1');
    const response = await cache.match(key);
    if (response) {
      const record = await response.json();
      if (record.source === source && record.rows.length === passages.length &&
          record.rows.every(row => row.length === 384 && row.every(Number.isFinite))) {
        return record.rows.map(row => new Float32Array(row));
      }
    }
  } catch { /* An unavailable cache must never block local inference. */ }
  const rows = await encodeAll(passages);
  if (cache) {
    const data = JSON.stringify({source, rows:rows.map(row => [...row])});
    await cache.put(key,new Response(data)).catch(() => {});
  }
  return rows;
}

function configure(wasm,vocabulary) {
  vocab = new Map(new TextDecoder().decode(vocabulary).split(/\r?\n/).map((word,i)=>[word,i]));
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmBinary = wasm;
  ort.env.logLevel = 'error';
}

async function startEncoder(model,provider) {
  session = await ort.InferenceSession.create(model,{executionProviders:[provider],logSeverityLevel:3});
  await embedBatch([tokenize('portfolio')]);
  backend = provider === 'webgpu' ? 'WebGPU' : 'WebAssembly';
}

// A separate disposable worker benchmarks only public, already cached data.
// Include startup and representative single-question and role workloads.
async function benchmark(provider) {
  const cache = await caches.open(cacheName);
  const get = async key => new Uint8Array(await (await cache.match(url(key))).arrayBuffer());
  const model = await get('model');
  configure(await get('wasm'),await get('vocabulary'));
  const start = performance.now();
  await startEncoder(model,provider);
  const samples = ['What did he deliver at Takeda?', 'How did he evaluate retrieval quality?',
    'Build and deploy AI applications with customers on Databricks and AWS.'];
  await encodeAll([samples[0]]);
  await encodeAll(samples);
  self.postMessage({ms:performance.now()-start});
}

async function setup(passages, preferGPU) {
  const {model,wasm,vocabulary,chat,config,tokens,cached} = await loadFiles();
  self.postMessage({phase:'init'});
  configure(wasm,vocabulary);
  if (preferGPU && navigator.gpu) {
    try { await startEncoder(model,'webgpu'); }
    catch {
      if (session) await session.release().catch(()=>{});
      session = null;
    }
  }
  if (!session) await startEncoder(model,'wasm');
  await initDecoder(chat,config,tokens);
  self.postMessage({phase:'index'});
  vectors = await indexPassages(passages);
  self.postMessage({backend,cached,gpu:!!navigator.gpu});
}

const jobs = new Set();
let queue = Promise.resolve();
self.onmessage = ({data}) => {
  if (data.clear) { jobs.clear(); return; }
  if (data.cancel) { jobs.delete(data.cancel); return; }
  if (data.id) jobs.add(data.id);
  const active = () => jobs.has(data.id);
  queue = queue.then(async () => {
    if (data.benchmark) return benchmark(data.benchmark);
    if (data.passages) return setup(data.passages,data.preferGPU);
    if (!active()) return;
    if (data.draft) {
      const answer = await generate(data.draft, () => !active(), partial => {
        if (active()) self.postMessage({id: data.id, partial});
      });
      if (active()) self.postMessage({id: data.id, answer});
      return;
    }
    const queries = await encodeAll(data.queries, active);
    if (!active()) return;
    const scores = queries.map(vector => vectors.map(row =>
      row.reduce((sum, v, i) => sum + vector[i] * v, 0)));
    self.postMessage({id: data.id, scores});
  }).catch(error => {
    console.error('Local inference unavailable', error.name, error.message);
    self.postMessage({failed: true});
  }).finally(() => jobs.delete(data.id));
};
