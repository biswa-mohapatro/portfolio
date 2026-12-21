// Questions and role excerpts stay in memory. Only model assets go into Cache Storage.
import * as ort from './model/ort.mjs';

import {initDecoder, generate} from './generate.js';

const files = {
  first: 'smol-aa', second: 'smol-ab', config: 'chat-tokenizer_config.json', tokens: 'chat-tokenizer.json', wasm: 'runtime.wasm', model: 'model.onnx', vocabulary: 'vocab.txt' };
const cacheName = 'bm-portfolio-chat-12fd25f7-751bff37-ort1311';
const url = name => new URL('./model/' + files[name], import.meta.url).href;
const sizes = { first: 70000000, second: 67147981, config: 3764, tokens: 2104556, model: 22972370, vocabulary: 231508, wasm: 28747738 };
let session, vocab, vectors, backend;

async function loadFiles() {
  let cache;
  try { cache = await caches.open(cacheName); } catch { /* Run in memory only. */ }
  const total = Object.values(sizes).reduce((sum, n) => sum + n, 0);
  let received = 0, progress = 0;
  const buffers = {chat: new Uint8Array(sizes.first + sizes.second)};
  for (const key of Object.keys(files)) {
    const stored = await cache?.match(url(key));
    const response = stored || await fetch(url(key), {mode: 'same-origin'});
    if (!response.ok) throw Error('Asset unavailable');
    const bytes = key === 'first' ? buffers.chat.subarray(0, sizes.first) :
      key === 'second' ? buffers.chat.subarray(sizes.first) : new Uint8Array(sizes[key]);
    let offset = 0;
    const reader = response.body.getReader();
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      bytes.set(value, offset);
      offset += value.length;
      received += value.length;
      const next = Math.floor(received / total * 100);
      if (next > progress) self.postMessage({progress: next});
      progress = next;
    }
    if (offset !== bytes.length) throw Error('Incomplete asset');
    buffers[key] = bytes;
    if (!stored && cache) await cache.put(url(key), new Response(bytes)).catch(() => {});
  }
  buffers.cached = !!cache && await cache.keys().then(keys => keys.length === Object.keys(files).length).catch(() => false);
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

async function embed(text) {
  const ids = tokenize(text);
  const tensor = values => new ort.Tensor('int64', BigInt64Array.from(values, BigInt), [1, ids.length]);
  const feeds = {input_ids: tensor(ids), attention_mask: tensor(ids.map(() => 1)), token_type_ids: tensor(ids.map(() => 0))};
  const output = await session.run(feeds);
  const hidden = output.last_hidden_state;
  const pooled = new Float32Array(hidden.dims[2]);
  const data = hidden.data;
  for (let i = 0; i < data.length; i++) pooled[i % pooled.length] += data[i];
  const norm = Math.hypot(...pooled) || 1;
  for (const t of [...Object.values(feeds), ...Object.values(output)]) t.dispose();
  return pooled.map(value => value / norm);
}

async function setup(passages) {
  const {model, wasm, vocabulary, chat, config, tokens, cached} = await loadFiles();
  vocab = new Map(new TextDecoder().decode(vocabulary).split(/\r?\n/).map((word, i) => [word, i]));
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmBinary = wasm;
  ort.env.logLevel = 'error';
  const providers = navigator.gpu ? ['webgpu', 'wasm'] : ['wasm'];
  for (const provider of providers) {
    try {
      session = await ort.InferenceSession.create(model, {executionProviders: [provider], logSeverityLevel: 3});
      await embed('portfolio');
      backend = provider === 'webgpu' ? 'WebGPU' : 'WebAssembly';
      break;
    } catch (error) {
      if (provider === 'wasm') throw error;
      if (session) await session.release();
    }
  }
  await initDecoder(chat, config, tokens);
  vectors = [];
  for (const text of passages) vectors.push(await embed(text));
  self.postMessage({backend, cached});
}

let epoch = 0;
let queue = Promise.resolve();
self.onmessage = ({data}) => {
  if (data.clear) { epoch++; return; }
  const turn = epoch;
  queue = queue.then(async () => {
    if (data.passages) return setup(data.passages);
    if (turn !== epoch) return;
    if (data.draft) {
      const answer = await generate(data.draft, () => turn !== epoch, partial => {
        self.postMessage({id: data.id, partial});
      });
      if (turn === epoch) self.postMessage({id: data.id, answer});
      return;
    }
    const scores = [];
    for (const query of data.queries) {
      if (turn !== epoch) return;
      const vector = await embed(query);
      scores.push(vectors.map(row => row.reduce((sum, v, i) => sum + vector[i] * v, 0)));
    }
    self.postMessage({id: data.id, scores});
  }).catch(error => {
    console.error('Local inference unavailable', error.name, error.message);
    self.postMessage({failed: true});
  });
};
