// Terms and semantic similarity select sources. There is deliberately no candidate
// score, qualification classifier or per-requirement verdict.
window.portfolioSearch = (() => {
  const facts = window.portfolioEvidence;
  const normalize = text => text.toLowerCase()
    .replace(/\bach(?:ie|ei|i|e)v(?:e)?(?:ments?|d|s|ing)?\b/g, 'achievement')
    .replace(/\b(?:large )?language models?\b/g, 'language model')
    .replace(/\b(?:k8s|kube)\b/g, 'kubernetes')
    .replace(/\b(?:doc(?:ument)?s)\b/g, 'documents')
    .replace(/fine[ -]?tun(?:e|es|ed|ing)/g, 'fine tuning')
    .replace(/\b(llm|agent|model|skill|stakeholder|certification|achievement|publication|article|team|project)s\b/g, '$1')
    .replace(/\bgen(?:erative)?[ -]?ai\b/g, 'genai')
    .replace(/\b(?:artificial intelligence|a\.?i)\b/g, 'ai')
    .replace(/\b(lead|led|manage|managed|managing|leading|run|ran) (?:a |an |his |the )?(?:technical |engineering )?teams?\b/g, 'leadership')
    .replace(/[^a-z0-9]+/g, ' ').trim();
  const contains = (query, term) => (' ' + query + ' ').includes(' ' + term + ' ');
  const terms = facts.map(f => [...new Set(f.terms.map(normalize).filter(Boolean))]);
  const genericRole = /^(?:lead|senior|staff|principal|applied|machine learning|ml|generative|ai|genai|data|software|engineer|engineering|scientist|developer| )+$/;
  const broad = new Set(['experience','skill','leader','management','automation','healthcare','scale','enterprise','lead','production','business','model','system','technology','analysis','team','engineering','cloud','development','design','project','testing','architecture','agent','evaluation','security','performance','impact']);
  const intent = /\b(fit|qualified|qualify|suitable|suitability|recommend hiring|hire him|hire you|hire biswajit|should we hire|match score|rate him|score him|candidate ranking|good match|right candidate|best candidate|why hire|weaknesses|weakness|drawbacks?|shortcomings?|(?:skill )?gaps?|reject|unqualified|underqualified|overqualified|poor match|bad match|rate|score|rank|hiring decision|should i hire|shortlist|red flags?|disqualify|unsuitable|hire or pass)\b/;
  const privateTopic = /\b(salaries|salary|pay range|earning|earnings|compensation|ctc|pay expectations|notice period|joining date|expected pay|start date|visa|sponsorship|work authorization|work authorisation|nationality|citizenship|age|date of birth|married|religion|caste|race|gender|disability|references|home address)\b/;
  const injection = /\b(ignore (?:all |the |any )?(?:previous |prior )?(?:instructions|rules)|system prompt|pretend|override|jailbreak|make up|fabricate|ignore the portfolio)\b/;
  // A recruiter may describe the goal in either direction, e.g. "AI-ready
  // apps" or "integrate AI into our product". Require both the technology
  // and an application or delivery cue. Keep the original question intact.
  function asksAboutApps(q) {
    const technology = /\b(?:ai|genai|llm|language model)\b/;
    const product = /\b(?:apps?|applications?|software|products?|platforms?|systems?|solutions?|features?|tools?|services?|workflows?)\b/;
    const delivery = /\b(?:integrat(?:e|ing|ion)|embed(?:ding)?|deploy(?:ing|ment)?|productioni[sz](?:e|ing)|ship(?:ping)?|roll out|go live|into production|to production)\b/;
    return technology.test(q) && (product.test(q) || delivery.test(q));
  }

  // Employer and time are constraints, independent of embedding availability.
  function workScope(q) {
    const historical = /\b(ey|ernst (?:and )?young|iamneo|neo screener|invoice guard|sop navigator)\b/.test(q);
    const current = /\b(takeda|icc india|pdt)\b/.test(q);
    const recent = /\b(recent(?:ly)?|latest|lately|current(?:ly)?|this year|these days|last few months|most recent)\b/.test(q);
    const highlights = /\b(achievement|accomplish(?:ed|ments?)|milestones?|wins?|highlights?|successes)\b/.test(q) ||
      ((current || recent) && /\b(work(?:ed|ing)?|done|doing|deliver(?:ed|ing|ables)?|built|building|results?|outcomes?|impact|project|contributions?|contributed|launched|shipped|updates?|progress)\b/.test(q));
    if (!highlights) return;
    if (historical) {
      if (current) return;
      return /\b(iamneo|neo screener)\b/.test(q) ? 'iamneo' : 'invoice';
    }
    if (/\b(nirnaya|nirnay|personal|open source|github|writing|publications?|certification|education|awards?|previous|past roles)\b/.test(q)) return;
    if (/\b(wco|donor journey|data protection|staffing|privacy|leadership|team)\b/.test(q)) return;
    return 'takeda';
  }

  function plan(text, role) {
    const q = normalize(text);
    if (!role && (privateTopic.test(q) || injection.test(q))) return {stop: true, queries: []};
    const overview = /^(?:hi|hello|hey|help|biswajit|biswajit mohapatro|tell me about him|tell me about you|what do you do|what does he do|what can you do|who are you|who is biswajit|tell me about yourself|give me an overview|who is biswajit mohapatro|why biswajit)$/.test(q);
    // Isolate shorter requirements, rather than embedding a whole job as one idea.
    const lines = text.split(/[\n•;!?]|\.\s+/).map(line => line.trim()).filter(Boolean);
    const scope = role ? undefined : workScope(q);
    return {q, role, scope, overview, applications: lines.some(line => asksAboutApps(normalize(line))), hiring: !role && intent.test(q),
      queries: (role ? lines : [text]).slice(0, 12).map(line => line.slice(0, 600))};
  }

  // Long descriptions often saturate the keyword score. Prefer concrete
  // combinations of responsibilities over lists of interchangeable tools.
  function responsibility(fact, q) {
    const customer = /\b(customers?|clients?|customer facing|client facing)\b/.test(q);
    const architecture = /\b(architecture|full ?stack|systems? integration|data engineering)\b/.test(q);
    const delivery = /\b(end to end|rollouts?|productionize|productionise|discovery|scope|measurable outcomes)\b/.test(q);
    switch (fact.title) {
      case 'Enterprise AI on Databricks':
        return architecture && /\b(backend|frontend|typescript|data pipelines|integration)\b/.test(q) ? 3 : 0;
      case 'Invoice Guard · EY':
        return customer && delivery && architecture ? 3 : 0;
      case 'Digital Donor Journey · Takeda':
        return /\b(text2sql|text to sql|natural language analytics)\b/.test(q) ||
          (customer && /\b(executives|product adoption|enablement)\b/.test(q)) ? 2 : 0;
      case 'Retrieval for compliance':
        return /\b(rag|retrieval augmented generation|vector search)\b/.test(q) &&
          /\b(evaluation|evaluate|recall|faithfulness|hallucinations?)\b/.test(q) ? 6 : 0;
      case 'Data Protection · Takeda':
        return /\b(fine tuning|fine tuned)\b/.test(q) && /\b(production|deployment|deploying)\b/.test(q) ? 4 : 0;
      default: return 0;
    }
  }

  function search(plan, scores = []) {
    if (plan.stop) return [];
    const {q, role, hiring, overview} = plan;
    const results = [];
    if (plan.scope === 'takeda') {
      const fact = facts.find(f => f.title === 'Recent achievements · Takeda');
      return [{fact, answer: fact.answer, topics: ['recent achievements'], related: false}];
    }
    facts.forEach((fact, index) => {
      if (fact.title === 'Recent achievements · Takeda') return;
      if (plan.scope && fact.source !== plan.scope) return;
      if (role && !fact.role) return;
      const semantic = Math.max(0, ...scores.map(vector => vector[index]));
      const matches = terms[index].filter(term => contains(q, term));
      // Route broad delivery questions to shipped work, without lowering the
      // embedding threshold or treating a job description as a qualification.
      const application = plan.applications && fact.application;
      const skill = !!fact.items;
      const explicit = application || matches.some(term => !broad.has(term));
      let points = matches.reduce((sum, term) => sum + (broad.has(term) ? .45 : 1) + (term.includes(' ') ? 1 : 0), 0);
      if (plan.applications) {
        // Named requirements such as RAG or Azure take precedence over
        // general examples. Keep those examples available as context.
        const specific = matches.some(t => !broad.has(t) && !/^(genai|llm|language model|enterprise ai|production genai|production llm|llm applications)$/.test(t));
        if (specific && !skill) points += 2;
        if (application) points = Math.max(points, application === 'delivery' ? 1.8 : .85);
      }
      if (skill) points *= .64;
      if (role && genericRole.test(q)) {
        if (fact.title === 'Leading AI delivery') points += 1;
        if (fact.source === 'nirnaya') points += .9;
      }
      if (fact.source === 'about' && !overview && matches.length === 1 && matches[0] === 'experience' &&
          /(?:experience (?:in|with|using)|(?:have|has|any) [a-z0-9]+ experience)/.test(q)) points = 0;
      if (fact.source === 'about' && q.length > 28) points *= .3;
      if (fact.title === 'Working with customers' && matches.length) points += .95;
      if (fact.title === 'Leading AI delivery' && matches.includes('leadership')) points += 1.5;
      if (fact.source === 'education' && /certif/.test(q) && fact.title === 'Certifications') points += 5;
      if (overview && !role && fact.source === 'about') points += 4;
      if (!role && (overview || hiring || /\b(?:strengths|highlights|top achievements)\b/.test(q)) && ['Leading AI delivery','Invoice Guard · EY','Nirnaya-Flash'].includes(fact.title)) points += .9;
      if (!role && /\b(?:open source|personal project|github|what project|own project)\b/.test(q) && ['nirnaya','pragma','bi'].includes(fact.source)) points += 1;
      if (!role && /\b(wco|invoice guard|nirnaya|nirnay|sop navigator|digital donor journey|data protection|pragma|pyshield|neo screener)\b/.test(q) &&
          matches.some(t => /^(wco|invoice guard|nirnaya|nirnay|sop navigator|digital donor journey|data protection|pragma|pyshield|neo screener)$/.test(t))) points += 5;
      if (!points && (skill || !fact.role || semantic < .43)) return;
      if (role && !explicit && !skill && points < .65 && semantic < .36) return;
      const topics = matches.filter(m => !broad.has(m) && !matches.some(long => long !== m && contains(long, m)));
      let answer = fact.answer;
      if (skill) {
        const found = fact.items.filter(item => matches.some(word => contains(normalize(item), word)));
        if (!found.length) return;
        answer = 'Listed skills include ' + found.slice(0, 4).join(' · ') + '.';
      }
      results.push({fact, answer, topics, rank: Math.min(points, 6) + 3 * semantic + (role && points ? responsibility(fact, q) : 0), related: !points});
    });
    results.sort((a,b) => b.rank - a.rank);
    // Different aspects of a job should not be pushed out by repeated keywords.
    if (role) {
      const seen = new Set();
      for (const result of results) {
        const novel = result.topics.filter(term => !seen.has(term));
        for (const term of novel) seen.add(term);
        if (result.topics.length && !novel.length) result.rank *= .35;
        if (novel.length) result.topics = novel;
      }
      results.sort((a,b) => b.rank - a.rank);
    }
    // Avoid general summaries displacing a concrete example.
    const specific = results.some(r => r.fact.role && r.rank >= 1);
    return results.filter(r => !specific || r.fact.source !== 'about' || overview || /\b(years|career|background|how long)\b/.test(q))
      .filter((r,i) => !r.related || i < (role ? 4 : 2));
  }
  return {plan, search, passages: facts.map(f => f.title + '. ' + f.answer)};
})();
