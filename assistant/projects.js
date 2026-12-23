// Build the index from the published page on every load. Relationships point
// to whole claims, so one sentence can answer several questions without copies.
window.portfolioProjects = (() => {
  const facets = ['problem','stakeholders','ownership','architecture','deployment','outcomes','measurement'];
  const statuses = new Set(['pilot','forecast','reported','adoption','measured','benchmark']);
  const all = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const text = el => el?.textContent.replace(/\s+/g, ' ').trim();
  const list = value => (value || '').split('|').map(s => s.trim()).filter(Boolean);
  const words = value => (value || '').split(/\s+/).filter(Boolean);
  const report = value => value.replace(/I also build (.+?) and write about my experiments/g,'Biswajit also builds $1 and writes about his experiments')
    .replace(/\bI’ve\b/g, 'Biswajit has').replace(/\bI’m\b/g,'Biswajit is')
    .replace(/\bI (now )?(lead|work|guide|own|build|test|start|stay)\b/g,'Biswajit $1$2s')
    .replace(/\bI\b/g, 'Biswajit').replace(/\bme\b/g, 'him').replace(/\bMy\b/g,'His');

  const projects = new Map();
  const elements = new Map();
  for (const el of all('[data-fact]')) {
    const [id, field] = el.dataset.fact.split('.');
    if (!elements.has(id)) elements.set(id, new Map());
    const group = elements.get(id);
    // Ambiguous identifiers must never select a value by document order.
    group.set(field, group.has(field) ? null : el);
  }
  for (const copy of all('[data-copy]')) {
    const [id, field] = copy.dataset.copy.split('.');
    copy.textContent = text(elements.get(id)?.get(field)) || '';
  }

  // Placeholders can read only the current project's own visible values.
  function statement(el, group) {
    const value = text(el);
    if (!value || el.dataset.param) return;
    if (!el.dataset.statement) return el.tagName === 'DD' ? undefined : report(value);
    let valid = true;
    const sentence = el.dataset.statement.replace(/\{(\w+)\}/g, (_,key) => {
      if (key === 'value') return value.replace(/^~/, 'about ').replace(/\s*→\s*/, ' to ');
      const param = group.get(key);
      if (!param?.dataset.param || !text(param)) valid = false;
      return text(param) || '';
    });
    if (valid && el.dataset.statement.includes('{value}')) return report(sentence);
  }

  function collect(el) {
    const {project, aliases, stage, terms, topic} = el.dataset;
    const key = project || el.dataset.fact?.split('.')[0] || el.id;
    const source = el.closest('[id]');
    const name = el.dataset.name || topic || text(el.querySelector('h3') || el)?.replace(/\.$/,'');
    if (!source || !key || !name || projects.has(key)) return;
    const employer = el.closest('.job')?.dataset.employer;
    const group = elements.get(key) || new Map();
    if (!group.size && el.matches('.project')) group.set('intro', el.querySelector('p'));
    const claims = [];
    for (const [id, node] of group) {
      if (!node) continue;
      const content = statement(node, group);
      const {rel, status, requires, highlight} = node.dataset;
      if (!content || (status && !statuses.has(status))) continue;
      const links = new Set(words(rel || id).filter(f => facets.includes(f)));
      if (status) links.add('measurement');
      claims.push({id, text:content, facets:[...links], status, node, measure:node.dataset.measure, focus:node.dataset.focus,
        terms:list(node.dataset.terms), requires:words(requires), highlight:highlight === 'true'});
    }
    // Only admit self-contained prerequisites. An incomplete KPI cannot be
    // retrieved by search, the model or a follow-up without its qualifiers.
    const valid = claims.filter(c => c.requires.every(id => claims.some(x => x.id === id && !x.requires.length)));
    if (!valid.length) return;
    const relations = Object.fromEntries(facets.map(f => [f, valid.filter(c => c.facets.includes(f))]));
    const tags = text(el.querySelector('.tags'));
    projects.set(key, {
      key, name, aliases:list(aliases), stage, employer, source:source.id,
      title: [name,employer].filter(Boolean).join(' · '), claims:valid, relations,
      terms: [name,...list(aliases),...list(terms),...list(tags?.replaceAll('·','|')), ...valid.flatMap(c => c.terms)],
      role:true, anchor:el.closest('li') || source,
      answer:valid.map(c => c.text).join(' ')
    });
  }
  all('[data-project], .project, .feature, [data-topic]').forEach(collect);

  function includeContext(project, selected) {
    const result = new Set();
    for (const claim of selected) {
      for (const id of claim.requires) result.add(project.claims.find(c => c.id === id));
      result.add(claim);
    }
    return [...result];
  }
  return {projects, facets, report, elements, includeContext};
})();
