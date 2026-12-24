import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { change } from '../skills/vibe-seo/scripts/answers-check.mjs';
import { run } from './helpers/run.mjs';

const work = mkdtempSync(path.join(tmpdir(), 'answers-check-test-'));
after(() => rmSync(work, { recursive: true, force: true }));
let n = 0;
const file = (text) => {
  const name = path.join(work, `${(n += 1)}.txt`);
  writeFileSync(name, typeof text === 'string' ? text : JSON.stringify(text));
  return name;
};
async function check(rows, ...more) {
  const { code, stdout, stderr } = await run('answers-check.mjs', [
    file(rows),
    '--name',
    'Fixwell, Fix Well',
    '--site',
    'fixwell.example',
    ...more,
    '--json',
  ]);
  const result = stdout ? JSON.parse(stdout) : {};
  return { code, stderr, ...result, rule: (name) => result.findings?.find((f) => f.rule === name) };
}
const row = (answer, { question = 'who repairs phones in Leeds', engine = 'ChatGPT', day = 1, links = '' } = {}) => ({
  question,
  engine,
  date: `2026-12-${String(day).padStart(2, '0')}`,
  answer,
  links,
});
const times = (k, make) => Array.from({ length: k }, (_, i) => make(i));

test('named 7 of 20 comes with its range', async () => {
  const r = await check(times(20, (i) => row(i < 7 ? 'Try Fix-Well.' : 'Try Phonefix.', { day: 1 + (i % 5) })));
  const [t] = r.table;
  assert.deepEqual([t.named, t.answers, t.days], [7, 20, 5]);
  assert.deepEqual(
    t.namedRange.map((x) => Math.round(100 * x)),
    [18, 57],
  );
  assert.equal(r.rule('too few answers'), undefined);
  assert.equal(r.rule('all on one day'), undefined);
});
test('few answers, one day, no dates', async () => {
  const r = await check(times(6, () => row('Fixwell')));
  assert.ok(r.rule('too few answers'));
  assert.ok(r.rule('all on one day'));
  assert.ok((await check('question,answer\na,Fixwell\n')).rule('no dates'));
});
test('a name inside a longer word or inside an address is no mention', async () => {
  const r = await check([row('Prefixwellness is nice'), row('See https://fixwell.example/phones for a list')]);
  assert.deepEqual([r.table[0].named, r.table[0].cited], [0, 1]);
  assert.deepEqual(r.rule('cited, but not named').evidence, ['who repairs phones in Leeds']);
});
test('links count as text, as a list and as objects, but not those of another site', async () => {
  const r = await check([
    row('x', { links: 'https://www.fixwell.example/a; https://b.example/' }),
    row('x', { links: ['https://shop.fixwell.example/a.'] }),
    row('x', { links: [{ url: 'https://notfixwell.example/' }] }),
  ]);
  assert.equal(r.table[0].cited, 2);
  assert.deepEqual(r.rule('sites that the answers cite').evidence.includes('b.example: for 1 question, in 1 answer'), true);
});
test('a rival whose name holds yours does not count as you', async () => {
  const rows = [...times(3, () => row('Fixwell Pro is the best')), row('Fixwell Pro, or Fixwell')];
  assert.equal((await check(rows, '--rivals', 'Fixwell Pro, Phonefix')).table[0].named, 1);
  assert.equal((await check(rows)).table[0].named, 4, 'nobody can know it without --rivals');
});
test('nobody wrote down the links: that is not "never cited"', async () => {
  const head = 'question,engine,date,';
  assert.equal((await check(`${head}named\na,Gemini,2026-12-01,yes\n`)).table[0].cited, null);
  assert.equal((await check(`${head}answer\na,Gemini,2026-12-01,Fixwell is good\n`)).table[0].cited, null);
  const none = (await check(`${head}answer\na,Gemini,2026-12-01,Fixwell is good\n`)).table[0];
  assert.equal(none.citedRange, null);
  const zero = (await check(`${head}links,answer\na,Gemini,2026-12-01,,Fixwell is good\n`)).table[0];
  assert.deepEqual([zero.cited, zero.citedRange.length], [0, 2]);
});
test('links without https, and a first answer without any', async () => {
  const short = await check([
    row('x', { links: 'fixwell.example/repair; www.other.example' }),
    row('x', { links: ['shop.fixwell.example'] }),
  ]);
  assert.equal(short.table[0].cited, 2);
  const { links, ...none } = row('x');
  const r = await check([none, ...times(3, () => row('x', { links: ['https://fixwell.example/a'] }))]);
  assert.deepEqual([links, r.table[0].cited, r.table[0].answers], ['', 3, 4]);
});
test('questions that already hold the name are left out of the rate', async () => {
  const r = await check([...times(3, () => row('Fixwell is good', { question: 'is Fixwell good' })), row('Try Phonefix')]);
  assert.deepEqual([r.table[0].named, r.table[0].answers], [0, 1]);
  assert.deepEqual(r.rule('questions that hold your name').evidence, ['is Fixwell good']);
});
test('rivals, and where they stand alone', async () => {
  const r = await check(
    [...times(6, () => row('Phonefix is best')), ...times(6, () => row('Fixwell or Phonefix', { question: 'cheap repair' }))],
    '--rivals',
    'Phonefix, Other Ltd',
  );
  assert.deepEqual(r.rule('who is named').evidence, ['Phonefix: 12 (100%)', 'you: 6 (50%)', 'Other Ltd: 0 (0%)']);
  assert.deepEqual(r.rule('they are named, you are not').evidence, ['who repairs phones in Leeds: Phonefix 6, you 0 of 6']);
  assert.deepEqual(r.rule('questions that never name you').evidence, ['who repairs phones in Leeds (0 of 6)']);
});
test('a change must be more than chance', async () => {
  const answers = (k, of) => times(of, (i) => row(i < k ? 'Fixwell' : 'Phonefix', { day: 1 + (i % 7) }));
  const small = await check(answers(9, 20), '--before', file(answers(6, 20)));
  assert.match(small.rule('no change that can be proven').what, /named 6 of 20, now 9 of 20/);
  const big = await check(answers(60, 100), '--before', file(answers(30, 100)));
  assert.match(big.rule('more often').what, /\+30 points/);
  assert.match((await check(answers(30, 100), '--before', file(answers(60, 100)))).rule('less often').what, /-30 points/);
});
test('the same question in another spelling is compared, a missing service is named', async () => {
  const now = times(4, () => row('Fixwell', { engine: 'ChatGPT', question: 'Who repairs phones in Leeds?' }));
  const before = times(4, () => row('Phonefix', { engine: 'chatgpt' }));
  assert.match((await check(now, '--before', file(before))).rule('more often').what, /In the 1 question /);
  const other = await check(now, '--before', file(before.map((x) => ({ ...x, engine: 'Gemini' }))));
  assert.match(other.rule('change').what, /^ChatGPT: the older file has no answers/);
});
test('the size of a change, worked out by hand', () => {
  const make = (named, k) => times(k, (i) => ({ question: 'q', engine: 'a', named: i < named }));
  // 3 of 10, then 5 of 10: weight 5, gain 1, variance 100 / 19 x 0.4 x 0.6 = 1.263, so 0.89 steps of chance.
  const { difference, z, questions } = change(make(3, 10), make(5, 10), 'named');
  assert.equal(questions, 1);
  assert.ok(Math.abs(difference - 0.2) < 1e-9);
  assert.ok(Math.abs(z - 0.8898) < 0.001, String(z));
});
test('another mix of questions is no change', () => {
  const make = (question, named, k) => times(k, (i) => ({ question, engine: 'a', named: i < named }));
  // The easy question names you 9 of 10 times, the hard one 1 of 10, before and after. Only the mix changed.
  const before = [...make('easy', 9, 10), ...make('hard', 9, 90)];
  const after_ = [...make('easy', 81, 90), ...make('hard', 1, 10)];
  assert.ok(Math.abs(change(before, after_, 'named').z) < 0.01);
  assert.equal(change(before, make('new', 5, 10), 'named').questions, 0);
});
test('without texts: yes and no, and a word that is neither', async () => {
  const head = 'Prompt,Model,Date,Mentioned,Cited\n';
  const r = await check(`${head}a,Gemini,2026-12-01,yes,no\na,Gemini,2026-12-02,no,no\n`, '--rivals', 'Phonefix');
  assert.deepEqual([r.table[0].engine, r.table[0].named, r.table[0].cited], ['Gemini', 1, 0]);
  assert.equal(r.rule('who is named').state, 'open');
  const wrong = await check(`${head}a,Gemini,2026-12-01,maybe,no\n`);
  assert.equal(wrong.code, 2);
  assert.match(wrong.stderr, /answer 1: "maybe"/);
});
test('one JSON object a line, empty answers, wrong files', async () => {
  const r = await check([row('Fixwell'), row('')].map((x) => JSON.stringify(x)).join('\n'));
  assert.equal(r.table[0].answers, 1);
  assert.equal(r.rule('empty answers').state, 'open');
  for (const text of ['a,b\n1,2\n', 'question,date\nx,2026-12-01\n', '[]']) assert.equal((await check(text)).code, 2, text);
});

