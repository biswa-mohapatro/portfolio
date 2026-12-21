# On-device portfolio assistant

Serve the repository as a static site. Keep `index.html`, `sw.js`, the linked résumé
and the complete `assistant/` directory together. GitHub Pages serves the site
from the repository path without a build step. For local development use a
loopback HTTP server. A file URL supports basic search only.

## Generation and safeguards

Opening either tool starts AI automatically. Requests queue during loading.
The first download is about 191 MB and can be cancelled. MiniLM embeds the question or up to 12 excerpts from a role. The
ranking in `search.js` applies to passages only. Both tools link back to the
portfolio. They never produce candidate grades, hiring decisions or gap lists.

SmolLM2-135M-Instruct runs locally in `generate.js`. Each turn starts from a
retrieved fact, with the previous exchange for a follow-up. Role descriptions
inform retrieval. The decoder receives the selected topic for a role summary.
It chooses tokens from a prefix tree of reviewed phrases, with unambiguous
runs fed back in batches. It can choose supporting facts as well as wording.
Token counts include constrained spans. The model decision count is in the
timing label’s tooltip. No unreviewed model text or recruiter-supplied text can
enter the answer grammar. This is intentionally narrower than open-ended chat.

Keep `evidence.js`, the constructions in `conversation.js` and the source
sections of `index.html` in sync. Every combination of phrases must be factual.
Preserve projections, pilot scope, accuracy denominators and certification
status. Hiring requests show relevant experience. Unsupported or sensitive questions
get a neutral handoff. Search takes over on unsupported devices, cancellation,
model errors or 60 seconds without loading progress. Retrieval can miss context. Missing evidence
should invite a conversation with Biswajit.

## Privacy and offline use

Inputs remain in the tab and are cleared on closing the dialog. The worker
runs MiniLM with WebGPU when available and falls back to WebAssembly. The
decoder uses WebAssembly. No API key or remote inference is involved.
Cache Storage holds model assets, and the service worker caches the site
shell for offline reloads. Storage restrictions or eviction can require
another download. Bump the revision in `../sw.js` after shell changes and
update cache names, sizes and file counts in `engine.js` and `ui.js` for new assets.

For a smoke test, ask about WCO Coach, then ask how it worked and whether
the savings were realised. Verify the forecast label. Ask for a candidate
score and check that only sourced examples appear. Try the example role,
continue through **Ask a follow-up**, close the dialog and reload offline.

## Bundled assets

- [Hugging Face SmolLM2-135M-Instruct](https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct/tree/12fd25f77366fa6b3b4b768ec3050bf629380bac),
  Apache 2.0. The two `smol-aa` and `smol-ab` parts concatenate to the original
  `onnx/model_quantized.onnx` with SHA-256
  `ecc1a19eece6494e2963cf74f78ace35916e8d0b803168ddd41db00979f18e39`.
  The split keeps both files small enough for GitHub Pages. Original
  tokenizer JSON files have the prefix `chat-`. See `model/apache-2.txt`.
- [Hugging Face Tokenizers.js 0.2.0](https://www.npmjs.com/package/@huggingface/tokenizers/v/0.2.0),
  Apache 2.0. See `model/tokenizers-license.txt`.
- [Xenova/all-MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2/tree/751bff37182d3f1213fa05d7196b954e230abad9)
  from sentence-transformers, Apache 2.0. Unchanged `onnx/model_quantized.onnx`
  saved as `model/model.onnx` and `vocab.txt`. Model SHA-256
  `afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1`.
  See `model/apache-2.txt`.
- [Microsoft ONNX Runtime Web 1.31.1](https://www.npmjs.com/package/onnxruntime-web/v/1.31.1)
  MIT. The WebGPU bundle and asyncify WASM binary are renamed to `ort.mjs`
  and `runtime.wasm`. See `model/ort-license.txt` and `model/ort-notices.txt`.
- Inter Latin variable font from Google Fonts. See `inter-license.txt`.
