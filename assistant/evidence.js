// Read the same text visitors see, including collapsed stories. These IDs identify
// facets, never recruiter input. Missing fields drop out instead of using stale copy.
window.portfolioEvidence = (() => {
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const text = el => el?.textContent.replace(/\s+/g, ' ').trim();
  const read = selector => all(selector).map(text).filter(Boolean);
  const {projects, elements, report, includeContext} = window.portfolioProjects;
  const data = {};
  for (const [key,group] of elements) {
    if (!projects.has(key)) data[key] = Object.fromEntries(Array.from(group, ([id,el]) => [id,text(el)]));
  }
  const highlights = Array.from(projects.values()).filter(p => p.claims.some(c => c.highlight));
  data.recent = Object.fromEntries(highlights.map(p => [
    p.key, includeContext(p,p.claims.filter(c => c.highlight)).map(c => c.text).join(' ')
  ]));
  const jobs = all('.job').map(job => ['.position','.company h3','.date'].map(s => text(job.querySelector(s))).join(' · '));
  if (jobs.length) data.career = {intro: jobs[0] + '.', history: jobs.slice(1).join('. ') + '.'};
  if (jobs.length && data.lead) data.lead.position = jobs[0] + '.';
  const degree = read('.degree h3, .degree p');
  if (degree.length) data.education = {intro: degree.join(' · ') + '.'};
  const certs = read('#education li');
  if (certs.length) data.cert = {intro: certs.join(' · ') + '.'};
  const contacts = read('#contact .email, #contact [href^="tel:"]');
  if (contacts.length) data.contact = {intro: 'You can reach Biswajit at ' + contacts.join(' or ') + '.'};
  data.location = {intro: read('#contact p')[0]};
  const articles = read('.article h3');
  if (articles.length) data.writing = {intro: articles.join(' · ')};
  const facts = Array.from(projects.values());
  function add(key, source, title, terms, role = true) {
    const fields = Object.fromEntries(Object.entries(data[key] || {}).filter(([,v]) => v).map(([k,v]) => [k, report(v)]));
    const answer = Object.values(fields).join(' ');
    if (!answer) return;
    facts.push({key, source, title, answer, fields, role, terms: terms.split('|')});
  }
  add('lead', 'takeda', 'Leading AI delivery',
    'team leadership|technical leadership|people leadership|direct reports|team size|stakeholder management|management experience|team management|leadership|mentoring|team lead|managing people|founding engineer|founding|current role|responsibilities|product ownership|priority|roadmap|priorities|prioritization|lead a team');
  add('writing', 'writing', 'Technical writing',
    'blog|articles|writing|publications|papers|medium|written|write ups|documentation|technical writing|experiments|communication|published');
  add('education', 'education', 'Education',
    'education|degree|college|university|academic|graduation|graduate|b tech|btech|bachelor of technology|bachelor s degree|bachelor|cgpa|gpa', false);
  add('cert', 'education', 'AI certifications and training',
    'certifications|certification|credentials|certified|certificates|certs|databricks certified|aws certified|certification status|cert|certified in|accreditation|badges|badges earned|aws certification');
  add('contact', 'contact', 'Contact Biswajit',
    'contact|email|phone number|reach him|linkedin|call him|contact details|e mail|mobile number', false);
  add('location', 'contact', 'Location and travel',
    'location|based|where is|bangalore|bengaluru|india|travel|travel readiness|willing to travel|based out of|city|where does he live|geography|geographic location|location preference', false);
  add('career', 'experience', 'Career path',
    'timeline|work history|employment history|career path|career progression|past roles|past experience|previous roles|previously|previous companies|employers|companies|who has he worked for|where has he worked|where did he work|how many years|work experience|tenure|job changes|years at|employment dates|when did|join date|stability|job hopping|career trajectory|career journey|previous company|career moves|previous employer|moved from', false);
  add('about', 'about', 'Professional background',
    'who is|about yourself|about himself|tell me about biswajit|introduce|summary|professional background|professional experience|career|overview|experience|how long|years|seniority|senior ai engineer|profile|resume|cv|background|skills|expertise|specialise|specialize|yoe|total experience|overall experience|years of experience|how experienced|domain experience|elevator pitch|walk me through|professional summary|career summary|introduce yourself|tell me about him|who is he|quick intro|short bio|seniority level|what does he do|industries|industry experience', false);
  add('recent', 'takeda', 'Recent achievements · Takeda',
    'recent achievements|recent work|takeda highlights', false);
  for (const fact of facts) {
    if (!fact.claims) fact.employer = document.getElementById(fact.source)?.dataset.employer;
  }
  for (const group of all('#skills details')) {
    const title = text(group.querySelector('summary'));
    const items = all('li', group).map(text);
    const terms = items.flatMap(item => item.replace(/working knowledge/g, '').split(/[,()/&·]/))
      .map(term => term.trim()).filter(term => term.length > 1);
    data[group.id] = {intro: items.join(' · ')};
    if (!items.length) continue;
    add(group.id, group.id, title, [title,...terms].join('|'));
    facts.at(-1).items = items;
  }
  return facts;
})();
