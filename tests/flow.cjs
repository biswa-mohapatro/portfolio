const {test} = require('node:test');
const assert = require('node:assert/strict');
const {portfolioFlow:flow} = require('./load.cjs')();

function response(row) {
  return {choices:1, text:row.answer, used:row.spec.claims.map(c => c.id)};
}
function exercise(text, overrides = {}) {
  const events = [];
  const done = flow.run({
    signal:new AbortController().signal, role:false, text,
    embed:async queries => queries.map(() => []),
    generate:async row => response(row),
    update:({phase,answers}) => events.push(phase + (phase === 'compose' ? answers.length : '')),
    ...overrides
  });
  return {events,done};
}

test('progress waits for retrieval and completion, with no artificial delays', async () => {
  const lookup = Promise.withResolvers();
  const answer = Promise.withResolvers();
  const {events,done} = exercise('What is the business impact of WCO Coach?',{
    embed:() => lookup.promise, generate:row => answer.promise.then(() => response(row))
  });
  assert.deepEqual(events,['interpret','retrieve']);
  lookup.resolve([[]]);
  await Promise.resolve();
  assert.deepEqual(events,['interpret','retrieve','compose0']);
  answer.resolve();
  const state = await done;
  assert.equal(state.method,'semantic');
  assert.deepEqual(events,['interpret','retrieve','compose0','done']);
  assert.match(state.focus,/WCO Coach.*Results/);
  assert.match(state.answers[0].text,/40%.*forecasts.*1.74M/);
});

test('resolved follow-ups skip a second global lookup but still use the decoder', async () => {
  const first = await exercise('Tell me about Digital Donor Journey').done;
  const last = {top:first.results[0], used:first.answers[0].used, question:'Digital Donor Journey'};
  const state = await exercise('How was it deployed?',{last,embed:assert.fail}).done;
  assert.equal(state.method,'context');
  assert.match(state.focus,/Follow-up on Digital Donor Journey.*Deployment/);
  assert.match(state.answers[0].text,/AWS Lambda/);
});

test('three responsibility examples emit separate composition events', async () => {
  const {events,done} = exercise('Build RAG with evaluation. Lead customer delivery. Deploy on AWS. Fine-tune models.',{role:true});
  const state = await done;
  assert.deepEqual(events,['interpret','retrieve','compose0','compose1','compose2','done']);
  assert.equal(new Set(state.results.slice(0,3).map(r=>r.fact.key)).size,3);
  assert.equal(state.answers.length,3);
});
test('privacy and missing sources cannot trigger generation', async () => {
  const blocked = exercise('What is his expected CTC?',{embed:assert.fail,generate:assert.fail});
  assert.equal((await blocked.done).results.length,0);
  assert.deepEqual(blocked.events,['interpret','done']);
  const unknown = exercise('Xyzzy foobarbaz?',{generate:assert.fail});
  assert.equal((await unknown.done).results.length,0);
  assert.deepEqual(unknown.events,['interpret','retrieve','done']);
});
test('keyword search and interrupted generation retain all selected excerpts', async () => {
  const fallback = await exercise('WCO Coach savings',{embed:async()=>null,generate:assert.fail}).done;
  assert.equal(fallback.method,'keywords');
  assert.match(fallback.results[0].answer,/forecasts/);
  const partial = await exercise('Customer delivery, Databricks, SQL and RAG evaluation',{
    role:true,generate:async(row,question,index) => index ? null : response(row)
  }).done;
  assert.equal(partial.answers.length,1);
  assert(partial.results.length >= 3);
});
test('incomplete generations cannot drop qualifiers or claim successful generation', async () => {
  const state = await exercise('WCO Coach savings',{
    generate:async row=>({...response(row),used:['amount']})
  }).done;
  assert.equal(state.answers.length,0);
  assert.match(state.results[0].answer,/40%.*forecasts/);
});
test('an edited or closed request cannot deliver a stale answer', async () => {
  const controller = new AbortController();
  const {events,done} = exercise('What did he deliver at Takeda?',{
    signal:controller.signal,embed:async()=>{controller.abort(); return [[]];}, generate:assert.fail
  });
  assert.equal(await done,undefined);
  assert.deepEqual(events,['interpret','retrieve']);
});
test('a correct claim ID cannot mask a changed figure',async () => {
  const state = await exercise('WCO Coach savings',{
    generate:async row=>({...response(row),text:row.answer.replace('$1.74M','$90M')})
  }).done;
  assert.equal(state.answers.length,0);
  assert.match(state.results[0].answer,/1\.74M/);
});
test('a slow decoder can stop after one card without losing the other evidence',async () => {
  const {events,done} = exercise('Customer delivery, Databricks, SQL and RAG evaluation',{
    role:true,canWrite:count=>count===0
  });
  const state = await done;
  assert.equal(state.answers.length,1);
  assert(state.results.length>=3);
  assert.deepEqual(events,['interpret','retrieve','compose0','done']);
});
test('customer training is distinct from training a model', async () => {
  const state = await exercise('Train customers on new tools',{role:true}).done;
  assert(state.results.some(row => row.fact.key === 'enablement'));
  assert(!state.results.some(row => row.fact.key === 'nirnaya'));
});
