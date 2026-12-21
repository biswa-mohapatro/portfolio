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
  const {plan, search, passages} = window.portfolioSearch;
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

  // First opening either tool starts AI. The worker processes queued questions after setup.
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
    engine?.terminate();
    engine = null;
    ready = false;
    clearRequests();
    intro.textContent = 'Search Biswajit’s work, skills and experience. Each example links to its source.';
    status.textContent = cancelled ? 'Portfolio search' : 'AI unavailable · Search only';
    toggle.textContent = cancelled ? 'Resume AI' : 'Retry AI';
  }
  function load() {
    if (engine || toggle.hidden) return;
    attempted = true;
    loadingProgress();
    try {
      options.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      toggle.textContent = 'Cancel';
      status.textContent = 'Loading AI · 191 MB';
      engine = new Worker('./assistant/engine.js', {type: 'module'});
      engine.onerror = () => fail();
      engine.onmessage = ({data}) => {
        if (data.failed) return fail();
        if (data.backend) {
          clearTimeout(stalled);
          ready = true;
          for (const request of requests.values()) request.startTimeout();
          intro.textContent = 'Ask about Biswajit’s work, then follow up on a project, a decision or a result. Each example links to its source.';
          status.textContent = data.cached ? 'AI ready · SmolLM2' : 'AI ready · This session only';
          toggle.textContent = 'Model info';
          get('#model-options p').textContent = 'MiniLM (' + data.backend + ') finds examples. SmolLM2 (WebAssembly) writes replies within a vocabulary of reviewed phrases. Portfolio excerpts are labelled separately. Closing clears the conversation.';
        } else if (data.progress) {
          loadingProgress();
          status.textContent = data.progress < 100 ? 'Loading AI · 191 MB · ' + data.progress + '%' : 'Preparing models…';
        } else {
          const request = requests.get(data.id);
          if (data.partial !== undefined) return request?.onPartial?.(data.partial);
          request?.finish(data.answer || data.scores);
          requests.delete(data.id);
        }
      };
      engine.postMessage({passages});
    } catch { fail(); }
  }
  function infer(input, onPartial) {
    if (!engine || input.queries?.length === 0) return Promise.resolve(null);
    return new Promise(resolve => {
      const id = ++nextId;
      let timeout;
      const request = {
        onPartial,
        startTimeout() { timeout = setTimeout(() => fail(), 45000); },
        finish(value) { clearTimeout(timeout); resolve(value); }
      };
      requests.set(id, request);
      if (ready) request.startTimeout();
      engine.postMessage({id, ...input});
    });
  }
  toggle.onclick = () => {
    if (!engine) return load();
    if (!ready) return fail(true);
    options.hidden = !options.hidden;
    toggle.setAttribute('aria-expanded', String(!options.hidden));
  };
  if (!site || !window.Worker || !window.WebAssembly) {
    toggle.hidden = true;
    intro.textContent = 'Search Biswajit’s work, skills and experience. Each example links to its source.';
    status.textContent = site ? 'Local keyword search' : 'Local keyword search · AI needs HTTPS or localhost.';
  }
  function changeMode(mode) {
    const isRole = mode === 'role';
    dialog.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode));
    get('#ask-view').hidden = ask.hidden = isRole;
    get('#role-view').hidden = !isRole;
    options.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    body.scrollTop = isRole ? 0 : body.scrollHeight;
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
    previous = null;
    engine?.postMessage({clear: true});
    log.replaceChildren();
    matches.replaceChildren();
    ask.reset();
    role.reset();
    get('.ask-intro').hidden = false;
    clearRequests();
    for (const button of dialog.querySelectorAll('button[type="submit"]')) button.disabled = false;
  });

  function example({fact, answer, topics, related, label}, isRole) {
    const item = node('div', '', 'example');
    const title = (related ? 'Related work · ' : '') + fact.title;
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
      target.scrollIntoView({block: 'start'});
    };
    // Only display topic labels that come from the portfolio.
    const tags = topics.filter(t => fact.answer.toLowerCase().includes(t) && t.split(' ').length <= 3 && !/^(who|where|work now|has|how|own|what|manage|leads|leading|trained|client$|customer$)/.test(t));
    if (isRole && (label || tags.length)) item.append(node('div', label || tags.slice(0, 3).join(' · '), 'topics'));
    item.append(node('h3', title), node('p', answer), link);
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
      reply.append(edit, node('h3', 'Relevant experience'),
        node('p', 'Here’s how Biswajit has handled responsibilities from this role.', 'note'));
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

  function metrics(answers) {
    const total = key => answers.reduce((n, answer) => n + answer[key], 0);
    const trace = node('div', 'SmolLM2 · ' + total('tokens') + ' tokens · ' +
      (total('ms') / 1000).toFixed(1) + ' s', 'trace metrics');
    trace.title = 'Total on-device generation time across ' + total('choices') + ' model decisions';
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
      copy.classList.add('generated');
      turn.append(node('div', 'From Role Explorer', 'trace'), copy, metrics([answer]));
      get('.ask-intro').hidden = true;
      log.append(turn);
      previous = {top: result, question: result.fact.title, answer: answer.text, used: answer.used};
      changeMode('ask');
      get('#question').focus();
    };
    main.append(discuss);
  }

  function render(reply, question, results, answers) {
    const card = result => example(result, question.role);
    if (!answers.length) heading(reply, question, results);
    if (!results.length) return;
    const limit = question.role ? (answers.length || 5) :
      (question.follow || (answers.length && results[1]?.related)) ? 1 : 2;
    if (!answers.length) reply.append(node('div', 'Portfolio excerpts', 'trace'));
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
    if (question.role || question.hiring || results[0].related) contact(reply);
    if (answers.length) reply.append(metrics(answers));
  }

  async function submit(form) {
    const isRole = form === role;
    const field = get(isRole ? '#description' : '#question');
    const text = field.value.trim();
    const button = form.querySelector('button[type="submit"]');
    if (!text || button.disabled) return field.focus();
    if (!isRole) log.querySelector('.suggestion')?.remove();
    const question = plan(text, isRole);
    const last = previous;
    const contextual = !isRole && last && !question.stop && !question.hiring && !question.overview &&
      /^(?:and |so |what about |how about )?(?:tell me more|go on|more|show more|what else|explain|what was|what were|what did|what is|how |which |why |were |was |did |can you |any |the |what about |what happened|what results|what impact|what value|what benefit|what outcome|what difference|what business|tech stack|results|impact|value|details)/.test(question.q);
    const turn = node('div', '', 'turn');
    const reply = node('div', 'Finding examples…', 'reply');
    reply.setAttribute('aria-busy', 'true');
    if (isRole) {
      matches.replaceChildren(turn);
    } else {
      get('.ask-intro').hidden = true;
      turn.append(node('p', text, 'question'));
      log.append(turn);
      field.value = '';
    }
    turn.append(reply);
    button.disabled = true;
    if (matchMedia('(max-width: 600px)').matches) field.blur();
    if (!turn.closest('[hidden]')) reveal(turn);
    if (engine && !ready && !question.stop) {
      reply.textContent = 'Preparing AI on this device. Your answer will appear here automatically.';
    }
    const scores = await infer({queries: question.queries});
    if (!turn.isConnected || !dialog.open) return;
    let results = search(question, scores || []);
    // Resolve references to the current project. A named new topic, privacy
    // request or hiring question always takes precedence over chat history.
    const named = results.some(r => r.topics.some(t => !/^(?:impact|business impact|business outcomes|financial impact|results|outcomes|savings|productivity|technology|stack|technical|team size|cost|costs|roi|pilot|accuracy|scale|latency|deployment|architecture|performance|model|hours|money|funding|experiments|adoption|forecast|time savings|saved|business value|leadership)$/.test(t)));
    const reference = /\b(it|that|there|those|this|its|these|that project|the project|the result|the outcome|the impact|the stack|the team)\b/.test(question.q);
    const follow = contextual && !question.scope && !question.applications && (!named || (reference && results[0]?.fact === last.top.fact)) && (reference || /^(?:tell me more|go on|more|show more|what else|any more|what results|what impact|how much|how many|tech stack|and the|results|impact|details)/.test(question.q) || window.portfolioChat.aspect(question.q));
    if (follow) {
      results = [last.top];
      question.follow = true;
    }
    const answers = [];
    let used = [];
    if (ready && results.length && !question.stop) {
      heading(reply, question, results);
      for (const result of results.slice(0, isRole ? 3 : 1)) {
        if (answers.length && result.related) break;
        const spec = window.portfolioChat.draft(question, [result], last, follow);
        if (!spec) break;
        const stream = startReply(reply, question, {...result, label: spec.label});
        if (!answers.length && !turn.closest('[hidden]')) reveal(turn);
        const part = await infer({draft: spec.draft}, stream.update);
        if (part) await stream.complete(part.text);
        if (!turn.isConnected || !dialog.open) return;
        if (!part) { stream.main.remove(); break; }
        finishExample(stream.main, result, part, isRole);
        answers.push(part);
        if (!isRole) used = [...spec.used, ...part.used];
      }
    }
    render(reply, question, results, answers);
    const answer = answers[0];
    if (!isRole) {
      previous = results.length && !question.hiring && !results[0].related ?
        {question: text, top: results[0], answer: answer?.text || results[0].answer, used} : null;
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
    reply.setAttribute('aria-busy', 'false');
    button.disabled = false;
    if (!answer && !turn.closest('[hidden]')) reveal(turn);
  }
  for (const form of [ask, role]) {
    form.onsubmit = event => { event.preventDefault(); submit(form); };
  }
  get('#description').oninput = () => {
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
