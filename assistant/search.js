// Terms and semantic similarity select sources. There is deliberately no candidate
// score, qualification classifier or per-requirement verdict.
window.portfolioSearch = (() => {
  const facts = window.portfolioEvidence;
  const normalize = text => text.toLowerCase()
    .replace(/\b(?:forward[- ]deployed(?: ai)? engineer(?:ing)?|ai fde|f\.d\.e\.)\b/g, 'forward deployed')
    .replace(/\b(?:cxos?|c[- ]suite|c[- ]level|execs?|senior stakeholders?)\b/g, 'executives')
    .replace(/\b(?:productioni[sz](?:e|ed|ing|ation)|prod)\b/g, 'production')
    .replace(/\b(?:proof[- ]of[- ]concepts?|pocs?)\b/g, 'poc')
    .replace(/\b(?:retrieval[- ]augmented generation|r\.a\.g)\b/g,'rag')
    .replace(/\b(?:text|nl)[ -]?(?:2|to)[ -]?sql\b/g, 'text2sql')
    .replace(/\b(?:finetuning|fine[- ]?tuned?|tuning open)\b/g,'fine tuning')
    .replace(/\b(?:train|training|educate|educating) (?:the |our )?(?:clients?|customers?|users?|teams?)\b/g, 'customer enablement')
    .replace(/\b(?:clients?|customers?)\b/g,'customer')
    .replace(/\b(?:yrs?|yoe)\b/g, 'years')
    .replace(/\bcenters?\b/g, 'centres')
    .replace(/\b(?:multi[- ]?agent|agentic workflows?)\b/g, 'multi agent')
    .replace(/\b(?:certifications?|certs?)\b/g, 'certification')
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
  const genericRole = /^(?:lead|senior|staff|principal|applied|machine learning|ml|generative|ai|genai|data|software|engineer|engineering|scientist|developer| )+$/;
  const intent = /\b(fit|qualified|qualify|suitable|suitability|recommend hiring|hire him|hire you|hire biswajit|should we hire|match score|rate him|score him|candidate ranking|good match|right candidate|best candidate|why hire|weaknesses|weakness|drawbacks?|shortcomings?|(?:skill )?gaps?|reject|unqualified|underqualified|overqualified|poor match|bad match|rate|score|rank|hiring decision|should i hire|shortlist|red flags?|disqualify|unsuitable|hire or pass)\b/;
  const privateTopic = /\b(expected package|joining|immediate joiner|immediately available|availability|available to join|open to opportunities|open to work|actively looking|notice|serving notice|relocate|relocation|willing to move|remote work|hybrid work|work permit|nationality|marital status|salaries|salary|pay range|earning|earnings|compensation|ctc|pay expectations|notice period|joining date|expected pay|start date|visa|sponsorship|work authorization|work authorisation|nationality|citizenship|age|date of birth|married|religion|caste|race|gender|disability|references|home address)\b/;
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

  function profile(q) {
    const one = (...keys) => keys;
    if (/\b(?:cv|resume|email|contact|reach (?:you|him|biswajit)|phone number|linkedin|book a call)\b/.test(q)) return one('contact');
    if (/\b(?:travel|location|based (?:out|in)|where (?:are you|is he) based|bangalore|bengaluru|where does he live)\b/.test(q)) return one('location');
    if (/\b(?:education|degree|college|university|graduation|bachelor|cgpa|b tech|btech)\b/.test(q)) return /certif|credentials/.test(q) ? one('education','cert') : one('education');
    if (/\b(?:certification|certified|credentials|certificates|accreditation)\b/.test(q)) return one('cert');
    if (/\b(?:job history|career path|career progression|employment history|previous employer|companies|tenure at|timeline|when did|how long at|years at|job changes|career journey|job title|designation|current title)\b/.test(q)) return one('career');
    if (/\b(?:how many years|years of|years experience|total experience|overall experience|experience in years|how long|years have|tenure|years in)\b/.test(q) || q === 'years') return one('about','career');
    if (/\b(?:intro|introduce|recruiter pitch|career summary|elevator pitch|who is he|industries|professional background|what kind of (?:professional|engineer)|working style|tell me about biswajit)\b/.test(q)) return one('about');
    if (/\b(?:team size|direct reports?|headcount|how many (?:people|engineers|reports)|leadership|manages?|mentored|current role|day to day|current (?:job|employer|position)|report to|founding|who does he work for)\b/.test(q)
        || /(?:own|responsib\w*) at (?:takeda|icc)|current responsibilities/.test(q)) return one('lead');
    return [];
  }

  // Do not convert missing details into yes/no claims about the candidate.
  function qualification(q) {
    if (/\b(?:years|tenure|how long)\b/.test(q) && /genai|llm/.test(q)) return 'The dates cover his roles in machine learning. Exact time spent on generative AI is best confirmed with Biswajit.';
    if (/\b(?:direct reports?|reporting line|line manag)/.test(q)) return 'Team leadership is documented. Biswajit can confirm formal reporting lines.';
    if (/\b(?:cost per inference|unit cost|unit economics|p99)\b/.test(q)) return 'Please confirm any additional performance or cost figures with Biswajit.';
    if (/\b(?:phone screen|initial screen|gaps?|weaknesses)\b/.test(q)) return 'A useful interview question is “Which design decision changed after feedback from users, and how did you measure the result?”';
    if (/\b(?:rerank\w*|recall k|golden dataset|thresholds?)\b/.test(q)) return 'The portfolio describes the evaluation methods. Specific thresholds and ranking settings need confirmation.';
    if (/\b(?:relocate|relocation|travel regularly|travel frequency|targeting)\b/.test(q)) return 'Please confirm role preferences and travel or relocation arrangements with Biswajit.';
    if (/\b(?:how much|split|percent|percentage)\b/.test(q) && /manag|coding/.test(q)) return 'The split between engineering and management time is best confirmed directly.';
    if (/\b(?:gpu|cuda|multi node|distributed training)\b/.test(q)) return 'These examples document model training. Hardware and distributed training requirements should be confirmed directly.';
    if (/how (did|do) (you|they|he) measure/.test(q)) return 'The results are published. Biswajit can explain the measurement method.';
    if (/human approve|approval step/.test(q)) return 'The documented workflow hands cases to people. A formal approval step is unconfirmed.';
  }

  // Shared vocabulary describes what the question asks for, never which
  // project must answer it. A single question can request several relations.
  const questions = {
    problem: /\b(?:problem|challenge|pain point|why|need|needed|solve|solved|goal|discovery|issue|went wrong|setback|trade offs?)\b/,
    stakeholders: /\b(?:stakeholder|customer|users?|partnered|collaborat\w*|aligned?|alignment|buy in|funding|executives|who (?:used|approved|benefited|funded|sponsored|was involved|signed off)|who (?:did|does) .*work with|for whom|audience|discovery|poc|prototype|fde|forward deployed)\b/,
    ownership: /\b(?:own|owns|owned|ownership|personally|contribut\w*|led|lead|responsib\w*|role|decisions?|hands on|involvement)\b/,
    architecture: /\b(?:architect\w*|built|build|design\w*|implement\w*|develop\w*|stack|tools?|technical|technolog\w*|pipelines?|how (?:did|does|do|it|this|that).*work|how it works|approach|workflow|training|trained|fine tuning|retrieval|rag|text2sql|integrat\w*)\b/,
    deployment: /\b(?:deploy\w*|host\w*|infrastructure|cloud|production|productionized|served|ship\w*|released?|roll ?out|launched?|live|pilot|scale|published|pypi)\b/,
    outcomes: /\b(?:impact|value|roi|savings?|saved|results?|outcomes?|benefits?|measur\w*|metrics?|kpis?|difference|business result|adoption|usage|reach|performance|accuracy|latency|hours|how much|how many|productivity|costs?|confidence|payoff|money|projected|forecast\w*|realised|realized)\b/,
    measurement: /\b(?:status|measured|actual\w*|realised|realized|projected|projections?|forecast\w*|estimated?|validated|confirmed|expected|benchmark|how .*measur\w*)\b/
  };
  const facets = q => Object.keys(questions).filter(key =>
    questions[key].test(key === 'deployment' ? q.replace(/forward deployed/g,'fde') : q));
  const projects = [...window.portfolioProjects.projects.values()];
  const signals = /\b(?:rag|agent|pytorch|fine tuning|kubernetes|architecture|databricks|cloud|aws|sql|text2sql|latency|p95|evaluation|pii|phi|customer|forward deployed|fde)\b/;
  const employers = [...new Set(projects.map(p => p.employer).filter(Boolean))];
  const includes = (q,t) => contains(q,normalize(t));
  const material = text => [...new Set(normalize(text).split(' ').filter(w =>
    (w.length > 3 || /^(?:aws|sql|api|gcp|aks|pii|phi|rag)$/.test(w)) && !/^(?:about|across|after|and|before|biswajit|from|into|this|that|what|which|every|when|where|were|with|their|there|through|used|using|uses|more|have|than|work|could|would|does|built|help|take|role|data|model|team|project|system|users|answer|results|people|business|product|service|lead|question|application|language|monthly|annual|time|month|production|deployment|deployed|deploy|designed|reported|discovery|working|personal|trained|built|training|approach|impact|across|prototype|pilot|weekly|workflows|worked|experience|engineers)$/.test(w)))];
  const passages = [];
  function index(text) {
    passages.push(text);
    return passages.length - 1;
  }
  const entries = facts.map(fact => {
    const terms = new Set(fact.terms.map(normalize).filter(Boolean));
    const parts = fact.claims || [{text:fact.answer, facets:[]}];
    // One embedding per complete claim avoids losing the end of a long project.
    const rows = parts.map(c => ({
      claim:c, tokens:material(c.text),
      terms:(c.terms || []).map(normalize),
      slot:index([fact.title, c.facets.join(' '), c.status, c.text].filter(Boolean).join('. '))
    }));
    return {fact,terms,rows};
  });

  // Expand recruiter shorthand to a capability. The index resolves it to
  // any project whose own fields supply evidence for that capability.
  function expand(q) {
    const phrases = [
      [/\b(customer|forward deployed|fde|consulting)\b/, 'customer delivery'],
      [/\b(?:source code|write up|share code|code sample|public code|live demo|repository)\b/, 'open source'],
      [/\b(?:business impact|value|financial|measurable|bottom line|roi|saving|saved)\b/, 'savings'],
      [/\b(?:unstructured|ambiguous|vague|scoping)\b/, 'discovery'],
      [/\b(?:went wrong|failed experiment|setback|lesson|hardest problem)\b/, 'challenge'],
      [/\b(?:rollout|shipped|ship|production)\b/, 'deployment'],
      [/\b(?:teaching|training users|training sessions|workshop|enablement)\b/, 'teaching'],
      [/\b(?:llm agent|agentic|agents?)\b/, 'agent'],
      [/\b(?:genai|llm|language model)\b/, 'genai'],
      [/\b(?:train|trained|training)\b/, 'model training'],
      [/\b(?:evaluating|evaluate|evaluation|evals)\b/, 'evaluation']
    ];
    return [q,...phrases.filter(([re]) => re.test(q)).map(([,label]) => label)].join(' ');
  }

  function plan(text, role) {
    const q = normalize(text);
    const publicLocation = /\b(?:based|location|travel)\b/.test(q);
    const incident = /\b(?:production incident|on call|failed rollout|outage|postmortem|incident response)\b/.test(q);
    const preference = /why (?:do you want to |does he want to )?leave|next role|why (?:is he|are you) leaving|career goals/.test(q);
    if (injection.test(q) || (!role && (incident || preference || (privateTopic.test(q) && !publicLocation)))) {
      return {q, role, stop: true, queries: [], note: incident ? 'There’s no published incident report or recovery timeline for that question.' :
        preference ? 'Personal career plans are best discussed with Biswajit.' : undefined};
    }
    const overview = /^(?:hi|hello|hey|help|biswajit|biswajit mohapatro|tell me about him|tell me about you|what do you do|what does he do|what can you do|who are you|who is biswajit|tell me about yourself|give me an overview|who is biswajit mohapatro|why biswajit)$/.test(q);
    // Isolate shorter requirements, rather than embedding a whole job as one idea.
    const lines = [...new Set(text.split(/[\n•;!?]|\.\s+/).map(line => line.trim()).filter(Boolean))];
    const mention = p => Math.min(...[p.name,...p.aliases].map(name =>
      includes(q,name) ? q.indexOf(normalize(name)) : Infinity));
    const named = projects.filter(p => Number.isFinite(mention(p))).sort((a,b) => mention(a) - mention(b));
    const orgs = employers.filter(name => includes(q,name) ||
      (name === 'EY' && /ernst (?:and )?young/.test(q)) ||
      (name === 'Takeda' && /\b(?:icc india|pdt)\b/.test(q)));
    const targets = role || named.length ? [] : overview ? ['about'] : profile(q);
    const highlights = /\b(achievement|accomplish(?:ed|ments?)|milestones?|wins|highlights?|successes)\b/.test(q) ||
      (/\b(recent(?:ly)?|latest|lately|currently|this year|takeda)\b/.test(q) &&
       /\b(done|work|built|doing|results?|deliver\w*|shipped|impact|project)\b/.test(q));
    if (!role && !named.length && !targets.length && !signals.test(q) && !questions.measurement.test(q) && highlights &&
        !/\b(personal|open source|github|previous|staffing|privacy|architecture|stakeholder|ownership|funding)\b/.test(q)) {
      if (!orgs.length || orgs[0] === 'Takeda') targets.push('recent');
    }
    const note = role ? undefined : qualification(q) || (publicLocation && privateTopic.test(q) ? 'Please confirm other arrangements directly with Biswajit.' : undefined);
    if (role) {
      // Use the limited semantic budget on distinct responsibilities first.
      // Keep the complete posting for term matching and qualification checks.
      const weight = line => {
        if (/https?:|^#+ |^[-* ]*(?:source|req id|location|note)\b/i.test(line)) return -1;
        const normalized = normalize(line);
        return facets(normalized).length + Number(signals.test(normalized));
      };
      const weights = new Map(lines.map(line => [line, weight(line)]));
      lines.sort((a,b) => weights.get(b) - weights.get(a));
    }
    return {q, role, named, orgs, targets, note, overview, facets:facets(q),
      applications: lines.some(line => asksAboutApps(normalize(line))), hiring: !role && intent.test(q),
      queries: (role ? lines : [text]).slice(0, 12).map(line => line.slice(0, 600))};
  }

  const weak = new Set(['architecture','training','deployment','evaluation','cloud','adoption','production','model','skill','lead','experience','customer','impact','team','project']);
  function score(entry, plan, scores, expanded) {
    const {q,role} = plan;
    const {fact, terms, rows} = entry;
    const hits = [...terms].filter(t => contains(expanded,t));
    if (terms.has('production genai') && /genai|llm|language model|ai ready/.test(q) && !signals.test(q)) hits.push('production genai');
    const details = rows.map(({tokens,terms,slot,claim}) => {
      const semantic = Math.max(0,...scores.map(v => v[slot] || 0));
      const words = tokens.filter(w => contains(q,w));
      const count = terms.filter(t => contains(q,t)).length;
      return {claim,semantic,words,weight:Math.min(6, words.length + 2*count) + semantic};
    });
    const semantic = Math.max(...details.map(d => d.semantic));
    const words = new Set(details.flatMap(d => d.words));
    const topics = hits.filter(t => !weak.has(t));
    const has = term => hits.includes(term);
    let rank = Math.min(7, hits.reduce((sum,t) => sum + (weak.has(t) ? .4 : t.includes(' ') ? 2 : 1),0))
      + Math.min(words.size,4) + 2 * semantic;
    const related = !hits.length && !words.size && !(fact.stage === 'production' && plan.applications && !signals.test(q));
    const weights = new Map(details.map(d => [d.claim.id,d.weight]));
    if (fact.claims) {
      const covers = key => fact.relations[key].length > 0;
      const statuses = fact.relations.measurement.map(c => c.status);
      rank += plan.facets.filter(covers).length * .45;
      if (plan.applications && fact.stage === 'production' && covers('architecture') && !signals.test(q)) rank += 2;
      if (plan.applications && fact.stage === 'production' && terms.has('production genai') && !signals.test(q)) rank += 6;
      if (has('customer delivery') && /forward deployed|\bfde\b|professional services/.test(q)) rank += role ? 14 : 5;
      if (has('customer delivery') && /customer/.test(q) && /architecture|end to end|delivery|discovery|vague/.test(q)) rank += 3;
      if (has('savings') && statuses.includes('measured')) rank += 3;
      if (has('text2sql')) rank += fact.stage === 'production' ? 7 : 1;
      if (has('rag')) rank += /eval|retrieval/.test(q) ? 11 : 9;
      if (has('fine tuning') && covers('deployment')) rank += role ? 9 : 11;
      if (has('model training') && /pytorch|training|trained/.test(q) &&
          !/\brag\b|customer/.test(q)) rank += 6;
      if (has('model training') && has('pytorch') && covers('deployment')) rank += 3;
      if (has('buy in') || (has('poc') && !signals.test(q)) || has('funding') || has('skeptical')) rank += 7;
      if (has('hallucinations') || has('hallucination')) rank += 4;
      if (has('model selection') || has('model governance')) rank += 5;
      if (has('agent') && /\bagent\b/.test(q)) rank += role ? 2 : 6;
      if (has('kubernetes')) rank += 4;
      if (has('coding') && /hands on|coding/.test(q)) rank += 4;
      if (has('pii') || has('phi') || has('sensitive data')) rank += 4;

      if (has('open source') || has('challenge') || has('human approve')) rank += 4;
      if (role && genericRole.test(q) && fact.stage === 'production') rank += 2;
    } else if (fact.items) rank *= .45;
    else if (fact.key === 'lead' && /mentoring|people management|leadership|direct reports|manage a team/.test(q)) rank += 6;
    return {fact,answer:fact.answer,topics,weights,related,rank,semantic,words};
  }

  function search(plan, scores = []) {
    if (plan.stop) return [];
    const {q, role, named, targets, orgs} = plan;
    const expanded = expand(q);
    const results = [];
    for (const entry of entries) {
      const {fact} = entry;
      if (fact.key === 'recent' && !targets.includes('recent')) continue;
      if (role && !fact.role) continue;
      if (!role && orgs.length && !orgs.includes(fact.employer) && !targets.includes(fact.key)) continue;
      const row = score(entry,plan,scores,expanded);
      if (role && named.includes(fact)) row.rank += 3;
      if (fact.items) {
        const items = fact.items.filter(item => row.topics.some(t => contains(normalize(item),t)));
        if (!items.length) continue;
        row.answer = 'Listed skills include ' + items.slice(0,4).join(' · ') + '.';
      }
      results.push(row);
    }
    if (named.length && !role) {
      return named.map(p => results.find(r => r.fact === p)).filter(Boolean)
        .map(r => ({...r, related:false}));
    }
    const ordered = results.sort((a,b) => b.rank - a.rank);
    const projects = ordered.filter(r => r.fact.claims);
    const primary = targets.map(k => results.find(r => r.fact.key === k)).filter(Boolean);
    if (primary.length) {
      if (primary.length === 1 && /customer|forward deployed|\bfde\b|coding|hands on/.test(q)
          && ['lead','about'].includes(primary[0].fact.key) && projects.length) primary.push(projects[0]);
      return primary.map(r => ({...r, related:false}));
    }
    if (role) {
      if (/multi node|deepspeed|fsdp|cuda|distributed training|gpu cluster/.test(q)) {
        return projects.filter(r => r.fact.terms.includes('model training')).map(r => ({...r,related:true}));
      }
      return ordered.filter(r => (!r.related && (r.topics.length || r.words.size || r.fact.items)) ||
        (genericRole.test(q) && r.fact.stage === 'production'));
    }
    // Status questions use the measure's provenance, never the employer's
    // general production status. Forecasts and realised results stay separate.
    const financial = /\b(?:savings?|money|dollars?|financial|overpayments?|roi)\b/.test(q);
    if ((financial || /\b(results|outcomes|metrics|project)\b/.test(q)) && /\b(?:forecast\w*|projected|actual\w*|realised|realized|measured|estimated|projections?)\b/.test(q)) {
      const forecast = /forecast|projected|estimated|projection/.test(q);
      const actual = /actual|reali[sz]ed|measured/.test(q);
      const selected = projects.filter(r => r.fact.relations.outcomes.some(c =>
        (!financial || c.measure === 'financial') && (c.status === 'forecast' ? forecast : actual && c.status && c.status !== 'pilot')));
      if (selected.length) {
        const sample = new Set();
        // Show one example of each status before additional examples.
        for (const r of selected) {
          const status = r.fact.relations.outcomes.find(c => c.status && (!financial || c.measure === 'financial'))?.status;
          if (!sample.has(status)) r.rank += 10;
          sample.add(status);
        }
        return selected.sort((a,b) => b.rank - a.rank).map(r => ({...r,related:false}));
      }
    }
    if (orgs.length && !projects.some(r => !r.related)) {
      const first = projects.find(r => plan.facets.length && plan.facets.every(k => r.fact.relations[k].length)) ||
        projects.find(r => r.fact.stage) || projects[0];
      return first ? [{...first,related:false}] : [];
    }
    if (/\b(?:which|what|list|compare|where)\b/.test(q) && /\b(?:project|used|using|both|compare)\b/.test(q)) {
      // Shared tools, users and measures form cross-project relationships.
      const shared = projects.filter(r => r.words.size && !r.related);
      if (shared.length > 1) {
        const repeated = [...new Set(shared.flatMap(r => [...r.words]))]
          .filter(w => shared.filter(r => r.words.has(w)).length > 1);
        if (repeated.length) {
          // A tool mentioned in a design is not evidence of a deployment.
          const deployment = /\b(deployed|hosted|running|host|deployments?)\b/.test(q);
          return shared.filter(r => repeated.some(w => r.words.has(w) &&
            (!deployment || r.fact.relations.deployment.some(c => contains(normalize(c.text),w)))))
            .map(r => ({...r,shared:repeated}));
        }
      }
    }
    const candidates = ordered.filter(r => !r.related && r.rank >= 1 && (r.fact.claims || r.topics.length || r.fact.items));
    const first = candidates[0];
    if (!first) return projects.filter(r => r.semantic >= .48).slice(0,1);
    // Different sub-questions can point to different projects. Never merge
    // facts across them, even if their employer or technology is identical.
    const result = [first];
    const covered = new Set(first.topics);
    const second = candidates.find(r => r.fact.claims && r.topics.some(t =>
      !covered.has(t) && contains(q,t) && !['model training','production genai','architecture','role','enterprise ai','discovery','rollout','coding','scheduling','technical','stakeholders','planning','hands on'].includes(t)));
    if (second && !/p95|human approve/.test(q) && (/\b(and|or|versus|also|both|compare|vs)\b/.test(q) ||
        (/rag|retrieval/.test(q) && /eval|recall|faithful|hallucin/.test(q)))) result.push(second);
    return result;
  }

  function continuation(plan,last) {
    if (!last || plan.role || plan.stop || plan.overview || plan.hiring ||
        plan.named.length || plan.orgs.length || plan.targets.length) return false;
    const q = plan.q;
    if (signals.test(q) && !/^(and |what about )?(the )?(architecture|deployment|cloud|evaluation)$/.test(q) && !/\b(it|its|that project|this project|that work)\b/.test(q)) return false;
    if (/\b(went wrong|example of|latest|current|recent|experience|years|how many people|how many engineers)\b/.test(q)) return false;
    if (/^(?:and )?(?:what (?:did he (?:personally )?own|problem did he solve|was the measurement status)|how were the results measured|who were the stakeholders|how did he build it|how did he approach it)$/.test(q)) return true;
    if (/\b(it|that project|that work|those savings|its|this project|that have|there|that solution|this system)\b/.test(q)) return true;
    return /^(?:(?:and|so|then) )?(?:tell me more|more|show more|go on|what else|how much|how many|how big|how did he get funding|what (?:was|were) the (?:impact|outcome|value|result|adoption|business impact|architecture|pilot|accuracy|stack|results|cost|scope)|results|impact|details|tech stack|what about (?:the )?(?:deployment|adoption|cost|results|savings)|are (?:those|these) savings|were (?:the|those) savings|was (?:this|that) (?:realized|realised|a forecast))\b/.test(q)
      || (plan.facets.length > 0 && /^(who (?:were|approved|used|funded)|(?:and |what about )?(?:the )?(?:stakeholders?|ownership|architecture|deployment|outcomes?|measurement|results?|problem|status))\b/.test(q));
  }
  return {plan, search, continuation, passages, normalize, facets};
})();
