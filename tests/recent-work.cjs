// Run with node --test tests/recent-work.cjs. No browser or model download needed.
const {test} = require('node:test');
const assert = require('node:assert/strict');
global.window = {};
global.document = {querySelectorAll: () => []};
for (const file of ['evidence', 'search', 'conversation']) require('../assistant/' + file + '.js');
const {plan, search, passages} = window.portfolioSearch;
const biased = [passages.map(text => text.startsWith('Invoice Guard') ? 1 : 0)];
for (const text of ['what are his recent achivements?', 'What are his recent achievements?',
  'Latest accomplishments', 'What has he done lately?', 'What did he achieve at Takeda?']) {
  test(text, () => {
    const query = plan(text, false);
    for (const scores of [[], biased]) {
      const results = search(query, scores);
      assert.deepEqual(results.map(r => r.fact.source), ['takeda']);
      const {draft} = window.portfolioChat.draft(query, results, null, false);
      const wording = JSON.stringify(draft.sentences);
      for (const name of ['WCO Coach', 'Digital Donor Journey', 'Data Protection']) {
        assert(results[0].answer.includes(name) && wording.includes(name));
      }
      assert.match(results[0].answer, /forecasts .*\$1.74M/);
    }
  });
}
test('explicit employers and restricted questions retain precedence', () => {
  for (const [name, source] of [['EY','invoice'], ['Iamneo','iamneo']]) {
    assert.equal(search(plan('Recent achievements at ' + name, false), biased)[0].fact.source, source);
  }
  assert.deepEqual(search(plan('Recent achievements and expected salary?', false), biased), []);
});
