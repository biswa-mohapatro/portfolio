(() => {
  'use strict';
  const dialog = document.getElementById('explorer');
  if (!dialog.showModal || !window.portfolioSearch) return;
  const get = sel => dialog.querySelector(sel);
  const body = get('.explorer-body');
  const ask = get('#ask-form');
  const role = get('#role-form');
  const log = get('.conversation');
  const matches = get('.matches');
  const status = get('.engine-status');
  const toggle = get('.model-toggle');
  const options = get('#model-options');
  const {passages} = window.portfolioSearch;
  const flows = new Map();
  const site = ['https:', 'http:'].includes(location.protocol);
  const sources = {
    takeda: 'Takeda', invoice: 'Ernst & Young', iamneo: 'Iamneo',
    experience: 'Experience', about: 'About', education: 'Education', contact: 'Contact', writing: 'Writing'
  };

  function node(tag, text, cls) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function reveal(el) {
    body.scrollTop += el.getBoundingClientRect().top - body.getBoundingClientRect().top - 14;
  }

  // Opening either tool starts AI. Queue requests locally until setup completes.
  let attempted = false, previous, engine, ready = false, nextId = 0;
  const requests = new Map();
  const intro = get('.ask-intro p');
  let stalled;
  function loadingProgress() {
    clearTimeout(stalled);
    stalled = setTimeout(() => fail(), 60000);
  }
  function clearRequests() {
    for (const request of requests.values()) request.finish(null);
    requests.clear();
  }
  function fail(cancelled = false) {
    clearTimeout(stalled);
    if (!cancelled && preferGPU()) savePreference(false);
    engine?.terminate();
    engine = null;
    ready = false;
    clearRequests();
    intro.textContent = 'Search Biswajit’s work, skills and experience. Each example links to its source.';
    status.textContent = cancelled ? 'Portfolio search' : 'AI unavailable · Search only';
    toggle.textContent = cancelled ? 'Resume AI' : 'Retry AI';
  }
  const workerURL = './assistant/engine.js?v=23';
  const speed = get('.speed-check');
  const result = get('.speed-result');
  const preference = 'bm-minilm-23';
  function preferGPU() {
    try { return localStorage.getItem(preference) === navigator.userAgent; }
    catch { return false; }
  }
  function savePreference(gpu) {
    try {
      if (gpu) localStorage.setItem(preference,navigator.userAgent);
      else localStorage.removeItem(preference);
      return true;
    } catch { return false; }
  }

  let stopBenchmark;
  function measure(provider) {
    return new Promise(resolve => {
      const probe = new Worker(workerURL,{type:'module'});
      const timeout = setTimeout(()=>finish(null),15000);
      function finish(ms) {
        clearTimeout(timeout);
        probe.terminate();
        stopBenchmark = null;
        resolve(ms);
      }
      stopBenchmark = () => finish(null);
      probe.onerror = stopBenchmark;
      probe.onmessage = ({data}) => finish(data.ms);
      probe.postMessage({benchmark:provider});
    });
  }
  speed.onclick = async () => {
    speed.disabled = true;
    result.textContent = 'Testing local search speed…';
    try {
      const cpu = await measure('wasm');
      const gpu = cpu && await measure('webgpu');
      if (!cpu || !gpu) {
        result.textContent = 'Speed check incomplete. Your settings are unchanged.';
        return;
      }
      const useGPU = gpu < cpu * .85;
      const saved = savePreference(useGPU);
      result.textContent = 'WebAssembly ' + Math.round(cpu) + ' ms · WebGPU ' + Math.round(gpu) +
        ' ms. ' + (saved ? (useGPU ? 'WebGPU' : 'WebAssembly') + ' selected for the next page load.' :
        'Browser storage is unavailable.');
    } catch { result.textContent = 'Speed check unavailable.'; }
    finally { speed.disabled = false; }
  };

  function load() {
    if (engine || toggle.hidden) return;
    attempted = true;
    loadingProgress();
    try {
      options.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      toggle.textContent = 'Cancel';
      status.textContent = 'Checking saved models…';
      engine = new Worker(workerURL, {type: 'module'});
      engine.onerror = () => fail();
      engine.onmessage = ({data}) => {
        if (data.failed) return fail();
        if (data.backend) {
          clearTimeout(stalled);
          ready = true;
          if (data.backend !== 'WebGPU' && preferGPU()) savePreference(false);
          speed.hidden = !data.cached || !data.gpu;
          for (const el of dialog.querySelectorAll('.flow-loading')) el.hidden = true;
          for (const request of requests.values()) request.start();
          intro.textContent = 'Ask about Biswajit’s work, then follow up on a project, a decision or a result. Each example links to its source.';
          status.textContent = data.cached ? 'AI ready · SmolLM2' : 'AI ready · This session only';
          toggle.textContent = 'Model info';
          get('#model-options p').textContent = 'MiniLM (' + data.backend + ') finds examples. SmolLM2 (WebAssembly) writes replies within a vocabulary of reviewed phrases. Portfolio excerpts are labelled separately. Closing clears the conversation.';
        } else if (data.phase) {
          loadingProgress();
          status.textContent = {
            cache:'Reading saved models…',
            download:'Downloading ' + data.mb + ' MB · ' + data.progress + '%',
            init:'Starting AI on this device…',
            index:'Preparing portfolio search…'
          }[data.phase];
        } else {
          const request = requests.get(data.id);
          if (data.partial !== undefined) return request?.onPartial?.(data.partial);
          request?.finish(data.answer || data.scores);
        }
      };
      engine.postMessage({passages,preferGPU:preferGPU()});
    } catch { fail(); }
  }
  function infer(input, signal, onPartial) {
    if (!engine || signal.aborted) return Promise.resolve(null);
    return new Promise(resolve => {
      const id = ++nextId;
      let timeout, running = false;
      const cancel = () => {
        if (running) engine?.postMessage({cancel:id});
        request.finish(null);
      };
      const request = {
        onPartial,
        start() {
          clearTimeout(timeout);
          running = true;
          timeout = setTimeout(cancel, 12000);
          engine.postMessage({id, ...input});
        },
        finish(value) {
          clearTimeout(timeout);
          signal.removeEventListener('abort',cancel);
          requests.delete(id);
          resolve(value);
        }
      };
      requests.set(id,request);
      signal.addEventListener('abort',cancel,{once:true});
      // Slow first downloads keep running in the background. The visitor
      // still gets linked evidence if setup takes too long for this turn.
      if (ready) request.start();
      else timeout = setTimeout(cancel, 10000);
    });
  }
  toggle.onclick = () => {
    if (!engine) return load();
    if (!ready) return fail(true);
    stopBenchmark?.();
    options.hidden = !options.hidden;
    toggle.setAttribute('aria-expanded', String(!options.hidden));
  };
  if (!site || !window.Worker || !window.WebAssembly) {
    toggle.hidden = true;
    intro.textContent = 'Search Biswajit’s work, skills and experience. Each example links to its source.';
    status.textContent = site ? 'Local keyword search' : 'Local keyword search · AI needs HTTPS or localhost.';
  }
  function changeMode(mode) {
    stopBenchmark?.();
    const isRole = mode === 'role';
    dialog.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
    get('#ask-view').hidden = ask.hidden = isRole;
    get('#role-view').hidden = !isRole;
    options.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    body.scrollTop = isRole ? 0 : body.scrollHeight;
    if (isRole && matches.firstElementChild) reveal(matches);
  }
  for (const btn of document.querySelectorAll('.open-explorer')) {
    btn.hidden = false;
    btn.onclick = () => {
      changeMode(btn.dataset.open);
      dialog.showModal();
      get('[aria-pressed="true"]').focus();
      if (!attempted) load();
    };
  }
  dialog.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => changeMode(b.dataset.mode));
  get('.dismiss').onclick = () => dialog.close();
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    stopBenchmark?.();
    previous = null;
    for (const controller of flows.values()) controller.abort();
    flows.clear();
    engine?.postMessage({clear: true});
    log.replaceChildren();
    matches.replaceChildren();
    ask.reset();
    role.reset();
    get('.ask-intro').hidden = false;
    clearRequests();
    for (const button of dialog.querySelectorAll('button[type="submit"]')) button.disabled = false;
  });

  function example({fact, answer, related, label, unknown}, isRole) {
    const item = node('div', '', 'example');
    const title = (related && !isRole ? 'Related work · ' : '') + fact.title;
    const skill = fact.source.startsWith('skills-');
    const link = node('a', 'View ' + (sources[fact.source] || (skill ? 'listed skills' : fact.title)));
    link.href = '#' + fact.source;
    link.onclick = event => {
      event.preventDefault();
      const target = document.getElementById(fact.source);
      dialog.close();
      const detail = target.matches('details') ? target : target.querySelector(':scope > :not(article) details, :scope > details');
      if (detail) detail.open = true;
      target.tabIndex = -1;
      target.focus({preventScroll: true});
      const anchor = fact.anchor || target.querySelector('[data-fact="' + fact.key + '.intro"]')?.closest('li');
      (anchor || target).scrollIntoView({block: 'start'});
    };
    if (isRole && label && label !== title) item.append(node('div', label, 'topics'));
    item.append(node('h3', title), node('p', answer));
    if (unknown) item.append(node('p', unknown, 'note'));
    item.append(link);
    return item;
  }

  function contact(target) {
    const link = node('a', 'Ask Biswajit directly');
    link.href = '#contact';
    link.onclick = () => dialog.close();
    const p = node('p');
    p.append(link, ' for more detail.');
    target.append(p);
  }

  function heading(reply, question, results) {
    reply.replaceChildren();
    if (question.stop) {
      reply.append(node('p', question.note || 'I can only share details published in the portfolio.'));
      contact(reply);
      return;
    }
    if (!results.length) {
      reply.append(node('p', question.role ?
        'This portfolio covers selected projects. Try a responsibility such as leading a team or protecting data.' :
        'I can help with questions about Biswajit’s projects, leadership and technical skills.'));
      contact(reply);
      return;
    }
    if (question.role) {
      const edit = node('button', 'Edit role', 'edit-role');
      edit.type = 'button';
      edit.onclick = () => { body.scrollTop = 0; get('#description').focus(); };
      reply.append(edit, node('h3', results[0].related ? 'Related work' : 'Experience by responsibility'),
        node('p', results[0].related ? 'These examples cover adjacent model training work. Confirm the specific training environment with Biswajit.' :
          'Each example links to published work. Please confirm any required tenure, qualifications or work arrangements directly.', 'note'));
    } else if (/\b(fde|forward deployed)\b/.test(question.q)) {
      reply.append(node('p', 'Forward Deployed Engineers (FDEs) work with customers to define a problem and deliver a working system.', 'note'));
    } else if (question.hiring) {
      reply.append(node('p', 'I can show relevant projects and their results. The hiring decision is yours.', 'note'));
    } else if (question.overview) {
      reply.append(node('p', 'Here’s a quick introduction from the portfolio.', 'note'));
    }
  }

  function startReply(reply, question, result) {
    const main = example({...result, answer: ''}, question.role);
    main.classList.add('generated', 'streaming');
    main.querySelector('a').hidden = true;
    reply.append(main);
    const paragraph = main.querySelector('p');
    const turn = reply.parentElement;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let target = '', shown = 0, timer, finish;

    // Smooth bursts of forced tokens. Catch up within a few frames after the
    // last message, and show numerical claims with their surrounding context.
    function paint() {
      timer = null;
      if (!dialog.open || !main.isConnected) return finish?.();
      const rest = target.slice(shown);
      const words = rest.match(/\s*\S+/g) || [];
      const count = Math.max(2, Math.ceil(words.length / (finish ? 3 : 5)));
      const chunk = words.slice(0, count).join('');
      const instant = reduced.matches || document.hidden || turn.closest('[hidden]');
      const pinned = body.scrollHeight - body.scrollTop - body.clientHeight < 24;
      shown += instant || /[0-9$]|AWS Certified|founding GenAI/.test(rest) ? rest.length : chunk.length;
      paragraph.textContent = target.slice(0, shown);
      if (pinned && !turn.closest('[hidden]')) reveal(turn);
      if (shown < target.length) timer = setTimeout(paint, 32);
      else finish?.();
    }
    function update(text) {
      target = text;
      if (!timer) paint();
    }
    return {
      main, update,
      complete(text) {
        return new Promise(resolve => {
          finish = resolve;
          update(text);
        });
      }
    };
  }

  function metrics(answers, elapsed) {
    const total = key => answers.reduce((n, answer) => n + answer[key], 0);
    const trace = node('div', 'SmolLM2 · ' + total('tokens') + ' tokens · ' +
      ((elapsed ?? total('ms')) / 1000).toFixed(1) + ' s', 'trace metrics');
    trace.title = 'On-device generation took ' + (total('ms') / 1000).toFixed(1) + ' s across ' + total('choices') + ' model decisions';
    return trace;
  }

  function finishExample(main, result, answer, isRole) {
    main.classList.remove('streaming');
    main.querySelector('a').hidden = false;
    if (!isRole) return;
    const discuss = node('button', 'Ask a follow-up', 'discuss');
    discuss.type = 'button';
    discuss.onclick = () => {
      if (ask.querySelector('[type=submit]').disabled) return;
      log.querySelector('.suggestion')?.remove();
      const turn = node('div', '', 'turn');
      const copy = example({...result, answer: answer.text}, false);
      if (answer.tokens) copy.classList.add('generated');
      turn.append(node('div', 'From Role Explorer', 'trace'), copy);
      if (answer.tokens) turn.append(metrics([answer]));
      get('.ask-intro').hidden = true;
      log.append(turn);
      previous = {top: result, question: result.fact.title, answer: answer.text, used: answer.used};
      changeMode('ask');
      get('#question').focus();
    };
    main.append(discuss);
  }

  function render(reply, question, results, answers, elapsed) {
    const card = result => {
      const item = example(result, question.role);
      if (question.role) finishExample(item, result, {
        text:result.answer, used:result.spec.claims.map(c => c.id)
      }, true);
      return item;
    };
    if (!answers.length) heading(reply, question, results);
    if (!results.length) return;
    const limit = question.role ? 3 :
      (question.follow || (answers.length && results[1]?.related)) ? 1 : 2;
    if (!answers.length || (question.role && answers.length < Math.min(3,results.length))) reply.append(node('div', 'Portfolio excerpts', 'trace'));
    results.slice(answers.length, limit).forEach(result => reply.append(card(result)));
    if (results.length > limit) {
      const more = node('button', 'More examples', 'button more');
      more.type = 'button';
      more.expand = () => results.slice(limit).map(card);
      more.onclick = () => {
        const extra = more.expand();
        more.replaceWith(...extra);
        extra[0].querySelector('a').focus({preventScroll: true});
        reveal(extra[0]);
      };
      reply.append(more);
    }
    if (!question.role && question.note) reply.append(node('p', question.note, 'note'));
    if (!question.role) {
      const attach = (selector, title) => {
        const original = document.querySelector(selector);
        if (!original) return;
        const a = node('a', title, 'jump');
        a.href = original.href;
        if (original.hasAttribute('download')) a.download = original.download;
        else if (original.target) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
        const p = node('p');
        p.append(a);
        reply.append(p);
      };
      if (/\b(cv|resume)\b/.test(question.q)) attach('.resume','Download résumé (PDF)');
      if (results[0].fact.key === 'contact') attach('#contact .email','Email Biswajit');
      const project = results[0].fact;
      if (project.claims && /code|repo|write up|demo|github/.test(question.q)) {
        const root = '#' + CSS.escape(project.source);
        attach(root + ' a[href*="github.com/"]','View ' + project.name + ' code');
        attach(root + ' a[href*="github.io/"]','Read the training notes');
      }
    }
    if (question.role || question.note || question.hiring || results[0].related) contact(reply);
    if (answers.length) reply.append(metrics(answers,elapsed));
  }

  // This disclosure follows real workflow events. Even if two phases finish
  // in one frame, their inputs and sources remain available after the answer.
  function progress(turn, isRole) {
    const details = node('details', '', 'flow');
    const summary = node('summary');
    const explanation = node('dl');
    const labels = isRole ? ['Requirements','Experience','Summary'] : ['Intent','Evidence','Answer'];
    const steps = labels.map(label => {
      const step = node('span', label, 'flow-step');
      const value = node('dd', 'Pending');
      const name = node('dt', label);
      explanation.append(name,value);
      summary.append(step);
      return {step, name, value};
    });
    const loading = node('p', 'Preparing AI on this device. Your request is queued.', 'flow-loading');
    const announce = node('span', '', 'flow-status');
    announce.setAttribute('role','status');
    details.append(summary,explanation);
    turn.append(details,loading,announce);
    return ({phase, focus, question, results, answers, method, limit}) => {
      const current = ['interpret','retrieve','compose','done'].indexOf(phase);
      const done = phase === 'done';
      details.dataset.phase = phase;
      loading.hidden = done || ready || !engine || question?.stop;
      const writing = isRole ? 'Writing example ' + (answers.length+1) + ' of ' + limit : 'Writing the answer';
      const excerpt = done && results.length && !answers.length;
      const handoff = done && !results.length;
      const mixed = done && answers.length && answers.length < limit;
      const claimCount = answers.reduce((total,part) => total + part.used.length,0);
      const captions = [...labels];
      if (excerpt) captions[2] = 'Excerpts';
      if (handoff) captions[2] = 'Handoff';
      if (isRole && phase === 'compose') captions[2] = 'Writing ' + (answers.length+1) + '/' + limit;
      const activity = [
        isRole ? 'Reading requirements' : 'Identifying the question',
        isRole ? 'Matching experience' : 'Looking up portfolio evidence',
        writing,
        handoff ? 'Contact details available' : excerpt ? 'Portfolio excerpts ready' : 'Answer ready'
      ][current];
      const names = [];
      for (const [i,{step,name}] of steps.entries()) {
        const skipped = i === 1 && question?.stop;
        const status = skipped ? 'skipped' : i === current ? 'active' : i < current ? 'complete' : 'pending';
        step.dataset.state = status;
        step.textContent = captions[i];
        name.textContent = i === 2 && done ? captions[i] : labels[i];
        names.push(captions[i] + ' ' + status);
      }
      summary.setAttribute('aria-label', names.join(', ') + '. Show or hide details');
      summary.title = isRole ? 'How the comparison was prepared' : 'How this answer was prepared';
      announce.textContent = activity;
      steps[0].value.textContent = focus || activity;
      const evidence = steps[1].value;
      if (question?.stop) evidence.textContent = 'Portfolio search was skipped.';
      else if (current === 1) evidence.textContent = activity;
      else if (method) {
        const source = {context:'Previous example',semantic:'MiniLM and keyword search',keywords:'Local keyword search'}[method];
        evidence.textContent = results.length ? source : source + ' found no relevant source.';
        for (const row of results.slice(0,isRole ? 3 : 2)) {
          const label = isRole && row.label !== row.fact.title ? row.label + ' → ' : '';
          const tags = [...new Set(row.spec.claims.map(c => c.status).filter(Boolean))];
          const suffix = tags.length ? ' (' + tags.join(', ') + ')' : '';
          evidence.append(node('span',label + row.fact.title + suffix));
        }
      }
      if (phase === 'compose') steps[2].value.textContent = writing + ' with SmolLM2…';
      if (done) {
        steps[2].value.textContent = handoff ? 'A direct contact link is provided for confirmation.' :
          excerpt ? 'Showing the published evidence directly. No text was generated.' :
          mixed ? 'SmolLM2 wrote part of this comparison. The remaining examples are portfolio excerpts.' :
          'SmolLM2 used ' + claimCount + (claimCount === 1 ? ' published fact.' : ' published facts.') +
          ' The app checked the final wording against the source text and approved variations.';
      }
    };
  }

  async function submit(form) {
    const isRole = form === role;
    const field = get(isRole ? '#description' : '#question');
    const text = field.value.trim();
    const button = form.querySelector('button[type="submit"]');
    if (!text || button.disabled) return field.focus();
    stopBenchmark?.();
    const start = performance.now();
    const controller = new AbortController();
    flows.set(form,controller);
    const {signal} = controller;
    const turn = node('div', '', 'turn');
    const reply = node('div', '', 'reply');
    reply.setAttribute('aria-busy', 'true');
    if (isRole) {
      matches.replaceChildren(turn);
    } else {
      log.querySelector('.suggestion')?.remove();
      get('.ask-intro').hidden = true;
      turn.append(node('p', text, 'question'));
      log.append(turn);
      field.value = '';
    }
    const update = progress(turn,isRole);
    turn.append(reply);
    button.disabled = true;
    if (matchMedia('(max-width: 600px)').matches) field.blur();
    if (!turn.closest('[hidden]')) reveal(turn);

    const paints = [];
    let writingStarted;
    const outcome = await window.portfolioFlow.run({
      text, role:isRole, last:previous, signal,
      embed:queries => infer({queries},signal),
      canWrite(count) {
        if (!count) writingStarted = performance.now();
        // If generation is slow, fill the remaining cards with their linked
        // excerpts. Never trade away facts in order to fit the time budget.
        return !!engine && performance.now() - writingStarted < 5000;
      },
      update(state) {
        if (state.phase === 'compose' && !state.answers.length) heading(reply,state.question,state.results);
        update(state);
      },
      async generate(result, question, index) {
        const stream = startReply(reply,question,result);
        if (!index && !turn.closest('[hidden]')) reveal(turn);
        const part = await infer({draft:result.spec.draft},signal,stream.update);
        if (!window.portfolioFlow.grounded(result.spec,part) || signal.aborted) {
          stream.main.remove();
          return null;
        }
        // The worker can already start the next example as this one paints.
        paints.push(stream.complete(part.text).then(() => {
          if (!signal.aborted) finishExample(stream.main,result,part,isRole);
        }));
        return part;
      }
    });
    if (!outcome) return;
    await Promise.all(paints);
    if (signal.aborted || !turn.isConnected || !dialog.open) return;
    const {question,results,answers} = outcome;
    render(reply,question,results,answers,performance.now()-start);
    const answer = answers[0];
    if (!isRole) {
      const spec = results[0]?.spec;
      previous = results.length && !question.hiring && !results[0].related ?
        {question:text, top:results[0], answer:answer?.text || results[0].answer,
          used:[...new Set([...spec.used,...spec.claims.map(c => c.id)])]} : null;
    }
    if (!isRole && answer && previous) {
      const next = window.portfolioChat.suggest(previous);
      if (next) {
        const suggest = node('button', next, 'discuss suggestion');
        suggest.type = 'button';
        suggest.onclick = () => {
          if (button.disabled) return;
          field.value = next;
          submit(ask);
        };
        reply.querySelector('.generated').append(suggest);
      }
    }
    flows.delete(form);
    reply.setAttribute('aria-busy', 'false');
    button.disabled = false;
    if (!answer && !turn.closest('[hidden]')) reveal(turn);
  }
  for (const form of [ask, role]) {
    form.onsubmit = event => { event.preventDefault(); submit(form); };
  }
  get('#description').oninput = () => {
    flows.get(role)?.abort();
    flows.delete(role);
    matches.replaceChildren();
    role.querySelector('[type=submit]').disabled = false;
  };
  get('.sample').onclick = () => {
    get('#description').value = 'Lead an applied AI team in healthcare. Partner with business stakeholders, launch a Databricks analytics product, build RAG systems and protect sensitive data.';
    get('#description').dispatchEvent(new Event('input'));
    get('#description').focus();
  };
  for (const starter of dialog.querySelectorAll('.starters button')) {
    starter.onclick = () => {
      get('#question').value = starter.textContent;
      submit(ask);
    };
  }
  if (site && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
})();
