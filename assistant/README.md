# On-device portfolio assistant

Serve the repository as a static site. Keep `index.html`, `sw.js`, the linked résumé
and the complete `assistant/` directory together. GitHub Pages serves the site
from the repository path without a build step. For local development use a
loopback HTTP server. A file URL supports basic search only.

## Three stages on the visitor’s device

Open either tool to start the models. The first download is about 191 MB and
can be cancelled. Expand the progress row above a reply to inspect the request
focus, the selected sources and how the reply was produced.

1. **Interpret.** The planner in `search.js` identifies projects, employers,
   skills and requested relationships. It detects follow-ups and prioritises
   up to 12 distinct excerpts for a job description. Private requests bypass
   lookup and generation.
2. **Retrieve.** MiniLM and keyword search rank evidence. A resolved follow-up
   reuses its source. `conversation.js` selects whole facts and qualifiers
   for each example. No evidence triggers a direct contact link.
3. **Compose.** SmolLM2-135M-Instruct selects wording from the approved phrases
   in `generate.js`. The decoder streams valid prefixes and preserves complete
   numerical claims. `flow.js` checks the final claim IDs, order and phrasing.
   Only portfolio text and its reviewed alternatives enter the answer grammar.

`flow.js` coordinates these steps with explicit routing rules. The progress
row follows the work as it happens. A fast step can finish within one frame.
The model chooses wording. The app controls retrieval and limits the response
to supported examples. Both tools avoid candidate scores and hiring verdicts.

Each generated response ends with token count and elapsed time from submission.
Tokens include constrained spans. The tooltip gives generation time and model
decisions. An example copied from Role Explorer retains its own generation
metrics. The worker can start another example while the previous one finishes
painting. Editing a role cancels that comparison. Closing cancels all work.

### Time limits and fallback

A request waits up to 10 seconds for model startup. After that, search shows
linked excerpts while setup continues for the next turn. Each worker request
has a 12-second timeout. Once a comparison has spent 5 seconds generating,
it finishes the current example and uses labelled excerpts for any remaining
cards. Each limit applies independently.
An unsupported device, a failed check or an unavailable model also gets
linked excerpts. The assistant never attributes these excerpts to a model.

## Updating project evidence

Edit the public text in `index.html`. On page load, `projects.js` reads marked
text (including closed details) and builds a map of projects and their claims.
`evidence.js` adds the profile, jobs, skills, education and recent highlights.
`search.js` indexes each claim separately for MiniLM and lexical retrieval.
`conversation.js` selects claims from one project per answer card. The role,
chat, and search-only views share this selection. A reload picks up edits.
A visitor who is offline sees the last cached version.

Project cards with a unique ID, heading and paragraph are discovered by default.
For a work example, mark a heading inside its employer's article. Give new claims
a unique ID of the form `project.field`. For example, this fictional entry would
require no JavaScript changes.

```html
<li>
  <strong data-project="queue" data-stage="pilot" data-aliases="Queue demo">Queue planner.</strong>
  <span data-fact="queue.problem" data-rel="problem stakeholders">Agents waited for overnight updates.</span>
  <span data-fact="queue.build" data-rel="ownership architecture">I built an event stream.</span>
  <span data-fact="queue.pilot" data-rel="deployment" data-status="pilot">Two branches tested it.</span>
  <span data-fact="queue.results" data-rel="outcomes" data-status="forecast" data-requires="pilot">The forecast was five hours saved per month.</span>
</li>
```

- Use the seven relations `problem`, `stakeholders`, `ownership`, `architecture`,
  `deployment`, `outcomes` and `measurement`. Space-separated names can share a
  claim. If the field name itself is a relation, `data-rel` is optional.
  Omit unsupported information. Missing relationships stay empty.
- A project's lifecycle (`data-stage`) is distinct from the status of an
  individual result. Set `data-status` to `forecast`, `pilot`, `measured`,
  `adoption`, `benchmark` or `reported` to add the measurement relation.
  Keep the corresponding qualification in the sentence itself. A production
  rollout does not prove that a forecast was realised.
- Write self-contained sentences. Check first-person conversions in the
  answers. Each metric in a numeric dd element needs a `data-statement`
  sentence containing `{value}`. Refer to another value marked `data-param`
  in the same project with its field name in braces. Use `data-requires`
  to bundle prerequisite statements such as pilot scope. Unresolved references,
  duplicate fields and unrecognised statuses exclude the affected claim.
- Optional `data-measure` identifies the kind of result. Use `data-highlight="true"`
  on current work to include the claim and its prerequisites in recent highlights.
  `data-copy="project.field"` repeats a visible source value elsewhere.
- `data-terms` supplies pipe-separated search vocabulary. `data-focus` supplies
  an optional heading for a matched responsibility. Neither supplies answer
  text. A new project with the existing relations needs no new routing rule.
- Run `node --test tests/*.cjs` and verify both tools on a local HTTP preview.
  Changes to meaning, numerical scope, or status require updating the labels,
  qualifiers and related metadata in the HTML together.

The decoder gets the selected passages with their qualifiers, the current
question or role focus, and the previous question and subject for a resolved follow-up.
It drops history first for long inputs. A prompt that still exceeds the local
inference budget returns the excerpt instead of truncating evidence.

Preserve projections, pilot scope, accuracy denominators and certification
status. Hiring requests show relevant experience. Unsupported or sensitive questions
get a neutral handoff. Search takes over on unsupported devices, cancellation,
model errors or 60 seconds without loading progress. Retrieval can miss context. Missing evidence
should invite a conversation with Biswajit.

## Privacy and offline use

Inputs remain in the tab and are cleared on closing the dialog. MiniLM and
SmolLM2 default to WebAssembly. No API key or remote inference is involved.

The loader reads existing files from Cache Storage and downloads only missing
or incomplete assets. It uses two concurrent transfers, or one on devices
reporting data saver, at most 4 GB memory or at most two logical cores.
The progress indicator reports only missing bytes. Storage failures allow
in-memory operation. Model files still total about 191 MB on a fresh visit.

When the files are saved and WebGPU is available, **Model info** offers an
optional speed check. Separate short-lived workers time MiniLM startup, a
sample question and a small batch of public sample requirements using the
cached files. If WebGPU finishes more than 15% faster, the browser remembers
that choice in local storage for future loads with the same user agent.
A failed GPU startup retries WebAssembly. Generation always uses WebAssembly.
Closing the dialog or submitting a request cancels a running speed check.

Cache Storage holds model assets and a MiniLM index of public passages.
A change to the text, ordering, model revision or provider rebuilds that
index. The encoder groups similar lengths in batches of up to six and can
retry individually. Questions and job descriptions are never cached.
The service worker caches the site shell for offline reloads. Storage restrictions or eviction can require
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
