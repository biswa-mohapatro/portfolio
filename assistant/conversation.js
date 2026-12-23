// Both AI and fallback paths use the same selection. Query and JD terms
// describe the desired facets, never add facts to the answer.
window.portfolioChat = (() => {
  const {includeContext} = window.portfolioProjects;
  const {normalize,facets} = window.portfolioSearch;
  const labels = {
    problem:'Problem discovery', stakeholders:'Working with stakeholders',
    ownership:'Delivery ownership', architecture:'System design',
    deployment:'Deployment', outcomes:'Results', measurement:'Measurement'
  };
  const prompts = {
    problem:'What problem did it solve?', stakeholders:'Who used it?',
    ownership:'What did he personally own?', architecture:'How did it work?',
    deployment:'How was it deployed?', outcomes:'What was the impact?',
    measurement:'How were the results measured?'
  };

  function select(result, question, used, follow) {
    const {fact, answer} = result;
    const {role,q} = question;
    if (!fact.claims) {
      const fields = fact.items ? {skills: answer} : fact.fields;
      const keys = Object.keys(fields).filter(key => {
        if (key === 'position') return /current|position|job title/.test(q);
        if (key === 'history') return !/current|now|when did.*start|job title/.test(q) || /previous|ey|iamneo/.test(q);
        return !(fact.key === 'about' && key !== 'intro' && /years|tenure|industries/.test(q));
      });
      return {label:fact.title, claims:keys.map(id => ({id,text:fields[id]}))};
    }

    const requested = question.facets || facets(q);
    const want = key => requested.includes(key);
    const more = follow && /^(tell me more|more|go on|what else|show more)/.test(q);
    const weight = c => {
      const explicit = c.terms.filter(t => (' '+q+' ').includes(' '+normalize(t)+' ')).length;
      const relevance = follow ? 0 : result.weights?.get(c.id) || 0;
      const outcome = c.facets.includes('outcomes');
      let bonus = 0;
      if (outcome && c.status) bonus += 1;
      if (outcome && c.measure) bonus += c.measure === 'financial' ? 3 : 1;
      if (c.status === 'measured' && want('measurement')) bonus += 1;
      if (c.status === 'adoption' && /adoption|usage|users|scale|apps/.test(q)) bonus += 3;
      if (c.status === 'forecast' && want('measurement')) bonus += 1;
      if (c.facets.includes('deployment') && /deployed|hosted|infrastructure|cloud/.test(q) && /deploy|host|cloud/i.test(c.text)) bonus += 3;
      return explicit * 3 + relevance + bonus + c.facets.filter(want).length;
    };
    const ranked = [...fact.claims].sort((a,b) => weight(b) - weight(a));
    const selected = new Set();
    const take = c => { if (c) selected.add(c); };
    const pick = key => {
      const pool = ranked.filter(c => c.facets.includes(key));
      if (key === 'outcomes' && (role || !/\b(hours|time|volume|how many|adoption|scale|accuracy|latency|confidence|productivity)\b/.test(q))) {
        const financial = pool.find(c => c.measure === 'financial');
        if (financial) return take(financial);
      }
      const exact = key === 'stakeholders' && /approv|fund|buy in|sponsor/.test(q) ? pool.find(c => /fund|approv|authori|validat/i.test(c.text)) :
        key === 'ownership' && /own|personal/.test(q) ? pool.find(c => /Biswajit (?:led|leads|now leads|built|trained)/.test(c.text)) : null;
      take(exact || pool[0]);
    };
    const domain = ranked.filter(c => c.terms.some(t => (' '+q+' ').includes(' '+normalize(t)+' ')));
    const missing = requested.filter(k => !fact.relations[k].length);
    const focused = requested.length > 0 || domain.length > 0;
    if (more && ranked.some(c => !used.includes(c.id))) {
      ranked.filter(c => !used.includes(c.id)).slice(0,2).forEach(take);
    } else if (role) {
      // Cover the strongest matched responsibility, an implementation decision
      // and an outcome. A JD with many unrelated requirements stays concise.
      const customer = want('stakeholders') && /customer|discovery|forward deployed|fde|executive|buy in/.test(q);
      if (customer) pick('stakeholders');
      const implementation = ranked.filter(c =>
        (want('architecture') && c.facets.includes('architecture')) ||
        (want('deployment') && c.facets.includes('deployment')));
      const priority = domain.find(c => !c.facets.includes('outcomes'));
      // In a broad posting, one focused decision plus a result is more useful
      // than repeating the entire implementation for every example.
      if (question.queries.length > 3 && customer && implementation.length) {
        const design = /architecture|system design|databricks|text2sql/.test(q) &&
          implementation.find(c => c.facets.includes('architecture'));
        take(design || implementation[0]);
      } else {
        take(priority || ranked[0]);
        if (want('architecture') || want('deployment')) pick('architecture');
        if (want('deployment') && selected.size < 3) pick('deployment');
      }
      if (!selected.size) take(ranked[0]);
      pick('outcomes');
      if (fact.stage === 'released' && want('measurement')) pick('measurement');
    } else {
      if (!focused) {
        pick('ownership');
        pick('architecture');
        pick('outcomes');
      }
      for (const key of requested) pick(key);
      if (domain.length) take(domain[0]);
      if (question.applications && !question.named?.length) pick('architecture');
      if (result.shared) take(ranked.find(c => result.shared.some(t => (' '+normalize(c.text)+' ').includes(' '+t+' '))));
      if (want('architecture') && (want('deployment') || /production|build|built|api/.test(q))) pick('ownership');
      if (want('measurement') && fact.stage === 'pilot') pick('deployment');
      if (want('measurement') && !want('outcomes')) pick('outcomes');
      if (want('outcomes') || want('measurement')) {
        // A financial result and a second operational measure may describe
        // the same rollout. Preserve both for a broad impact question.
        if (!/accuracy|latency|p95|adoption|how many|hours|coverage/.test(q)) {
          const measures = ranked.filter(c => c.measure);
          measures.slice(0,2).forEach(take);
        }
      }
      if (!follow && !question.named?.length) {
        if (fact.stage === 'production' && (question.applications || /customer|forward deployed|fde|impact|buy in|poc/.test(q))) {
          pick('ownership');
          pick('outcomes');
        }
      }
      if (want('architecture') && /stack|architecture|api|production|deployed/.test(q)) pick('deployment');
      if (!follow && (selected.size < 2 || question.applications || /poc|funding|buy in|skeptical/.test(q))) pick('outcomes');
      if (want('outcomes') && want('architecture') && fact.stage === 'production') pick('deployment');
      if (!follow && selected.size < 2) pick('ownership');
    }
    if (!selected.size) take(ranked[0]);
    if (role && fact.stage === 'released' && /training|evaluation|accuracy/.test(q)) {
      const evaluation = ranked.find(c => c.measure === 'accuracy');
      take(evaluation);
    }
    const ordered = [...selected].sort((a,b) => {
      const priority = c => c.status && c.facets.includes('outcomes') ? 3 :
        c.facets.includes('problem') ? 0 : c.facets.includes('deployment') ? 2 : 1;
      return priority(a) - priority(b);
    });
    const claims = includeContext(fact,ordered);
    const focus = requested.filter(k => claims.some(c => c.facets.includes(k)));
    const matched = ranked.find(c => c.focus && selected.has(c));
    const label = matched?.focus || labels[focus[0] || claims[0].facets[0]] || fact.title;
    const unknown = !role && !more && (follow || question.named?.length || missing.includes('deployment')) && missing.length ?
      'Please confirm ' + missing.map(k => ({problem:'the original problem',stakeholders:'the stakeholders',
        ownership:'individual responsibilities',architecture:'the architecture',deployment:'deployment details',
        outcomes:'the results',measurement:'how results were measured'})[k]).join(' and ') + ' with Biswajit.' : '';
    return {label,claims,unknown};
  }

  // Allow the decoder to vary phrasing without breaking up numeric claims.
  // Alternatives only apply while the corresponding words exist on the page.
  const alternatives = [
    ['worked directly with','partnered with'], ['leads three engineers','leads a team of three engineers'],
    ['built','developed'], ['reached','achieved'], ['forecasts','projects'],
    ['screens for','checks for'], ['led discussions','led conversations'],
    ['worked alongside','worked with'], ['test datasets','evaluation datasets'],
    ['secured','won'], ['in annual savings','in savings each year'],
    ['retrieval assistant','retrieval tool'], ['in annual overpayments','in overpayments each year'],
    ['monthly manual review','manual review each month']
  ];

  function wording(line, key, index, named) {
    let clean = line.replace(/\|/g, '·');
    clean = clean.replace(/\bBiswajit\b/g, (_,pos) => {
      if (!named) { named = true; return 'Biswajit'; }
      return pos === 0 || /[.!?] $/.test(line.slice(0,pos)) ? 'He' : 'he';
    });
    const variations = new Set([clean]);
    if (/\bBiswajit\b/.test(clean)) variations.add(clean.replace('Biswajit','Biswajit Mohapatro'));
    for (const [a,b] of alternatives) {
      const re = new RegExp('\\b' + a + '\\b');
      if (re.test(clean)) variations.add(clean.replace(re,b));
    }
    const prefix = index ? ' ' : '';
    return [{key, slots: [Array.from(variations, text => prefix + text).join('|')]}];
  }

  function draft(question, results, previous, follow) {
    const result = results[0];
    const {fact, topics = []} = result;
    const used = follow ? previous.used || [] : [];
    const {label,claims,unknown} = select(result, question, used, follow);
    const sentences = claims.map(({text,id,status},i) => {
      const options = wording(text,id,i,claims.slice(0,i).some(c => c.text.includes('Biswajit')));
      // Keep supporting figures verbatim once the model can phrase the lead.
      // This also saves a full context pass to choose a synonym in a KPI.
      if (i && status && claims.slice(0,i).some(c => !c.status)) {
        options[0].slots[0] = options[0].slots[0].split('|')[0];
      }
      return options;
    });
    if (sentences.every(([pattern]) => !pattern.slots[0].includes('|'))) {
      const first = sentences[0][0];
      first.slots[0] += '|From the portfolio — ' + first.slots[0];
    }
    const prompt = question.role ?
      'Show ' + [label, ...topics.slice(0,3)].join(', ') + '.' : question.q;
    const evidence = [fact.title, fact.stage, ...claims.map(c =>
      c.status ? '[' + c.status + '] ' + c.text : c.text)].filter(Boolean).join('\n');
    return {label, used, unknown, claims, draft: {
      question: prompt, previous: follow ? {question: previous.question, subject: fact.title} : null,
      evidence, sentences
    }};
  }

  function suggest({top, used}) {
    if (!top.fact.relations) return;
    const key = Object.keys(prompts).find(k => top.fact.relations[k].length && top.fact.relations[k].every(c => !used.includes(c.id)));
    return prompts[key];
  }
  return {draft, suggest, labels};
})();