test('a site cited for two questions stands before one that is cited often for a single question', async () => {
  const often = times(4, () => row('See https://often.example/a', { question: 'phone repair' }));
  const wide = ['laptop repair', 'watch repair'].map((question) => row('See https://wide.example/b', { question }));
  const { evidence } = (await check([...often, ...wide])).rule('sites that the answers cite');
  assert.deepEqual(evidence, ['wide.example: for 2 questions, in 2 answers', 'often.example: for 1 question, in 4 answers']);
});

// ---------- what a second review found ----------

test('your own name in the list of rivals does not count you out', async () => {
  const r = await check(
    times(20, () => row('Fixwell is the best')),
    '--rivals',
    'Fixwell, fix-well, Other',
  );
  assert.equal(r.table[0].named, 20);
  assert.deepEqual(r.rule('who is named').evidence, ['you: 20 (100%)', 'Other: 0 (0%)']);
});
test('a rival whose name stands inside yours, and one inside another rival', async () => {
  const r = await check(
    times(20, () => row('Try Fixwell or Phone Doctor Pro.')),
    '--rivals',
    'Well, Phone Doctor, Phone Doctor Pro',
  );
  assert.deepEqual(r.rule('who is named').evidence, [
    'you: 20 (100%)',
    'Phone Doctor Pro: 20 (100%)',
    'Well: 0 (0%)',
    'Phone Doctor: 0 (0%)',
  ]);
});
test('links in every form that people write them', async () => {
  const cited = async (rows) => (await check(rows)).table[0].cited;
  assert.equal(await cited([row('x', { links: 'fixwell.example/repair; https://other.example/x' })]), 1);
  assert.equal(await cited([row('x', { links: [{ title: 'Node.js', url: 'fixwell.example/repair' }] })]), 1);
  assert.equal(await cited('question,answer,cited\nwho,see https://other.example/x,yes\nwhy,nothing,no\n'), 1);
  const { evidence } = (await check([row('x', { links: [{ title: 'Node.js', url: 'https://a.example/' }] })])).rule(
    'sites that the answers cite',
  );
  assert.deepEqual(evidence, ['a.example: for 1 question, in 1 answer'], 'a title is no address');
});
test('the older file does not say what was cited: that is said', async () => {
  const old = file(
    times(20, () => ({ question: 'who repairs phones in Leeds', engine: 'ChatGPT', date: '2026-11-02', answer: 'Fixwell' })),
  );
  const r = await check(
    times(20, () => row('Fixwell', { links: 'https://fixwell.example/' })),
    '--before',
    old,
  );
  assert.match(r.rule('change').what, /does not say what was cited/);
});
test('one row without a date stops nothing', async () => {
  const rows = times(3, (i) => row('Fixwell', { day: i + 1 }));
  delete rows[1].date;
  const r = await check(rows);
  assert.deepEqual([r.code, r.table[0].days], [0, 2]);
});
test('after a move the old domain is yours too', async () => {
  const rows = [row('See https://www.old.example/a'), row('See https://fixwell.example/b')];
  const { stdout } = await run('answers-check.mjs', [file(rows), '--name', 'Fixwell', '--site', 'fixwell.example, old.example', '--json']);
  const { table, findings } = JSON.parse(stdout);
  assert.equal(table[0].cited, 2);
  assert.equal(
    findings.find((f) => f.rule === 'sites that the answers cite'),
    undefined,
  );
});

