const {test} = require('node:test');
const assert = require('node:assert/strict');
const load = require('./load.cjs');
const page = require('node:fs').readFileSync(require.resolve('../index.html'),'utf8');
const original = load();

function ask(q, env = original, role = false, last = null) {
  const {plan,search,continuation} = env.portfolioSearch;
  const question = plan(q,role);
  const follow = continuation(question,last);
  const rows = follow ? [last.top] : search(question);
  return rows.map(row => {
    const spec = env.portfolioChat.draft(question,[row],last,follow);
    return {top:row, question:q, key:row.fact.key, answer:spec.draft.evidence, unknown:spec.unknown,
      used:spec.claims.map(c => c.id), statuses:spec.claims.map(c => c.status).filter(Boolean)};
  });
}
test('all published projects expose the same relations, including unknowns',()=>{
  const {projects,facets} = original.portfolioProjects;
  assert.ok(projects.size >= 18);
  for (const p of projects.values()) {
    assert.deepEqual(Object.keys(p.relations), facets);
    assert(p.claims.length && p.source);
    assert.equal(new Set(p.claims.map(c=>c.id)).size,p.claims.length);
    for (const c of p.claims) {
      assert(c.facets.length, p.key+'.'+c.id);
      for (const id of c.requires) assert(p.claims.some(s=>s.id===id));
    }
  }
  assert.equal(projects.get('rag').relations.deployment.length,0);
  assert.equal(projects.get('wco').stage,'pilot');
  assert(projects.get('donor').relations.measurement.some(c=>c.status==='adoption'));
});
test('one compound question selects several facts of one project',()=>{
  const [a] = ask('Who funded Digital Donor Journey, what did he own, where was it deployed and how much adoption did it see?');
  for (const marker of ['Head of Business Operations','architecture and deployment','WebSocket','500 self-service']) assert(a.answer.includes(marker),a.answer);
  assert(!a.answer.includes('Invoice Guard'));
  assert.deepEqual(a.statuses,['adoption']);
});
test('measurement comparisons preserve provenance, denominator and scope',()=>{
  const rows = ask('Compare actual savings with projected savings');
  const forecast = rows.find(a=>a.key==='wco');
  const actual = rows.find(a=>a.key==='invoice');
  assert.match(forecast.answer,/40%.*\n.*240\+.*forecasts.*1\.74M/);
  assert(!forecast.answer.includes('$2M'));
  assert.match(actual.answer,/measured.*\$2M/);
  assert(!actual.answer.includes('forecasts'));
  const [heldOut] = ask('What was the accuracy of Nirnaya-Flash?');
  assert.match(heldOut.answer,/77\.1%.*98\.6%.*21\.7%/);
});
test('recommendations cannot borrow the result of a sibling project at the same employer',()=>{
  const [neo] = ask('How many hours did Neo-screener save?');
  assert(!neo.answer.includes('20 hours'));
  assert.match(neo.unknown,/confirm/);
  assert.match(ask('What were the outcomes for reporting automation?')[0].answer,/20 hours/);
  const [sop] = ask('Did SOP Navigator reach production?');
  assert.match(sop.unknown,/deployment/);
  assert.doesNotMatch(sop.answer,/overpayments|Lambda|recall/);
});
test('follow-up reuses the project but a named project overrides it',()=>{
  const [last] = ask('Digital Donor Journey');
  const [deploy] = ask('Where was it deployed?',original,false,last);
  assert.match(deploy.answer,/AWS Lambda/);
  const [next] = ask('What about WCO Coach and its stakeholders?',original,false,deploy);
  assert.equal(next.key,'wco');
  assert.match(next.answer,/plasma centre managers/);
  assert(!next.answer.includes('Lambda'));
});
test('missing scope removes dependent figures from retrieval and recent highlights',()=>{
  const env=load(page.replace('data-fact="wco.scope"',''));
  assert(!env.portfolioSearch.passages.join(' ').includes('$1.74M'));
  assert(!ask('WCO Coach savings',env)[0].answer.includes('$1.74M'));
  const withoutPilot=load(page.replace('data-fact="wco.pilot"',''));
  assert(!withoutPilot.portfolioSearch.passages.join(' ').includes('$1.74M'));
});
test('new project, aliases, relationships and changed values require no JS registration',()=>{
  const html=page.replace('</main>',`
    <article class="project" id="demo" data-aliases="Queue demo">
      <h3>Example Queue</h3>
      <p data-fact="demo.problem">Travel agents waited for batch updates.</p>
      <p data-fact="demo.stakeholders">The users were travel agents.</p>
      <p data-fact="demo.ownership">I owned the demo.</p>
      <p data-fact="demo.architecture">I built a Fluvio event stream.</p>
      <p data-fact="demo.deployment">I deployed to a test cluster.</p>
      <p data-fact="demo.outcomes" data-status="forecast">The forecast was 42 requests per day.</p>
    </article></main>`);
  const env=load(html);
  assert.equal(env.portfolioProjects.projects.get('demo').relations.measurement[0].status,'forecast');
  const [result]=ask('What problem did Queue demo solve, how was it deployed and what were the outcomes?',env);
  assert.match(result.answer,/batch updates[\s\S]*test cluster[\s\S]*42 requests/);
  assert.equal(ask('Fluvio event stream',env,true)[0].key,'demo');
  const edited=load(html.replace('42 requests','67 requests'));
  assert.match(ask('Example Queue results',edited)[0].answer,/67 requests/);
  assert(!edited.portfolioSearch.passages.join(' ').includes('42 requests'));
});
test('tool and employer joins distinguish deployed services from designs',()=>{
  assert.deepEqual(ask('Which projects were deployed on AWS?').map(r=>r.key).sort(), ['donor','invoice']);
  const db=ask('Which projects used Databricks at Takeda?');
  assert.deepEqual(db.map(r=>r.key).sort(), ['donor','wco']);
  assert(db.every(r=>r.answer.includes('Databricks')));
});
test('all generated follow-up buttons preserve project identity',()=>{
  const {continuation,plan}=original.portfolioSearch;
  for (const top of original.portfolioProjects.projects.values()) {
    const used=[];
    for (const rel of Object.values(top.relations)) {
      const suggestion=original.portfolioChat.suggest({top:{fact:top},used});
      if (suggestion) assert(continuation(plan(suggestion),{top:{fact:top}}),suggestion);
      used.push(...rel.map(c=>c.id));
    }
  }
});
