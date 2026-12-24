import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { run } from './helpers/run.mjs';
import { page, serve } from './helpers/site.mjs';

const work = mkdtempSync(path.join(tmpdir(), 'bots-check-test-'));
after(() => rmSync(work, { recursive: true, force: true }));

async function check(robots, t, { extra = [], home = page() } = {}) {
  const { origin } = await serve({ '/': home, ...(robots === null ? {} : { '/robots.txt': robots }) }, t);
  const { code, stdout, stderr } = await run('bots-check.mjs', [origin, '--json', ...extra]);
  assert.ok(stdout, stderr);
  const result = JSON.parse(stdout);
  return {
    code,
    ...result,
    shut: result.table.filter((b) => b.allowed === false).map((b) => b.bot),
    rule: (name) => result.findings.find((f) => f.rule === name),
  };
}

test('no robots.txt: all may read', async (t) => {
  const r = await check(null, t);
  assert.deepEqual([r.code, r.shut], [0, []]);
});
test('training off, search on: nothing to fix', async (t) => {
  const r = await check(
    'User-agent: *\nDisallow: /cart\n\nUser-agent: GPTBot\nUser-agent: ClaudeBot\nUser-agent: Google-Extended\nUser-agent: CCBot\nDisallow: /\n',
    t,
  );
  assert.deepEqual(r.shut, ['GPTBot', 'ClaudeBot', 'Google-Extended', 'CCBot']);
  assert.ok(!r.findings.some((f) => ['fail', 'look'].includes(f.state)));
  assert.match(r.rule('Google-Extended').what, /AI Overviews/);
});
test('the shared name for "do not train" is read, and "*" does not set it', async (t) => {
  assert.match((await check('User-agent: __usage_ai-training\nDisallow: /\n', t)).rule('training').what, /__usage_ai-training/);
  assert.equal((await check('User-agent: *\nDisallow: /cart\n', t)).rule('training'), undefined);
});
test('search bots shut out by mistake', async (t) => {
  const r = await check('User-agent: OAI-SearchBot\nUser-agent: PerplexityBot\nDisallow: /\n', t);
  assert.deepEqual(r.shut, ['OAI-SearchBot', 'PerplexityBot']);
  assert.equal(r.rule('search bots shut out').state, 'look');
});
test('Google shut out: exit code 1', async (t) => assert.equal((await check('User-agent: *\nDisallow: /\n', t)).code, 1));
test('Applebot follows the rules for Googlebot when it has none', async (t) =>
  assert.ok((await check('User-agent: Googlebot\nDisallow: /\n', t)).shut.includes('Applebot')));
test('a group of its own opens what "*" closes', async (t) => {
  const r = await check('User-agent: *\nDisallow: /account\n\nUser-agent: OAI-SearchBot\nAllow: /\n', t);
  assert.match(r.rule('own group opens everything').evidence.join(), /\/account/);
  assert.equal(
    (await check('User-agent: *\nDisallow: /account\n\nUser-agent: OAI-SearchBot\nAllow: /\nDisallow: /account\n', t)).rule(
      'own group opens everything',
    ),
    undefined,
  );
});
test('lines without an effect', async (t) => {
  const r = await check('User-agent: *\nNoindex: /old\nCrawl-delay: 5\nDisallow /x\n', t);
  assert.match(r.rule('lines that Google ignores').evidence.join(), /line 2/);
  assert.match(r.rule('lines that are no rule').evidence.join(), /line 4/);
  assert.equal(r.rule('Crawl-delay').state, 'info');
});
test('robots.txt that is down is a fault, one that cannot be read is not judged', async (t) => {
  const r = await check({ status: 500 }, t);
  assert.equal(r.rule('robots.txt is down').state, 'fail');
  const wall = await check({ status: 403, headers: { 'cf-mitigated': 'challenge' }, body: 'Just a moment...' }, t);
  assert.equal(wall.code, 2);
  assert.ok(wall.table.every((b) => b.allowed === null));
});
test('the live file against the one of the project', async (t) => {
  const file = path.join(work, 'robots.txt');
  writeFileSync(file, 'User-agent: *\r\nDisallow: /cart\r\n');
  assert.ok(
    (await check('# made by us\nUser-agent: *\nDisallow: /cart\n', t, { extra: ['--repo', file] })).findings.some(
      (f) => f.rule === 'live file is the one of the project',
    ),
  );
  const r = await check('# BEGIN Cloudflare Managed content\nUser-agent: GPTBot\nDisallow: /\n# END\nUser-agent: *\nDisallow: /cart\n', t, {
    extra: ['--repo', file],
  });
  assert.match(r.rule('live file differs from the project').evidence.join(), /only live: user-agent: gptbot/);
  assert.ok(r.rule('Cloudflare writes into this file'));
});
test('a firewall against the names of bots is a question, never a proven fault', async (t) => {
  const home = (request) => (/OAI-SearchBot|Googlebot/.test(request.headers['user-agent']) ? { status: 403, body: 'no' } : page());
  const r = await check('', t, { home });
  assert.equal(r.code, 0);
  assert.match(r.rule('answers bots differently').evidence.join(), /Googlebot: 403.*OAI-SearchBot: 403/);
  const closed = await check('', t, { home: { status: 403, body: 'no' } });
  assert.equal(closed.rule('firewall').state, 'open');
});
test('a redirect: the page where it ends is judged, and the door before it', async (t) => {
  const move = { status: 301, headers: { location: '/shop/' } };
  const go = async (robots) => {
    const { origin } = await serve({ '/': move, '/shop/': page({ path: '/shop/' }), '/robots.txt': robots }, t);
    return run('bots-check.mjs', [origin, '--no-firewall']);
  };
  assert.equal((await go('User-agent: *\nDisallow: /shop/\n')).code, 1);
  assert.equal((await go('User-agent: *\nDisallow: /$\n')).code, 1);
  assert.equal((await go('User-agent: *\nDisallow: /cart\n')).code, 0);
});
