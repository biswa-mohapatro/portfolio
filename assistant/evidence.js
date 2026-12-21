// Each entry has an on-page source. Search can select these statements, never write one.
// Keep the retrieval vocabulary separate from the text a recruiter sees.
window.portfolioEvidence = (() => {
  const facts = [];
  function add(source, title, answer, terms, role = true, application) {
    facts.push({source, title, answer, role, application, terms: terms.split('|')});
  }
  add('takeda', 'Leading AI delivery',
    'At Takeda ICC India, Biswajit is a founding GenAI Engineer dedicated to PDT. He leads three engineers and works with operations and marketing leaders to set priorities, test prototypes with users and take products into production.',
    'takeda|takeda icc india|icc india|pdt|founding|founding engineer|founding genai engineer|current role|lead|manages|manager|people leadership|leads|manages people|leading|management|customers|clients|business teams|customer|client|team leadership|team of|cross functional teams|leadership style|senior ai|enterprise delivery|currently|present role|current company|current employer|work now|where does he work|leadership|led a team|lead a team|leads a team|lead teams|manage teams|managed teams|managing a team|team management|team size|people management|engineering manager|technical lead|team lead|stakeholders|stakeholder management|discovery|product mindset|product ownership|product strategy|product development|customer facing|client facing|forward deployed|fde|pilot to production|production ai|pharma|healthcare|regulated|mentoring|management experience|lead engineers|leading teams');
  add('invoice', 'Invoice Guard · EY',
    'At EY, Biswajit led Invoice Guard from discovery to rollout for BioLife. It prevents over $2M in annual overpayments on warranty-covered repairs and cuts monthly manual review from 150 hours to under five.',
    'biolife|invoice|invoice guard|ey|ernst young|ernst and young|warranty|work orders|payments|overpayments|roi|cost|saving|reduce spend|spend|spending|waste|cut costs|profitability|reduced spending|cost savings|reduced costs|save money|money|saved|savings|revenue impact|return on investment|efficiency|time savings|hours|business value|business outcomes|business impact|financial impact|results|impact|commercial|measurable|automation|consulting|consultant|client delivery|end to end|business case|cost reduction|cost avoidance|costs|production systems');
  add('takeda', 'WCO Coach · Takeda',
    'Biswajit designed a staffing planner with plasma centre managers. The pilot covers 40% of US centres. For a 240+ centre rollout, BioLife forecasts $1.74M in annual savings and a drop from 32% to 23% in centres missing productivity targets.',
    'biolife|wco|wco coach|workforce coach|staffing|workforce|schedules|scheduling|productivity|operations|planning|forecast|pilot|operational impact|financial impact|business impact|product discovery|end users|design thinking|stakeholders|product mindset|manager interviews|databricks|teams integration|guardrails|rules|deterministic|auditable|healthcare|pharma|savings|1 74m');
  add('takeda', 'Digital Donor Journey · Takeda',
    'Biswajit took an AI application from prototype to production at Takeda. He secured funding and built the pipelines and API that let marketing teams explore donor drop-off in plain language. The system screens for sensitive data, runs SQL on Databricks and uses Claude to summarise results. Marketing teams run about 500 self-service queries a month.',
    'donor journey|digital donor journey|marketing|donor funnel|donor drop off|self service|text to sql|text2sql|nl to sql|nl2sql|natural language|conversational analytics|analytics|business intelligence|product adoption|production genai|production llm|genai|llm|language model|large language model|funding|prototype|prototypes|executives|data pipelines|api|apis|claude|databricks|sql|adoption|customer facing|forward deployed|enterprise ai|launch|production', true, 'delivery');
  add('takeda', 'Data Protection · Takeda',
    'Biswajit fine-tuned, evaluated and deployed a Llama 3.2 3B model to screen for personal and health information across 30+ internal apps. It achieved 95% detection accuracy with 70 ms p95 latency.',
    'data protection|data privacy|privacy|confidential|confidentiality|regulatory|personally identifiable|patient information|data security|sensitive data|sensitive information|personally identifiable information|pii|phi|personal information|personal data|patient data|security|safety|compliance|health data|regulated|risk|guardrails|responsible ai|data governance|llama|evaluation|evaluate|model evaluation|fine tuning|finetuning|fine tuning llms|model deployment|deployed models|latency|p95|inference|scale|scalability|production ml|production models|healthcare|pharmaceutical|pharma|enterprise', true, 'protection');
  add('invoice', 'Enterprise AI on Databricks',
    'For Invoice Guard, Biswajit combined PySpark pipelines and Claude classification with explicit warranty rules. He deployed the FastAPI backend on AWS Lambda and guided the TypeScript frontend work.',
    'cloud|databricks|pyspark|apache spark|spark|data engineering|etl|aws|amazon web services|lambda|fastapi|fast api|backend|typescript|claude|data pipelines|cloud deployment|cloud infrastructure|llm applications|architecture|production genai|deterministic checks|system design|full stack');
  add('invoice', 'Retrieval for compliance',
    'At EY, Biswajit designed SOP Navigator so compliance teams could ask questions about operating procedures. It used AWS Bedrock and Databricks Vector Search. He also built evaluation datasets and measured retrieval recall, faithfulness and hallucination rates.',
    'rag|grounded answers|search documents|document search|document retrieval|retrieval|retrieval augmented generation|sop navigator|sops|vector databases|vector db|vector search|bedrock|compliance|grounding|faithfulness|hallucinations|hallucination|retrieval recall|llm evaluation|llm evals|evals|model evaluation|evaluation|evaluate|knowledge base|semantic search');
  add('invoice', 'Working with customers',
    'At EY, Biswajit worked directly with BioLife to take Invoice Guard from problem discovery through rollout. Takeda hired him directly after the engagement.',
    'client facing|customer facing|customers|clients|client delivery|customer engagement|consulting|forward deployed|fde|working with customers');
  add('iamneo', 'Machine learning at Iamneo',
    'Biswajit led the launch of Neo-screener, trained language models in PyTorch and deployed a FastAPI backend on Azure Kubernetes Service. He also automated reporting with BigQuery and Cloud Functions, saving 20 staff hours a week.',
    'iamneo|neo screener|recruiting|edtech|video assessment|azure|azure kubernetes service|kubernetes|k8s|aks|cloud|container orchestration|containerized|containerised|container|containers|cloud functions|bigquery|gcp|google cloud|reporting|automation|cross functional|cross functional leadership|pytorch|fastapi|machine learning|leadership|trained models');
  add('nirnaya', 'Nirnaya-Flash',
    'Biswajit trained a 421M-parameter decision model on a laptop. On 2,000 held-out decisions it reached 77.1% accuracy overall. Accuracy was 98.6% on the subset with at least 90% confidence.',
    'nirnaya|nirnay|nirnaya flash|language model|llm|trained a model|model development|decision model|model training|train models|trained models|train a model|own model|open weights|open source|research|evaluation|benchmark|accuracy|calibration|confidence|fine tuning|deep learning|transformers|modernbert|pytorch|mlx|laptop|model development|machine learning|hugging face|probabilities|from scratch|personal projects');
  add('pragma', 'Pragma',
    'Biswajit built a Python framework for coordinating agents across OpenAI, Anthropic, Gemini and Ollama. It isolates memory by session and has no required third-party dependencies.',
    'pragma|python|agents|agentic|agentic ai|ai agents|ai agent|agentic systems|multi agent|multiagent|agent orchestration|orchestrate|framework|agent frameworks|open source|openai|anthropic|gemini|ollama|memory|personal projects');
  add('escalation', 'Donor Escalation Agent',
    'This support agent checks ticket status and cites policy text. It routes urgent or uncertain cases to people, showing how Biswajit designs human handoffs into agent workflows.',
    'donor escalation|donor escalation agent|agents|agent|agentic|tool use|tool calling|human in the loop|human review|human oversight|support agent|escalations|chatbot|policy|responsible ai|customer support|safety');
  add('sdlc', 'Agentic SDLC',
    'Eight GitHub Copilot agents coordinate requirements, implementation, testing and code review. Hooks block destructive commands and log handoffs.',
    'sdlc|agentic sdlc|multi agent|copilot|github copilot|coding agents|code review|software development|mcp|model context protocol|software delivery|developer tools|agent orchestration');
  add('bi', 'Conversational BI',
    'Conversational BI turns plain-language questions into SQL, corrects query errors and streams analysis from Databricks, PostgreSQL or DuckDB.',
    'conversational bi|business intelligence|text to sql|text2sql|nl2sql|sql|duckdb|postgres|postgresql|chromadb|structured data|databases|natural language processing|nlp|conversational ai');
  add('shield', 'PyShield',
    'PyShield checks AI-generated code offline using syntax trees, mutation testing and tests for sensitive data exposure. It runs without a model call.',
    'pyshield|py shield|offline|validation|testing|ci cd|mcp|security|software quality|mutation testing|coding assistant|code quality');
  add('benchmark', 'AI Workload Benchmark',
    'Biswajit built a workstation benchmark for sustained AI workloads, including local inference and LoRA fine-tuning under increasing load.',
    'ai workload benchmark|benchmarking|performance|inference|load testing|lora|hardware|local models|on device|edge ai');
  add('writing', 'Technical writing',
    'Biswajit documented 46 experiments behind Nirnaya-Flash. His articles also cover NLP, reasoning, search architecture and risks in AI-generated code.',
    'blog|articles|writing|publications|papers|medium|written|write ups|documentation|technical writing|experiments|communication|published');
  add('education', 'Education',
    'Biswajit earned a B.Tech in Mechanical Engineering at GIET University in 2021, with a CGPA of 8.24/10.',
    'education|degree|college|university|academic|graduation|graduate|b tech|btech|mechanical engineering|cgpa|gpa', false);
  add('education', 'Certifications',
    'Biswajit holds the Databricks Certified Generative AI Engineer Associate credential. AWS Certified Generative AI Developer – Professional is listed as in progress.',
    'certifications|certification|credentials|certified|certificates|certs|databricks certified|aws certified|certification status');
  add('contact', 'Contact Biswajit',
    'Email Biswajit at biswajit-mohapatra@hotmail.com or call +91 933-782-0819. His LinkedIn and GitHub profiles are in the Contact section.',
    'contact|email|phone|reach|linkedin|call|contact details|e mail|mobile number', false);
  add('contact', 'Location and opportunities',
    'Biswajit is based in Bengaluru, India, is open to travel and is interested in senior, lead and forward-deployed AI roles.',
    'location|based|where is|bangalore|bengaluru|india|travel|opportunities|available|availability|open to|looking for|hire|interested in|next role|role preferences', false);
  add('experience', 'Career path',
    'Biswajit started at Iamneo in 2022, moved into AI consulting at Ernst & Young in 2024 and joined Takeda as Senior AI Engineer in October 2025.',
    'timeline|work history|employment history|career path|career progression|past roles|past experience|previous roles|previously|previous companies|employers|companies|who has he worked for|where has he worked|where did he work|how many years|work experience', false);
  add('about', 'Professional background',
    'Biswajit is a Senior AI Engineer with more than four years building machine learning systems. He works with operations leaders to identify where AI can reduce costs or save staff time.',
    'who is|about yourself|about himself|tell me about biswajit|introduce|summary|professional background|professional experience|career|overview|experience|how long|years|seniority|senior ai engineer|profile|resume|cv|background|skills|expertise|specialise|specialize', false);

  add('skills-2', 'Production AI skills',
    'Biswajit lists MLflow for experiment tracking and model registration, GitHub Actions for CI/CD, and monitoring for model drift.',
    'mlops|llmops|model monitoring|drift|model registry|observability|tracing|mlflow|ml ops');
  // Preserve long-tail skills, with their original qualifiers, even without MiniLM.
  document.querySelectorAll('#skills details').forEach(group => {
    const title = group.querySelector('summary').textContent;
    const items = [...group.querySelectorAll('li')].map(item => item.textContent);
    const terms = items.flatMap(item => item.replace(/working knowledge/g, '').split(/[,()/&]/))
      .map(term => term.trim()).filter(term => term.length > 1);
    add(group.id, title, 'Listed skills include ' + items.slice(0, 3).join(' · ') + '.', terms.join('|'));
    facts[facts.length - 1].items = items;
  });
  add('takeda', 'Recent achievements · Takeda',
    'Biswajit designed WCO Coach with centre managers. The pilot covers 40% of US centres, and BioLife forecasts $1.74M in annual savings for a 240+ centre rollout. His Digital Donor Journey API supports about 500 self-service queries a month. His Data Protection service screens for personal and health information across 30+ internal apps.',
    'recent achievements|recent work|takeda highlights', false);
  return facts;
})();
