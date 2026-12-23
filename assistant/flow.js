// One bounded workflow for both entry points. Only published labels and
// evidence go to the view. The model cannot issue commands or add sources.
window.portfolioFlow = (() => {
  const {plan, continuation, search, normalize} = window.portfolioSearch;
  const {draft, labels} = window.portfolioChat;

  // Use canonical skill names from the page. Do not echo chunks of a
  // recruiter's text into the progress display or the response vocabulary.
  const skills = new Map(window.portfolioEvidence.filter(f => f.items)
    .flatMap(f => f.terms.map(t => [normalize(t),t])));

  function interpret(text, role, last) {
    const question = plan(text, role);
    const follow = continuation(question, last);
    question.follow = follow;
    if (question.stop) return {question, focus:'Outside the published portfolio', queries:[]};

    const focus = question.facets.map(key => labels[key]);
    const context = follow ? ['Follow-up on ' + last.top.fact.title] :
      [...question.named.map(p => p.name), ...question.orgs];
    if (!focus.length || !context.length) {
      for (const key of question.targets) {
        const title = window.portfolioEvidence.find(f => f.key === key)?.title;
        if (title) context.push(title);
      }
    }
    if (question.hiring) context.unshift('Relevant experience');
    const input = ' ' + question.q + ' ';
    const requested = [...skills.keys()].filter(term => input.includes(' ' + term + ' '))
      .sort((a,b) => input.indexOf(' '+a+' ') - input.indexOf(' '+b+' '));
    const topics = [...new Set([...context, ...requested.slice(0,4).map(key => skills.get(key)), ...focus])];
    if (role && topics.length > 6) topics.length = 6;
    // A resolved follow-up already has a source. Searching the entire index
    // again would add latency and could switch employers mid-conversation.
    return {question, focus:topics.join(' · ') || (role ? 'Role responsibilities' : 'Portfolio experience'),
      queries:follow ? [] : question.queries};
  }

  function retrieve(question, last, scores) {
    const rows = question.follow ? [{...last.top, shared:undefined}] : search(question, scores);
    return rows.map(row => {
      const spec = draft(question, [row], last, question.follow);
      const answer = spec.draft.sentences.map(([line]) => line.slots[0].split('|')[0]).join('');
      return {...row, spec, label:spec.label, unknown:spec.unknown, answer};
    });
  }

  // The decoder must account for every selected claim, in order, including
  // any pilot scope or other prerequisites attached by the evidence layer.
  function grounded(spec, part) {
    if (typeof part?.text !== 'string' || !part.choices || part.used?.length !== spec.claims.length ||
        !spec.claims.every((claim,i) => part.used[i] === claim.id)) return false;
    // Check the text as well as the IDs. A shared prefix can lead to more
    // than one valid phrase, so keep all matching offsets for the next slot.
    let offsets = new Set([0]);
    for (const [i,sentence] of spec.draft.sentences.entries()) {
      const next = new Set();
      for (const {key,slots} of sentence) {
        if (key !== part.used[i]) continue;
        let positions = [...offsets];
        for (const slot of slots) {
          positions = positions.flatMap(pos => slot.split('|').filter(text =>
            part.text.startsWith(text,pos)).map(text => pos + text.length));
        }
        positions.forEach(pos => next.add(pos));
      }
      offsets = next;
    }
    return offsets.has(part.text.length);
  }

  async function run({text, role, last, signal, embed, generate, update, canWrite = () => true}) {
    const state = {phase:'interpret', role, answers:[], results:[]};
    update(state);
    const {question, focus, queries} = interpret(text,role,last);
    Object.assign(state, {question, focus});
    if (!question.stop) {
      state.phase = 'retrieve';
      update(state);
      const scores = queries.length ? await embed(queries) : null;
      if (signal.aborted) return;
      state.method = question.follow ? 'context' : scores ? 'semantic' : 'keywords';
      state.results = retrieve(question,last,scores || []);
    }

    const {results, answers} = state;
    // A stopped request or a lack of supporting evidence gets a handoff.
    // Never ask the decoder to improvise missing details.
    state.limit = Math.min(results.length, role ? 3 : 1);
    if (state.limit && state.method !== 'keywords') {
      state.phase = 'compose';
      for (const row of results.slice(0, state.limit)) {
        if (signal.aborted) return;
        if (!canWrite(answers.length)) break;
        update(state);
        const part = await generate(row, question, answers.length);
        if (signal.aborted) return;
        if (!grounded(row.spec,part)) break;
        answers.push(part);
      }
    }
    state.phase = 'done';
    update(state);
    return state;
  }
  return {run, grounded};
})();
