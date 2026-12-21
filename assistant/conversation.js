// Every path through an entry must be true independently of the question.
// Keep figures and qualifications together. Only reviewed copy goes inside
// a grammar. Neither query text nor search synonyms are output vocabulary.
window.portfolioChat = (() => {
  const stories = {
    'Recent achievements · Takeda': {
      intro: ['Biswajit {designed|developed} WCO Coach with plasma centre managers. The pilot covers 40% of US centres. BioLife {forecasts|projects} $1.74M in annual savings for a rollout across 240+ centres.'],
      adoption: ['{His Digital Donor Journey API|The Digital Donor Journey API he built} supports about 500 self-service queries a month from marketing teams.'],
      protection: ['His Data Protection service {screens for|detects} personal and health information across 30+ internal apps.']
    },
    'Leading AI delivery': {
      // Keep the founding role and its organisational scope in one indivisible claim.
      intro: ['At Takeda ICC India, {Biswajit Mohapatro|Biswajit} is a founding GenAI Engineer dedicated to PDT. He leads {a team of three engineers|three engineers}.'],
      lead: ['He {works with|partners with} operations and marketing leaders to {set product priorities|decide what to build}.'],
      tech: ['He {tests prototypes with users|gets feedback from users on prototypes} and {takes products|guides products} from pilot to production.']
    },
    'Invoice Guard · EY': {
      intro: ['At EY, Biswajit {led Invoice Guard|took Invoice Guard} from {problem discovery|the first review of the problem} through rollout for BioLife.',
        'Biswajit {led the rollout of|led the work on} Invoice Guard for BioLife {while at EY|at EY}.'],
      impact: ['{Invoice Guard|The system} {prevents over $2M in overpayments each year|prevents more than $2M in annual overpayments} by {flagging charges for repairs already under warranty|catching charges for warranty-covered repairs before payment}.'],
      reach: ['{Monthly manual review time|Manual review time each month} {fell|dropped} from 150 hours to under five for 30+ users.'],
      tech: ['{Claude classifies each repair|The system uses Claude to classify repairs} and {separate rules|explicit rules} determine warranty coverage, so reviewers can {trace the decision|see why a repair qualifies}.'],
      lead: ['He {deployed|shipped} the FastAPI backend on AWS Lambda and {guided|helped guide} the TypeScript frontend work.'],
      detail: ['{It checks|Invoice Guard checks} more than 800 work orders a month and {flags charges|alerts reviewers to charges} before payment.']
    },
    'WCO Coach · Takeda': {
      intro: ['{At Takeda, Biswajit|Biswajit} {designed WCO Coach with|worked on WCO Coach with} plasma centre managers to {spot staffing gaps|identify staffing shortages} before the week begins.',
        'WCO Coach {helps|lets} BioLife managers {spot|identify} staffing gaps before the week starts.'],
      impact: ['{For a rollout across 240+ centres, BioLife|For a 240+ centre rollout, BioLife} {forecasts|projects} $1.74M in annual savings from fewer understaffed weeks.'],
      reach: ['{BioLife also forecasts|BioLife projects} that the share of centres missing productivity targets {would fall|would drop} from 32% to 23% {at full rollout|across 240+ centres}.'],
      tech: ['{The Databricks workflow|His Databricks workflow} uses a language model to draft schedules, {checks staffing against demand|compares staffing with demand} and sends plans to managers in Teams.'],
      detail: ['{The pilot covers|The pilot reaches} 40% of US centres. {BioLife leadership validated|BioLife’s leaders validated} the forecast for a wider rollout.']
    },
    'Digital Donor Journey · Takeda': {
      application: ['{Biswajit has taken|At Takeda, Biswajit took} an AI application from prototype to production. For Digital Donor Journey, he {built|developed} the data pipelines and API that let marketing teams {ask questions about donor drop-off in plain language|explore donor drop-off in their own words}.'],
      intro: ['{At Takeda, Biswajit|Biswajit} {built|developed} a plain-language analytics API for Digital Donor Journey so marketing teams can {see|find} where donors drop out.',
        'With Digital Donor Journey, {Biswajit gave|Biswajit’s API gives} BioLife’s marketing team a way to {explore|investigate} donor drop-off in plain language.'],
      impact: ['{Marketing teams|The marketing teams} {run|make} about 500 self-service queries a month.'],
      reach: ['{10+|At least ten} analysts and leads can {ask questions|explore the data} in plain language.'],
      tech: ['{The system|The API} {checks inputs for sensitive data|screens for sensitive information}, runs generated SQL on Databricks and uses Claude to {summarise|explain} the results.'],
      lead: ['He {secured|won} production funding by {showing a prototype to BioLife’s Head of Business Operations|demonstrating the prototype to BioLife’s Head of Business Operations}.']
    },
    'Data Protection · Takeda': {
      intro: ['{At Takeda, Biswajit|Biswajit} {built|delivered} a shared service that {screens for|detects} personal and health information across 30+ internal apps.',
        '30+ {internal apps at Takeda|Takeda applications} use Biswajit’s {shared service|data protection service} to detect personal and health information.'],
      tech: ['He {fine-tuned, evaluated and deployed|fine-tuned, tested and deployed} Llama 3.2 3B for {this task|those checks}.'],
      impact: ['{The model|The service} {achieved|reached} 95% detection accuracy with 70 ms p95 latency.']
    },
    'Enterprise AI on Databricks': {
      intro: ['{For Invoice Guard, Biswajit|At EY, Biswajit} {built|developed} PySpark pipelines on Databricks {that use Claude to classify repairs|for repair classification with Claude}.'],
      tech: ['He {deployed|put} the FastAPI backend on AWS Lambda and {guided|helped guide} the TypeScript frontend work.'],
      impact: ['{Separate rules|Explicit warranty rules} {let|allow} reviewers to trace how Invoice Guard {determines|checks} warranty coverage.']
    },
    'Retrieval for compliance': {
      intro: ['{At EY, Biswajit|Biswajit} designed SOP Navigator {to help compliance teams ask questions about|so compliance teams could query} operating procedures.'],
      tech: ['{The assistant|SOP Navigator} {used|combined} AWS Bedrock and Databricks Vector Search.'],
      impact: ['{At EY he also|He also} {built|created} evaluation datasets to measure retrieval recall, faithfulness and hallucination rates across language model applications.']
    },
    'Working with customers': {
      intro: ['{At EY, Biswajit|Biswajit} worked directly with BioLife {on Invoice Guard from discovery to rollout|to take Invoice Guard from discovery through rollout}.'],
      lead: ['{Takeda hired him directly|He joined Takeda directly} {after the engagement|once that work concluded}.']
    },
    'Machine learning at Iamneo': {
      intro: ['{At Iamneo, Biswajit|Biswajit} led the launch of Neo-screener, {an AI interview and video assessment product|a product for AI interviews and video assessments}.'],
      tech: ['He {trained the language models in PyTorch|used PyTorch to train the language models} and deployed {the FastAPI backend|its FastAPI backend} on Azure Kubernetes Service.'],
      impact: ['{He also automated reporting|He automated recurring reports} with BigQuery and Cloud Functions, {saving|freeing up} 20 staff hours a week.']
    },
    'Nirnaya-Flash': {
      intro: ['{On one laptop, Biswajit trained|On a single laptop, Biswajit trained} Nirnaya-Flash, a 421M-parameter model that {scores all possible answers in one pass|scores competing answers in a single pass}.'],
      impact: ['{Its accuracy was|It reached} 77.1% {overall on 2,000 held-out decisions|across all 2,000 held-out decisions} and 98.6% only on the subset with at least 90% confidence.'],
      tech: ['{The model combines|The architecture pairs} a ModernBERT-large encoder with {a decision transformer|a newly initialised decision transformer} and a shared scoring head.'],
      detail: ['{He ran|Biswajit ran} 46 experiments in MLX on a 24 GB Apple M5 Pro, {cutting|reducing} peak memory from 12.9 to 8.3 GB.']
    },
    'Pragma': {
      intro: ['{With Pragma, Biswajit built|Biswajit built Pragma as} a Python framework {for coordinating|to coordinate} agents across OpenAI, Anthropic, Gemini and Ollama.'],
      tech: ['{It|Pragma} {keeps memory separate for each session|isolates memory by session} and runs without third-party dependencies.']
    },
    'Donor Escalation Agent': {
      intro: ['{Biswajit’s Donor Escalation Agent|The Donor Escalation Agent} {checks ticket status|looks up ticket status} and cites policy text for plasma donors.'],
      tech: ['{The agent|It} {routes|passes} urgent or uncertain cases to a person.']
    },
    'Agentic SDLC': {
      intro: ['{Agentic SDLC uses eight|Biswajit’s Agentic SDLC project uses eight} GitHub Copilot agents {to coordinate|to handle} requirements, implementation, testing and code review.'],
      tech: ['{Hooks|The project’s hooks} {block|prevent} destructive commands and log each handoff.']
    },
    'Conversational BI': {
      intro: ['{Conversational BI|Biswajit’s Conversational BI project} {translates|turns} plain-language questions into SQL and corrects query errors.'],
      tech: ['{It|The backend} streams {analysis|the analysis} from Databricks, PostgreSQL or DuckDB.']
    },
    'PyShield': {
      intro: ['{PyShield|Biswajit’s PyShield tool} {checks|validates} AI-generated code offline without calling a model.'],
      tech: ['{It checks|The tool checks} syntax trees, {runs mutation tests|uses mutation testing} and tests for sensitive data exposure.']
    },
    'AI Workload Benchmark': {
      intro: ['{Biswajit built|Biswajit developed} a benchmark to {test|measure} how workstations sustain AI workloads under increasing load.'],
      tech: ['{It|The benchmark} covers {both local inference and LoRA fine-tuning|LoRA fine-tuning and local inference}.']
    },
    'Professional background': {
      intro: ['Biswajit {Mohapatro is|is} a Senior AI Engineer with {more than four years of experience building|over four years of experience building} machine learning systems.'],
      impact: ['He {works with|partners with} operations leaders to {identify where AI can cut costs or save staff time|find ways to reduce costs or save staff time with AI}.']
    },
    'Career path': {
      intro: ['Biswajit {started at|joined} Iamneo in 2022 and {moved to|went into} AI consulting at EY in 2024.'],
      lead: ['{In October 2025, he joined Takeda|He joined Takeda in October 2025} as {Senior AI Engineer|a Senior AI Engineer}.']
    },
    'Education': {
      intro: ['Biswajit {earned|completed} a B.Tech in Mechanical Engineering at GIET University in 2021.'],
      detail: ['{His CGPA was|He graduated with a CGPA of} 8.24/10.']
    },
    'Contact Biswajit': {
      intro: ['{You can email Biswajit at|Reach Biswajit at} biswajit-mohapatra@hotmail.com or call +91 933-782-0819.'],
      detail: ['{His LinkedIn and GitHub profiles are in|You can find his LinkedIn and GitHub profiles in} the Contact section.']
    },
    'Location and opportunities': {
      intro: ['{Biswajit|Biswajit Mohapatro} is based in Bengaluru, India, and is open to travel.'],
      detail: ['He {is interested in|welcomes conversations about} senior, lead and forward-deployed AI roles.']
    },
    'Production AI skills': {
      intro: ['{Biswajit lists|His portfolio lists} MLflow for experiment tracking and model registration.'],
      tech: ['{He also lists|The portfolio also covers} GitHub Actions for CI/CD and monitoring for model drift.']
    },
    'Certifications': {
      intro: ['Biswajit {holds|earned} the Databricks Certified Generative AI Engineer Associate {credential|certification}.'],
      detail: ['{His portfolio lists|He lists} AWS Certified Generative AI Developer – Professional as in progress.']
    },
    'Technical writing': {
      intro: ['Biswajit {documented|wrote about} the 46 experiments {behind Nirnaya-Flash|that went into Nirnaya-Flash}.'],
      detail: ['{His articles also cover|He has also written about} NLP, reasoning, search architecture and {risks in AI-generated code|the risks of AI-generated code}.']
    }
  };

  // A construction is a sequence of slots with alternatives separated by |.
  function patterns(story, keys, space) {
    return keys.flatMap(key => story[key].map(text => ({
      key, slots: ((space ? ' ' : '') + text).split(/[{}]/).filter(Boolean)
    })));
  }
  function aspect(q) {
    if (/funding|funded|buy in|stakeholder|priorit/.test(q)) return 'lead';
    if (/pilot|experiments|realised|realized|actual|projected|forecast/.test(q)) return 'detail';
    if (/productivity|time saved|how many hours|review time/.test(q)) return 'reach';
    if (/how much|impact|savings|accuracy|latency|roi|results|outcomes|value|cost|money|benefit|saved|achieve|performance|adoption/.test(q)) return 'impact';
    if (/technical|how (did|does|was|it)|built|technology|stack|model|architect|protect|deploy|kubernetes|aws|azure|llama|claude|databricks|sql|workflow|implementation/.test(q)) return 'tech';
    if (/scale|how many|training|details/.test(q)) return 'detail';
    if (/lead|customer|client|team/.test(q)) return 'lead';
  }
  // Each focus line belongs to one source. Only portfolio wording can become
  // output. The job description selects a focus and never supplies claims.
  const frames = {
    'Digital Donor Journey · Takeda': [
      [/funding|buy in|stakeholder|prototype|discovery|product ownership|executive/, 'Product discovery and funding',
        'Biswajit {secured|won} production funding by showing BioLife’s Head of Business Operations a prototype that revealed where donors dropped out.', 'impact'],
      [/databricks|sql|pipeline|claude|api|integration|backend/, 'Natural-language analytics',
        'Biswajit {built|developed} the pipelines and API that turn questions about donor drop-off into SQL queries on Databricks.', 'impact'],
      [/adoption|self service|marketing|analytics|business intelligence/, 'Self-service analytics',
        'Marketing teams {run|make} about 500 queries a month through the analytics API Biswajit built to explore donor drop-off.', 'tech']
    ],
    'Leading AI delivery': [
      [/leadership|manage|team|mentor|lead engineer/, 'Engineering leadership',
        'Biswajit {leads three engineers|heads a team of three engineers} at Takeda ICC India, where he is a founding GenAI Engineer dedicated to PDT.', 'lead'],
      [/stakeholder|product|priorit|business|customer|discovery/, 'Setting product priorities',
        'At Takeda ICC India, Biswajit {partners with|works with} operations and marketing leaders to decide which AI products to build.', 'tech']
    ],
    'Data Protection · Takeda': [
      [/latency|p95|accuracy|performance|inference/, 'Model performance',
        'The model Biswajit deployed to detect personal and health information {achieved|reached} 95% detection accuracy with 70 ms p95 latency.', 'tech'],
      [/fine tuning|llama|deploy|evaluation/, 'Model deployment',
        'Biswajit {fine-tuned, evaluated and deployed|fine-tuned, tested and deployed} Llama 3.2 3B to screen personal and health data across 30+ internal apps.', 'impact'],
      [/privacy|pii|phi|sensitive|protection|security|healthcare|guardrails|regulated/, 'Protecting sensitive data',
        'Biswajit {built|delivered} a shared service that 30+ internal apps use to detect personal and health information.', 'impact']
    ],
    'WCO Coach · Takeda': [
      [/stakeholder|discovery|prototype|product owner|end users|design thinking/, 'Designing with end users',
        'Biswajit {designed|developed} WCO Coach with plasma centre managers to identify staffing gaps before each week begins.', 'detail'],
      [/savings|productivity|workforce|staffing|cost|planning|roi/, 'Workforce planning',
        'Biswajit {designed|developed} WCO Coach with centre managers to spot staffing gaps before the week begins. The pilot covers 40% of US centres.', 'impact'],
      [/databricks|workflow|guardrails|automation|scheduling/, 'Scheduling and validation',
        'Biswajit designed a Databricks workflow that {drafts schedules with a language model|uses a language model to draft schedules} and checks staffing against demand before sending plans to managers in Teams.', 'detail']
    ],
    'Invoice Guard · EY': [
      [/customer|client|end to end|consulting/, 'Customer delivery and impact',
        'At EY, Biswajit {worked directly with|partnered with} BioLife to identify why it was paying for repairs under warranty. He led Invoice Guard from discovery through rollout.', 'impact'],
      [/hours|efficiency|automation|manual review/, 'Automating manual review',
        'Biswajit led the rollout of Invoice Guard at EY. Monthly review time {fell|dropped} from 150 hours to under five for 30+ users.', 'impact'],
      [/cost|overpayment|saving|roi|financial|warranty|invoice|business impact/, 'Preventing overpayments',
        'Invoice Guard, which Biswajit {led|took} from discovery to rollout at EY, prevents over $2M in annual overpayments for repairs already under warranty.', 'tech']
    ],
    'Enterprise AI on Databricks': [
      [/aws|fastapi|lambda|typescript|full stack|backend|cloud/, 'Cloud deployment',
        'Biswajit deployed Invoice Guard’s FastAPI backend on AWS Lambda and {guided|helped guide} the TypeScript frontend work.', 'impact'],
      [/spark|databricks|etl|pipeline|claude/, 'Data engineering',
        'Biswajit built PySpark pipelines on Databricks that {use Claude to classify repairs|classify repairs with Claude} for Invoice Guard.', 'impact']
    ],
    'Retrieval for compliance': [
      [/eval|hallucination|faithfulness|recall/, 'Evaluating retrieval quality',
        'At EY, Biswajit {built|created} test datasets and measured retrieval recall, faithfulness and hallucination rates across language model applications.', 'intro'],
      [/rag|retrieval|vector|bedrock|search|compliance/, 'Retrieval-augmented generation',
        'Biswajit designed SOP Navigator so compliance teams could {ask questions about|query} operating procedures.', 'tech']
    ],
    'Working with customers': [
      [/customer|client|forward deployed|consulting|fde/, 'Customer delivery',
        'At EY, Biswajit {worked directly with|partnered with} BioLife to identify charges for repairs already covered by warranties. He led Invoice Guard from discovery through rollout.', 'lead']
    ],
    'Pragma': [
      [/agent|orchestrat|framework|python/, 'Agent orchestration',
        'Biswajit built Pragma to {coordinate|orchestrate} agents across OpenAI, Anthropic, Gemini and Ollama in Python.', 'tech']
    ],
    'Donor Escalation Agent': [
      [/agent|support|safety|human|policy/, 'Human oversight',
        'Biswajit’s support agent {checks|looks up} ticket status and cites policy text for plasma donors.', 'tech']
    ],
    'Machine learning at Iamneo': [
      [/kubernetes|azure|pytorch|fastapi|container/, 'Deploying language models',
        'At Iamneo, Biswajit {led the launch of|led the rollout of} Neo-screener, an AI interview and video assessment product.', 'tech'],
      [/reporting|bigquery|cloud functions|gcp/, 'Reporting automation',
        'At Iamneo, Biswajit automated recurring reports using BigQuery and Cloud Functions, {saving|freeing up} 20 staff hours a week.']
    ],
    'Nirnaya-Flash': [
      [/calibration|benchmark|accuracy|evaluation|confidence/, 'Model evaluation',
        'Biswajit {trained|built} Nirnaya-Flash, a 421M-parameter decision model, on a single laptop.', 'impact'],
      [/training|hardware|mlx|laptop|memory/, 'Training with limited hardware',
        'Biswajit trained a 421M-parameter decision model {on one laptop|on a single laptop}.', 'detail']
    ]
  };

  function roleFrame(result, q) {
    if (result.related) return;
    const options = frames[result.fact.title] || [];
    // An architecture requirement calls for the integration story, even if
    // the job also mentions individual cloud and programming technologies.
    if (result.fact.title === 'Enterprise AI on Databricks' &&
        /\b(architecture|full ?stack|systems? integration|data engineering)\b/.test(q) &&
        /\b(backend|frontend|typescript|data pipelines|integration)\b/.test(q)) {
      return [null, 'Application architecture',
        'For Invoice Guard, Biswajit {built|developed} PySpark pipelines on Databricks that use Claude to classify repairs. Separate rules determine warranty coverage.', 'tech'];
    }
    if (result.fact.title === 'Retrieval for compliance' && /\b(rag|retrieval augmented generation|vector search)\b/.test(q)
        && /\b(evaluation|evaluate|recall|faithfulness|hallucinations?)\b/.test(q)) {
      return [null, 'Retrieval and evaluation',
        'At EY, Biswajit designed SOP Navigator with AWS Bedrock and Databricks Vector Search so compliance teams could {ask questions about|query} operating procedures.', 'impact'];
    }
    // Prefer cues matched to this particular example over the rest of the JD.
    const own = result.topics.join(' ');
    if (result.fact.title === 'Digital Donor Journey · Takeda' && /buy in|production funding|product discovery/.test(q)) {
      return options[0];
    }
    return options.find(([re]) => re.test(own)) || options.find(([re]) => re.test(q));
  }

  // These three cards describe one project. The EY section also covers SOP
  // Navigator, so sharing an employer or an anchor is insufficient.
  const invoiceCards = new Set(['Invoice Guard · EY', 'Enterprise AI on Databricks', 'Working with customers']);
  function projectDetails(question, top) {
    const q = question.q;
    const build = /\b(build|built|building|developed|implemented|implementation|architecture|designed|stack|deployed|how (?:did it work|it works|was it made))\b/.test(q);
    const value = /\b(value|impact|outcomes?|results?|benefits?|savings?|saved|save|roi|overpayments?|review time|hours|productivity|adoption|achieve|achievement|difference)\b/.test(q);
    const title = top.fact.title;
    const invoice = invoiceCards.has(title);
    if (!invoice && !(build && value)) return;
    if (!build && !value) return;
    const story = stories[title];
    const details = [];
    if (invoice) {
      const business = stories['Invoice Guard · EY'];
      const engineering = stories['Enterprise AI on Databricks'];
      if (build) {
        details.push(['For Invoice Guard, Biswajit {built|developed} PySpark pipelines on Databricks to process repair work orders.'], business.tech);
        if (!value || /deploy|backend|stack|aws/.test(q)) details.push(engineering.tech);
      }
      if (value) details.push(business.impact, business.reach);
    } else if (story.tech && story.impact) {
      details.push(story.tech, story.impact);
      if (title === 'WCO Coach · Takeda') details.push(story.reach);
    }
    if (!details.length) return;
    const evidence = invoice ? window.portfolioEvidence.filter(f => invoiceCards.has(f.title)).map(f => f.answer).join(' ') : top.answer;
    const sentences = details.map((variants, i) => {
      const key = Object.keys(story).find(k => story[k] === variants) || 'project';
      return patterns({[key]: variants}, [key], i > 0);
    });
    return {evidence, sentences};
  }

  function draft(question, results, previous, follow) {
    const top = results[0], story = stories[top.fact.title];
    const frame = question.role && roleFrame(top, question.q);
    const prompt = question.role ?
      'Show a recruiter evidence of ' + (frame ? frame[1] : top.fact.title) +
      '. Focus on ' + top.topics.join(', ') + '.' : question.q;
    if (frame) {
      const [, label, opening, detail] = frame;
      const sentences = [patterns({intro: [opening]}, ['intro'], false)];
      if (detail) sentences.push(patterns(story, [detail], true));
      return {label, used: [], draft: {question: prompt, evidence: top.fact.title + '. ' + top.answer, sentences}};
    }
    if (top.fact.items) {
      // The skill list comes from the portfolio, including proficiency qualifiers.
      const items = top.answer.replace(/^Listed skills include /, '');
      const sentences = [[{key: 'skills', slots: ['Biswajit lists |His listed skills include |His portfolio lists ', items]}]];
      return {used: [], draft: {question: prompt, evidence: top.answer, sentences}};
    }
    if (!story) return;
    const q = question.q;
    if (!question.role && (follow || /\binvoice guard\b/.test(q))) {
      const details = projectDetails(question, top);
      if (details) {
        return {used: follow ? previous.used : [], draft: {
          ...details, question: prompt,
          previous: follow ? {question: previous.question, answer: previous.answer} : null
        }};
      }
    }
    const focus = aspect(question.role ? top.topics.join(' ') : q);
    const used = follow ? previous.used : [];
    const available = Object.keys(story).filter(k => k !== 'intro' && k !== 'application');
    const keys = available.filter(k => !used.includes(k) || focus === k);
    const sentences = [];
    const application = question.applications && story.application;
    if (!follow) sentences.push(patterns(story, [application ? 'application' : 'intro'], false));
    // A focused question anchors the answer. For open-ended questions the
    // decoder also chooses which supporting fact to include.
    const add = options => sentences.push(patterns(story, options, !!sentences.length));
    if (top.fact.title === 'WCO Coach · Takeda' && /realised|realized|actual|forecast|projected|pilot/.test(q)) {
      add(['detail']);
      add(['impact']);
    } else if (follow) {
      if (!keys.length) return draft(question, results, null, false);
      add(keys.includes(focus) ? [focus] : keys);
    } else if (application) {
      add(['tech']);
      if (!/brief|short/.test(q)) add(['impact']);
    } else {
      const first = keys.includes(focus) ? focus : keys[0];
      add([first]);
      const others = keys.filter(k => k !== first);
      if (others.length && !/brief|one sentence|short/.test(q)) {
        if (top.fact.title === 'WCO Coach · Takeda' && first === 'impact') add(['reach']);
        else if (top.fact.title === 'Invoice Guard · EY' && first === 'impact') add(['reach']);
        else add(others);
      }
    }
    const draft = {
      question: prompt,
      previous: follow ? {question: previous.question, answer: previous.answer} : null,
      evidence: top.fact.title + '. ' + top.answer, sentences
    };
    return {draft, used};
  }
  function suggest({top, used}) {
    const options = {
      'WCO Coach · Takeda': {tech: 'How did it work?', detail: 'How big was the pilot?'},
      'Digital Donor Journey · Takeda': {lead: 'How did he get funding?', tech: 'How did it work?', impact: 'What was the adoption like?'},
      'Invoice Guard · EY': {tech: 'How did it work?', impact: 'What was the business impact?'},
      'Nirnaya-Flash': {detail: 'How many experiments did it take?', impact: 'What was its accuracy?'}
    }[top.fact.title];
    return options && Object.entries(options).find(([key]) => !used.includes(key))?.[1];
  }
  return {draft, aspect, suggest};
})();
