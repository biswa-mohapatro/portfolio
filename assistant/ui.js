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
  const install = get('.install');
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

  // Local model is opt-in. Keyword retrieval remains available during installation.
  let previous, engine, ready = false, nextId = 0;
  const requests = new Map();
  const intro = get('.ask-intro p');
  const searchIntro = intro.textContent;
  function clearRequests() {
    for (const request of requests.values()) request.finish(null);
    requests.clear();
  }
  function fail(cancelled = false) {
    engine?.terminate();
    engine = null;
    ready = false;
    clearRequests();
    intro.textContent = searchIntro;
    status.textContent = cancelled ? 'Portfolio search' : 'AI unavailable · Search only';
    toggle.textContent = 'Enable AI chat';
    install.hidden = false;
    install.textContent = 'Enable on this device · 191 MB';
  }
  function load() {
    if (engine) return;
    try {
      options.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      toggle.textContent = 'Cancel';
      status.textContent = 'Loading AI · Search available';
      engine = new Worker('./assistant/engine.js', {type: 'module'});
      engine.onerror = () => fail();
      engine.onmessage = ({data}) => {
        if (data.failed) return fail();
        if (data.backend) {
          ready = true;
          intro.textContent = 'Ask about Biswajit’s work, then follow up on a project, a decision or a result. Each example links to its source.';
          status.textContent = data.cached ? 'AI ready · SmolLM2' : 'AI ready · This session only';
          toggle.textContent = 'Model info';
          get('#model-options p').textContent = 'MiniLM (' + data.backend + ') finds examples. SmolLM2 (WebAssembly) writes replies within a vocabulary of reviewed phrases. Portfolio excerpts are labelled separately. Closing clears the conversation.';
          install.hidden = true;
        } else if (data.progress) {
          status.textContent = data.progress < 100 ? 'Loading AI · ' + data.progress + '%' : 'Preparing models…';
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
    if (!ready || input.queries?.length === 0) return Promise.resolve(null);
    return new Promise(resolve => {
      const id = ++nextId;
      const timeout = setTimeout(() => fail(), 45000);
      requests.set(id, {
        onPartial,
        finish(value) { clearTimeout(timeout); resolve(value); }
      });
      engine.postMessage({id, ...input});
    });
  }
  toggle.onclick = () => {
    if (engine && !ready) return fail(true);
    options.hidden = !options.hidden;
    toggle.setAttribute('aria-expanded', String(!options.hidden));
  };
  install.onclick = load;
  if (!site || !window.Worker || !window.WebAssembly) {
    toggle.hidden = true;
    intro.textContent = 'Search Biswajit’s work, skills and experience. Each example links to its source.';
    status.textContent = site ? 'Local keyword search' : 'Local keyword search · AI needs HTTPS or localhost.';
  }
  async function restore() {
    if (toggle.hidden || engine) return;
    try {
      const cache = 'bm-portfolio-chat-12fd25f7-751bff37-ort1311';
      if (!await caches.has(cache)) return;
      const files = await (await caches.open(cache)).keys();
      if (files.length === 7 && dialog.open) load();
    } catch { /* Private browsing may disable Cache Storage. */ }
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
      restore();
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

  function example({fact, answer, topics, related}, isRole) {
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
    if (isRole && tags.length) item.append(node('div', tags.slice(0, 3).join(' · '), 'topics'));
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
      reply.append(edit, node('h3', 'Experience to explore'),
        node('p', 'These examples highlight selected topics from the role. Confirm specific requirements with Biswajit.', 'note'));
    } else if (question.hiring) {
      reply.append(node('p', 'I can show relevant projects and their results. The hiring decision is yours.', 'note'));
    } else if (question.overview) {
      reply.append(node('p', 'Here’s a quick introduction from the portfolio.', 'note'));
    }
  }

  function startReply(reply, question, results) {
    heading(reply, question, results);
    const main = example({...results[0], answer: ''}, question.role);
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

  function render(reply, question, results, answer, stream) {
    const card = result => example(result, question.role);
    if (!answer) heading(reply, question, results);
    if (!results.length) return;
    const limit = question.role ? 5 : (question.follow || (answer && results[1]?.related)) ? 1 : 2;
    if (answer) {
      const {main} = stream;
      main.classList.remove('streaming');
      main.querySelector('a').hidden = false;
      const trace = node('span', 'SmolLM2 · ' + answer.tokens + ' tokens · ' + (answer.ms / 1000).toFixed(1) + ' s', 'trace');
      trace.title = 'On-device generation with ' + answer.choices + ' model decisions within reviewed phrases';
      main.append(trace);
      if (question.role) {
        const discuss = node('button', 'Ask a follow-up', 'discuss');
        discuss.type = 'button';
        discuss.onclick = () => {
          if (ask.querySelector('[type=submit]').disabled) return;
          log.querySelector('.suggestion')?.remove();
          const turn = node('div', '', 'turn');
          const copy = example({...results[0], answer: answer.text}, false);
          copy.classList.add('generated');
          copy.append(trace.cloneNode(true));
          turn.append(node('div', 'From Role Explorer', 'trace'), copy);
          get('.ask-intro').hidden = true;
          log.append(turn);
          previous = {top: results[0], question: results[0].fact.title, answer: answer.text, used: answer.used};
          changeMode('ask');
          get('#question').focus();
        };
        main.append(discuss);
      }
    } else {
      reply.append(node('div', 'Portfolio excerpts', 'trace'));
    }
    results.slice(answer ? 1 : 0, limit).forEach(result => reply.append(card(result)));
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
      /^(?:and |so |what about |how about )?(?:tell me more|go on|more|show more|what else|explain|what was|what were|what did|what is|how |which |why |were |was |did |can you |any |the |what about |what happened|what results|what impact|tech stack|results|impact|details)/.test(question.q);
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
    const scores = await infer({queries: question.queries});
    if (!turn.isConnected || !dialog.open) return;
    let results = search(question, scores || []);
    // Resolve references to the current project. A named new topic, privacy
    // request or hiring question always takes precedence over chat history.
    const named = results.some(r => r.topics.some(t => !/^(?:impact|business impact|results|outcomes|savings|productivity|technology|stack|technical|team size|cost|costs|roi|pilot|accuracy|scale|latency|deployment|architecture|performance|model|hours|money|funding|experiments|adoption|forecast|time savings|saved|business value|leadership)$/.test(t)));
    const reference = /\b(it|that|there|those|this|its|these|that project|the project|the result|the outcome|the impact|the stack|the team)\b/.test(question.q);
    const follow = contextual && !question.scope && !question.applications && (!named || (reference && results[0]?.fact === last.top.fact)) && (reference || /^(?:tell me more|go on|more|show more|what else|any more|what results|what impact|how much|how many|tech stack|and the|results|impact|details)/.test(question.q) || window.portfolioChat.aspect(question.q));
    if (follow) {
      results = [last.top];
      question.follow = true;
    }
    let answer, spec, stream;
    if (ready && results.length && !question.hiring && !question.stop) {
      spec = window.portfolioChat.draft(question, results, last, follow);
      if (spec) {
        stream = startReply(reply, question, results);
        if (!turn.closest('[hidden]')) reveal(turn);
        answer = await infer({draft: spec.draft}, stream.update);
        if (answer) await stream.complete(answer.text);
        if (!turn.isConnected || !dialog.open) return;
      }
    }
    if (follow && !spec && ready) {
      reply.replaceChildren(node('p', 'The linked portfolio entry has more context on this work.'));
      reply.append(example(last.top, false));
      contact(reply);
    } else render(reply, question, results, answer, stream);
    if (!isRole) {
      previous = results.length && !question.hiring && !results[0].related ?
        {question: text, top: results[0], answer: answer?.text || results[0].answer, used: answer ? [...spec.used, ...answer.used] : []} : null;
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
    if (!stream && !turn.closest('[hidden]')) reveal(turn);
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
