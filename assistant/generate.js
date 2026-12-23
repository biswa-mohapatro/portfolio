// Autoregressive, phrase-constrained generation. Only the editorial grammar
// can add edges. Questions and model logits can influence paths, never edges.
import * as ort from './model/ort.mjs';
import {Tokenizer} from './model/tokenizers.mjs';

let tokenizer, decoder;
export async function initDecoder(bytes, config, vocabulary) {
  const parse = data => JSON.parse(new TextDecoder().decode(data));
  tokenizer = new Tokenizer(parse(vocabulary), parse(config));
  decoder = await ort.InferenceSession.create(bytes, {
    executionProviders: ['wasm'], logSeverityLevel: 3, enableCpuMemArena: false
  });
}
const encode = text => tokenizer.encode(text, {add_special_tokens: false}).ids;
const tensor = ids => new ort.Tensor('int64', BigInt64Array.from(ids, BigInt), [1, ids.length]);

// A sentence can have several constructions. Within each construction the
// model can vary subjects, verbs, complements and transitions independently.
// Merge common token prefixes, including prefixes shared across slot boundaries.
function paths(sentence) {
  const root = new Map();
  for (const {key, slots} of sentence) {
    let prefixes = [''];
    for (const slot of slots) {
      prefixes = prefixes.flatMap(p => slot.split('|').map(s => p + s));
    }
    for (const phrase of prefixes) {
      let cursor = root;
      for (const token of encode(phrase)) {
        if (!cursor.has(token)) cursor.set(token, new Map());
        cursor = cursor.get(token);
      }
      cursor.complete = key;
    }
  }
  return root;
}

export async function generate({question, previous, evidence, sentences}, cancelled, onPartial) {
  const chat = (role, text) => '<|im_start|>' + role + '\n' + text + '<|im_end|>\n';
  // Keep complete source claims. When the prompt is large, drop history first.
  // Never slice away the system message or the start of the evidence.
  const clean = s => s.replace(/[<>]/g, ' ').slice(0, 500);
  const instruction = chat('system', 'Answer about Biswajit using only these facts. Preserve scope and qualifiers. No hiring verdict.\n' + evidence);
  const turn = chat('user', clean(question)) + '<|im_start|>assistant\n';
  // Follow-ups already resolved the source and selected fresh claims. Keep
  // the subject and last request, without repeating the entire earlier reply.
  const history = previous ? chat('user', clean(previous.question)) + chat('assistant', previous.subject) : '';
  const start = performance.now();
  let pending = encode(instruction + history + turn);
  if (pending.length > 480) pending = encode(instruction + turn);
  if (pending.length > 640) return null;
  let length = 0, choices = 0;
  const used = [], output = [], cache = {};
  for (const name of decoder.inputNames.filter(n => n.startsWith('past_key_values.'))) {
    cache[name] = new ort.Tensor('float32', new Float32Array(0), [1, 3, 0, 64]);
  }
  // Publish only prefixes reached through the reviewed grammar. At a branch
  // the last token may end inside a word or a multibyte character.
  let sent = 0;
  function publish(complete) {
    if (!onPartial || !output.length || cancelled()) return;
    const decoded = tokenizer.decode(output);
    const text = complete ? decoded : decoded.slice(0, Math.max(0, decoded.lastIndexOf(' ')));
    // Never leave a figure or a credential on screen without its qualifier.
    if (!complete && /[0-9$]|AWS Certified/.test(decoded.slice(sent))) return;
    if (text.length <= sent) return;
    sent = text.length;
    onPartial(text);
  }
  // Teacher-force unambiguous spans in batches, then choose the next token
  // from the actual logits conditioned on the prompt and all preceding tokens.
  async function predict(allowed) {
    publish(false);
    const inputs = {
      input_ids: tensor(pending),
      position_ids: tensor(pending.map((_, i) => length + i)),
      attention_mask: tensor(Array(length + pending.length).fill(1))
    };
    let result;
    try {
      result = await decoder.run({...inputs, ...cache});
    } finally {
      Object.values(inputs).forEach(t => t.dispose());
    }
    for (const name of Object.keys(cache)) {
      cache[name].dispose();
      cache[name] = result[name.replace('past_key_values.', 'present.')];
    }
    length += pending.length;
    pending = [];
    const logits = result.logits;
    const scores = logits.data.subarray(-logits.dims[2]);
    let next, best = -Infinity;
    for (const token of allowed) {
      if (scores[token] > best) { best = scores[token]; next = token; }
    }
    logits.dispose();
    if (next === undefined) throw Error('Invalid logits');
    choices++;
    await new Promise(done => setTimeout(done, 0));
    return next;
  }
  try {
    for (const sentence of sentences) {
      let cursor = paths(sentence);
      while (!cursor.complete) {
        if (cancelled()) return null;
        const next = cursor.size === 1 ? cursor.keys().next().value : await predict(cursor.keys());
        output.push(next);
        pending.push(next);
        cursor = cursor.get(next);
      }
      used.push(cursor.complete);
      if (used.length < sentences.length) publish(true);
    }
    if (!choices || cancelled()) return null;
    return {used, text: tokenizer.decode(output), tokens: output.length, choices, ms: Math.round(performance.now() - start)};
  } finally {
    Object.values(cache).forEach(t => t?.dispose());
  }
}