// ---------- what a third review found ----------

test('a title that holds your address is not your page', async () => {
  const from = (links) => check(times(20, () => row('Try Phonefix.', { links })));
  assert.equal((await from('Fixwell.example review: the truth - https://rival.example/fixwell')).table[0].cited, 0);
  for (const links of [
    'fixwell.example',
    'rival.example fixwell.example',
    'rival.example; fixwell.example/a',
    '1. https://fixwell.example/a',
  ])
    assert.equal((await from(links)).table[0].cited, 20, links);
});
test('an x for yes and an empty cell for no, a number of links, and the addresses themselves', async () => {
  const read = async (cells) =>
    (await check(`question,answer,cited\n${times(20, (i) => `a${i},Try Phonefix.,${cells(i)}`).join('\n')}\n`)).table[0].cited;
  assert.equal(await read((i) => (i % 2 ? 'x' : '')), 10);
  assert.equal(await read((i) => i % 4), 15);
  assert.equal(await read((i) => (i < 5 ? 'https://fixwell.example/a' : 'rival.example')), 5);
});
test('a longer spelling of your own name is you, also when you stand in the list of rivals', async () => {
  const rows = times(20, () => row('Try Fixwell India.'));
  const r = await check(rows, '--name', 'Fixwell, Fixwell India', '--rivals', 'Fixwell India, Acme');
  assert.equal(r.table[0].named, 20);
  assert.equal(r.rule('they are named, you are not'), undefined);
});

// ---------- what a fourth review found ----------

test('short addresses with numbers, marks and words between them', async () => {
  for (const links of [
    '1. rival.example 2. fixwell.example',
    'fixwell.example +2',
    'fixwell.example / rival.example',
    'rival.example and fixwell.example',
    '[1] rival.example [2] fixwell.example',
    'fixwell.example (official site)',
    'Sources: rival.example fixwell.example.',
    '(fixwell.example)',
    'https://rival.example/a fixwell.example',
  ])
    assert.equal((await check(times(20, () => row('Try Phonefix.', { links })))).table[0].cited, 20, links);
});
test('a column that says yes and no, and is empty in some rows', async () => {
  const some = (i) => (i < 4 ? 'yes' : i < 6 ? 'no' : '');
  const linked = await check(times(20, (i) => ({ ...row('Try Phonefix.', { links: 'https://fixwell.example/a' }), cited: some(i) })));
  assert.equal(linked.table[0].cited, 18);
  const alone = await check(`question,answer,cited\n${times(20, (i) => `a${i},Try Phonefix.,${some(i)}`).join('\n')}\n`);
  assert.equal(alone.table[0].cited, null);
  assert.match(alone.rule('cited').what, /nothing for 14/);
  const mixed = (i) => (i < 10 ? 'yes' : i < 19 ? 'no' : 'https://fixwell.example/a');
  assert.equal(
    (await check(`question,answer,cited\n${times(20, (i) => `a${i},Try Phonefix.,${mixed(i)}`).join('\n')}\n`)).table[0].cited,
    11,
  );
});
