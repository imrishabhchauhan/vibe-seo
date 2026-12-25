import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import zlib from 'node:zlib';
import { checkLogs, readLine } from '../skills/vibe-seo/scripts/log-check.mjs';
import { run } from './helpers/run.mjs';

const work = mkdtempSync(path.join(tmpdir(), 'log-check-test-'));
after(() => rmSync(work, { recursive: true, force: true }));
const GOOGLE = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';
const real = '192.0.2.10';
const other = '198.51.100.7';
const lists = path.join(work, 'addresses.json');
writeFileSync(
  lists,
  JSON.stringify({ Googlebot: ['192.0.2.0/27', '2001:db8:1::/64'], 'OAI-SearchBot': ['192.0.2.64/28'], bingbot: ['203.0.113.0/24'] }),
);

const line = (ip, page, status = 200, agent = GOOGLE, { day = 1, referrer = '-' } = {}) =>
  `${ip} - - [${String(day).padStart(2, '0')}/Dec/2026:10:00:00 +0000] "GET ${page} HTTP/1.1" ${status} 512 "${referrer}" "${agent}"`;
const times = (n, make) => Array.from({ length: n }, (_, i) => make(i));
let n = 0;
async function check(lines) {
  const name = path.join(work, `${(n += 1)}.log`);
  writeFileSync(name, lines.join('\n'));
  return read(name);
}
async function read(...names) {
  const { code, stdout, stderr } = await run('log-check.mjs', [...names, '--addresses', lists, '--json']);
  const result = stdout ? JSON.parse(stdout) : {};
  return {
    code,
    stderr,
    ...result,
    rule: (name) => result.findings?.find((f) => f.rule === name),
    bot: (name) => result.table?.find((t) => t.bot === name),
  };
}

test('five kinds of log give the same visit', () => {
  const want = { ip: '192.0.2.10', day: '2026-12-01', path: '/a?b=1', status: 200, agent: GOOGLE };
  const head = 'date time c-ip cs-method cs-uri-stem sc-status cs(Referer) cs(User-Agent)'.split(' ');
  const seen = [
    [readLine(line(real, '/a?b=1')), want],
    [readLine(['2026-12-01', '10:00:00', real, 'GET', '/a?b=1', '200', '-', encodeURIComponent(GOOGLE)].join('\t'), head), want],
    [
      readLine(
        `https 2026-12-01T10:00:00.1Z app/lb/1 ${real}:3344 10.0.0.1:80 0.0 0.0 0.0 200 200 34 366 "GET https://example.com:443/a?b=1 HTTP/2.0" "${GOOGLE}" - -`,
      ),
      want,
    ],
    [
      readLine(
        JSON.stringify({
          ClientIP: real,
          ClientRequestUserAgent: GOOGLE,
          EdgeResponseStatus: 200,
          ClientRequestURI: '/a?b=1',
          EdgeStartTimestamp: 1796119200000000000,
        }),
      ),
      want,
    ],
    [
      readLine(
        JSON.stringify({ timestamp: 1796119200000, proxy: { clientIp: real, userAgent: [GOOGLE], statusCode: 200, path: '/a?b=1' } }),
      ),
      null,
    ],
  ];
  for (const [got, wanted] of seen.slice(0, 4))
    for (const key of Object.keys(wanted)) assert.equal(got[key], wanted[key], `${key}: ${JSON.stringify(got)}`);
  assert.equal(seen[4][0].status, 200);
  assert.equal(readLine('hello world'), null);
});
const json = (x) => readLine(JSON.stringify(x));
test('the address of the visitor, wherever the server writes it', () => {
  const vercel = { timestamp: 1796119200000, proxy: { clientIp: real, userAgent: [GOOGLE], statusCode: 200, path: '/a', timestamp: 1 } };
  assert.deepEqual([json(vercel).agent, json(vercel).ip], [GOOGLE, real]);
  const caddy = { status: 200, request: { remote_ip: '10.0.0.1', client_ip: real, uri: '/a', headers: { 'User-Agent': [GOOGLE] } } };
  assert.deepEqual([json(caddy).agent, json(caddy).ip], [GOOGLE, real]);
  assert.equal(readLine(`example.com:443 ${line(real, '/a')}`).ip, real, 'Apache with the name of the site in front');
  const nginx = { remote_addr: '10.0.0.9', request: 'GET /a?b=1 HTTP/1.1', status: '200', http_user_agent: GOOGLE };
  assert.equal(json(nginx).path, '/a?b=1');
  assert.deepEqual([json({ ...nginx, http_x_forwarded_for: `${real}, ${other}, 10.0.0.2` }).ip], [other], 'the first one is a claim');
  assert.equal(json({ ...nginx, remote_addr: other, http_x_forwarded_for: real }).ip, other, 'what the server saw comes first');
  const head = 'date time c-ip cs-uri-stem cs-uri-query sc-status cs(User-Agent)'.split(' ');
  const cloudfront = (query) => readLine(['2026-12-01', '10:00:00', real, '/shop', query, '200', 'x'].join('\t'), head).path;
  assert.deepEqual([cloudfront('color=red'), cloudfront('-')], ['/shop?color=red', '/shop']);
});
test('escaped quotes in the referrer do not break the line', () =>
  assert.equal(readLine(line(real, '/a', 403, GOOGLE, { referrer: 'https://x.example/?q=\\"a\\"' })).agent, GOOGLE));
test('a log without the names of browsers: nobody can tell which bots came', async () => {
  const r = await check(times(8, (i) => line(real, '/', 200, '', { day: i + 1 }).replace(/ "-" ""$/, '')));
  assert.equal(r.rule('which bots came').state, 'open');
  assert.equal(r.rule('never came'), undefined);
});
test('no token and no e-mail address in the report', async () => {
  const r = await check(times(20, (i) => line(real, i < 10 ? '/reset?token=SECRET1&email=asha@mail.test' : `/${i}`, i < 10 ? 403 : 200)));
  assert.deepEqual(r.rule('Googlebot is refused').evidence, ['403 /reset?token=hidden&email=hidden: 10']);
});
test('a name is only a claim: the address decides, also for IPv6', async () => {
  const r = await check([
    ...times(5, () => line(real, '/')),
    line('2001:db8:1::5', '/'),
    ...times(9, () => line(other, '/wp-login.php', 404)),
  ]);
  assert.deepEqual([r.bot('Googlebot').claimed, r.bot('Googlebot').visits], [15, 6]);
  assert.deepEqual(r.rule('false names').evidence, ['Googlebot: 9 false, 6 real']);
  assert.equal(r.rule('Googlebot asks for pages that are gone'), undefined, 'the errors of false bots are no finding');
  assert.ok(!JSON.stringify(r).includes(other), 'no address of a visitor in the report');
});
test('no address fits: the log shows the proxy, and nobody is called false', async () => {
  const r = await check(times(20, () => line('10.0.0.5', '/')));
  assert.match(r.rule('real or not').what, /X-Forwarded-For/);
  assert.equal(r.rule('false names'), undefined);
});
test('refused, broken and gone pages of a real bot', async () => {
  const r = await check([
    ...times(80, (i) => line(real, `/p${i}`)),
    ...times(5, () => line(real, '/old', 404)),
    line(real, '/older', 410),
    ...times(4, () => line(real, '/a', 503)),
    ...times(3, () => line(real, '/b', 403)),
  ]);
  assert.deepEqual(r.rule('Googlebot asks for pages that are gone').evidence, ['404 /old: 5', '410 /older: 1']);
  assert.deepEqual(r.rule('Googlebot meets errors of the server').evidence, ['503 /a: 4']);
  assert.deepEqual(r.rule('Googlebot is refused').evidence, ['403 /b: 3']);
});
test('a few 404 are normal', async () => {
  const r = await check([...times(200, (i) => line(real, `/p${i}`)), ...times(4, (i) => line(real, `/x${i}`, 404))]);
  assert.deepEqual(
    r.findings.filter((f) => f.state === 'look'),
    [],
  );
});
test('who never came is said only after a week', async () => {
  const week = times(8, (i) => line(real, '/', 200, GOOGLE, { day: i + 1 }));
  assert.match((await check(week)).rule('never came').what, /no real visit in 8 days: bingbot, OAI-SearchBot/);
  assert.equal((await check(week.slice(0, 3))).rule('never came'), undefined);
  assert.equal((await check(week.slice(0, 3))).rule('who never came').state, 'open');
});
test('a bot that came only under a false name never came', async () => {
  const bing = 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)';
  const week = times(8, (i) => line(real, '/', 200, GOOGLE, { day: i + 1 }));
  const r = await check([...week, line(other, '/', 200, bing)]);
  assert.deepEqual(r.rule('false names').evidence, ['bingbot: 1 false, 0 real']);
  assert.match(r.rule('never came').what, /days: bingbot, OAI-SearchBot,/);
});
test('the last visit is the newest day, also in a log that is not in order', async () => {
  const r = await check([3, 9, 5].map((day) => line(real, '/', 200, GOOGLE, { day })));
  assert.equal(r.bot('Googlebot').last, '2026-12-09');
});
test('Googlebot on addresses with parameters', async () => {
  const r = await check([...times(150, (i) => line(real, `/shoes?color=${i}`)), ...times(150, (i) => line(real, `/p${i}`))]);
  assert.match(r.rule('Googlebot spends its visits on addresses with parameters').what, /^50%/);
});
test('people from AI answers are counted by referrer or by the mark in the address', async () => {
  const human = 'Mozilla/5.0 (iPhone)';
  const r = await check([
    line(other, '/a', 200, human, { referrer: 'https://chatgpt.com/' }),
    line(other, '/a?utm_source=chatgpt.com', 200, human),
    line(other, '/a', 200, human, { referrer: 'https://notchatgpt.example/' }),
    ...times(30, (i) => line(other, `/file${i}.js`, 200, human, { referrer: 'https://fixwell.example/a?utm_source=chatgpt.com' })),
    line(real, '/'),
  ]);
  assert.deepEqual(r.rule('people who came from an AI answer').evidence, ['chatgpt.com: 2 requests']);
});
test('a packed log, two files, and a file that is no log', async () => {
  const [a, b, c] = ['a.log.gz', 'b.log', 'c.txt'].map((x) => path.join(work, x));
  writeFileSync(a, zlib.gzipSync(line(real, '/a')));
  writeFileSync(b, line(real, '/b'));
  writeFileSync(c, 'dear diary\nnothing happened\n');
  assert.equal((await read(a, b)).bot('Googlebot').visits, 2);
  assert.equal((await read(c)).code, 2);
});
test('an address outside the list counts when its name proves it, both ways', async () => {
  const name = path.join(work, 'names.log');
  const bing = 'Mozilla/5.0 (compatible; bingbot/2.0)';
  writeFileSync(
    name,
    [
      line('198.51.100.1', '/', 200, bing),
      line('198.51.100.2', '/', 200, bing),
      line('198.51.100.3', '/', 200, bing),
      line('203.0.113.5', '/', 200, bing),
    ].join('\n'),
  );
  const dns = {
    reverse: async (ip) => {
      if (ip === '198.51.100.3') throw new Error('getHostByAddr ENOTFOUND 198.51.100.3');
      return ['msnbot.search.msn.com'];
    },
    resolve4: async () => ['198.51.100.1'],
  };
  const { table } = await checkLogs([name], { addresses: { bingbot: ['203.0.113.0/24'] }, dns });
  assert.deepEqual([table[0].claimed, table[0].visits], [4, 2], 'number 2 only borrowed the name, number 3 has none');
  assert.equal(table[0].unchecked, 0);
});
test('a rented machine of Google Cloud is no Googlebot, although its name leads back to it', async () => {
  const name = path.join(work, 'cloud.log');
  writeFileSync(name, times(12, () => line(other, '/wp-login.php')).join('\n'));
  const dns = (host) => ({ reverse: async () => [host], resolve4: async () => [other] });
  const visits = async (host) => (await checkLogs([name], { addresses: { Googlebot: ['192.0.2.0/27'] }, dns: dns(host) })).table[0].visits;
  assert.equal(await visits('7.100.51.198.bc.googleusercontent.com'), 0);
  assert.equal(await visits('crawl-198-51-100-7.googlebot.com'), 12);
});
test('what nobody checked is not called false', async () => {
  const name = path.join(work, 'silent.log');
  writeFileSync(name, [...times(20, (i) => line(`198.51.100.${i}`, '/')), line(real, '/')].join('\n'));
  const dns = {
    reverse: async () => {
      throw new Error('getHostByAddr ETIMEOUT');
    },
  };
  const { table, findings } = await checkLogs([name], { addresses: { Googlebot: ['192.0.2.0/27'] }, dns });
  assert.deepEqual([table[0].visits, table[0].unchecked], [1, 20]);
  assert.equal(findings.find((f) => f.rule === 'not checked').state, 'open');
  assert.equal(
    findings.find((f) => f.rule === 'false names'),
    undefined,
  );
  const many = path.join(work, 'many.log');
  writeFileSync(many, times(300, (i) => line(`198.51.${100 + Math.floor(i / 250)}.${i % 250}`, '/')).join('\n'));
  const no = { reverse: async () => ['x.example'] };
  assert.equal((await checkLogs([many], { addresses: { Googlebot: ['192.0.2.0/27'] }, dns: no })).table[0].unchecked, 100);
});
test('an old log gets a warning', async () => {
  const name = path.join(work, 'old.log');
  writeFileSync(name, line(real, '/'));
  const rules = async (today) =>
    (await checkLogs([name], { addresses: { Googlebot: ['192.0.2.0/27'] }, today: new Date(today) })).findings.map((f) => f.rule);
  assert.ok((await rules('2027-06-01')).includes('old log'));
  assert.ok(!(await rules('2026-12-10')).includes('old log'));
});

// ---------- what a second review found ----------

const nginx = (more) => JSON.stringify({ time: '2026-12-01T10:00:00Z', uri: '/a', status: 200, http_user_agent: GOOGLE, ...more });
test('behind Cloudflare the header names the visitor. Without such a proof nobody is called false', async () => {
  const own = path.join(work, 'cloudflare.json');
  writeFileSync(own, JSON.stringify({ Googlebot: ['192.0.2.0/27'], Cloudflare: ['203.0.113.0/24'] }));
  const both = async (rows) => {
    const name = path.join(work, `${(n += 1)}.log`);
    writeFileSync(name, rows.join('\n'));
    const { stdout } = await run('log-check.mjs', [name, '--addresses', own, '--json']);
    const { table, findings } = JSON.parse(stdout);
    return { ...table[0], said: findings.map((f) => f.rule) };
  };
  const edge = '203.0.113.5';
  const twelve = (more) => times(12, () => nginx(more));
  assert.equal((await both(twelve({ remote_addr: edge, http_cf_connecting_ip: real }))).visits, 12);
  assert.equal((await both(twelve({ remote_addr: edge, http_x_forwarded_for: real }))).visits, 12);
  assert.equal((await both(times(12, () => `${line(edge, '/a')} "${real}"`))).visits, 12, 'the usual log of nginx');
  const balancer = twelve({ remote_addr: '10.0.0.5', http_x_forwarded_for: `${real}, ${edge}` });
  assert.equal((await both(balancer)).visits, 12, 'an own balancer behind Cloudflare');
  const unknown = await both(twelve({ remote_addr: other, http_x_forwarded_for: real }));
  assert.deepEqual([unknown.visits, unknown.unchecked], [0, 12], 'another CDN, or a visitor who wrote the header himself');
  assert.ok(unknown.said.includes('not checked') && !unknown.said.includes('false names'));
  const liar = await both(twelve({ remote_addr: edge, http_cf_connecting_ip: other }));
  assert.deepEqual([liar.visits, liar.unchecked], [0, 0]);
});
test('the path with parameters wins, whatever stands first', () => {
  const pathOf = (more) => readLine(nginx({ remote_addr: real, ...more })).path;
  assert.equal(pathOf({ ClientRequestPath: '/shop', ClientRequestURI: '/shop?color=red' }), '/shop?color=red');
  assert.equal(pathOf({ request_uri: '/a?x=1' }), '/a?x=1');
  assert.equal(pathOf({ args: 'x=1' }), '/a?x=1');
});
test('Caddy: the page before, an address with a port, and a time that cannot be', () => {
  const caddy = (request, more = {}) =>
    readLine(JSON.stringify({ ts: 1796119200, status: 200, request: { uri: '/a', remote_ip: real, headers: {}, ...request }, ...more }));
  assert.equal(caddy({ headers: { Referer: ['https://chatgpt.com/'] } }).referrer, 'https://chatgpt.com/');
  assert.equal(caddy({}, { ts: 1e30 }).day, null);
  assert.equal(readLine(nginx({ remote_addr: '[2001:db8:1::7]:443' })).ip, '2001:db8:1::7');
});

// ---------- what a third review found ----------

test('what the server itself puts behind the address is no parameter that somebody asked for', () => {
  const pathOf = (more) => readLine(nginx({ remote_addr: real, ...more })).path;
  assert.equal(pathOf({ request_uri: '/shop/1', uri: '/index.php', args: 'q=/shop/1&' }), '/shop/1');
  assert.equal(pathOf({ request: 'GET /shop/2 HTTP/2.0', uri: '/index.php', args: 'q=/shop/2&' }), '/shop/2');
});
test('Caddy behind a CDN writes the CDN twice, and Apache can begin with the header', () => {
  const edge = '203.0.113.5';
  const caddy = (client_ip) =>
    readLine(
      JSON.stringify({
        ts: 1796119200,
        status: 200,
        request: { uri: '/a', remote_ip: edge, client_ip, headers: { 'Cf-Connecting-Ip': [real] } },
      }),
    );
  assert.deepEqual([caddy(edge).ip, caddy(edge).told], [edge, real]);
  assert.deepEqual([caddy(other).ip, caddy(other).told], [other, undefined], 'with trusted proxies it is the visitor');
  const apache = readLine(line(`${real}, ${edge}`, '/a'));
  assert.deepEqual([apache.ip, apache.told, apache.path], [edge, real, '/a']);
});

// ---------- what a fourth review found ----------

test('a path without its parameters, and a dash for nothing', () => {
  const pathOf = (more) => readLine(nginx({ remote_addr: real, ...more })).path;
  assert.equal(pathOf({ uri: undefined, request: 'GET /shop HTTP/2.0', query_string: 'a=1' }), '/shop?a=1');
  assert.equal(pathOf({ request_uri: '-', uri: '/shop' }), '/shop');
  assert.equal(pathOf({ request_uri: '/product/5', uri: '/product.php', args: 'id=5' }), '/product/5');
});

const PERSON = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/143.0 Safari/537.36';
const visit = (page, size, agent = PERSON) => line(other, page, 200, agent).replace(' 200 512 ', ` 200 ${size} `);
test('addresses without end: a new filter address nearly each time', async () => {
  const r = await check([
    ...times(300, (i) => visit(`/finder?state=${i % 20}&fee=${i}&utm_source=x${i}`, 40_000)),
    ...times(10, () => visit('/finder?state=1', 40_000)),
    ...times(400, (i) => visit(`/blog/${i % 9}`, 5_000)),
  ]);
  const found = r.rule('addresses without end');
  assert.equal(found.state, 'look');
  assert.deepEqual(found.evidence, [
    '/finder?*: 310 requests, 301 addresses, 300 of them asked for once, 12 MB (86% of all data), 0 requests by a name of a bot',
  ]);
  assert.match(r.rule('where the data goes').evidence[1], /^\/blog\/\*: 400 requests, 2 MB/);
});
test('no addresses without end: marks of ads and files, a few filters that people like, a small log', async () => {
  const quiet = async (lines) => assert.equal((await check(lines)).rule('addresses without end'), undefined);
  await quiet(times(500, (i) => visit(`/offer?gclid=${i}&utm_term=${i}`, 9_000)));
  await quiet(times(500, (i) => visit(`/shop?_rsc=${i}`, 9_000)));
  await quiet(times(500, (i) => visit(`/shop?color=${i % 120}`, 9_000)));
  await quiet(times(90, (i) => visit(`/shop?color=${i}`, 9_000)));
});
test('the size of an answer, wherever the server writes it', () => {
  assert.equal(readLine(line(real, '/a')).bytes, 512);
  assert.equal(readLine(line(real, '/a').replace(' 512 ', ' - ')).bytes, null);
  assert.equal(json({ remote_addr: real, request: 'GET /a HTTP/1.1', status: 200, body_bytes_sent: 77 }).bytes, 77);
  assert.equal(json({ ClientIP: real, EdgeResponseStatus: 200, ClientRequestURI: '/a', EdgeResponseBytes: 78 }).bytes, 78);
  const head = 'date time c-ip cs-uri-stem sc-status sc-bytes'.split(' ');
  assert.equal(readLine(['2026-12-01', '10:00:00', real, '/a', '200', '79'].join('\t'), head).bytes, 79);
  const balancer = `https 2026-12-01T10:00:00.1Z app/lb/1 ${real}:3344 10.0.0.1:80 0.0 0.0 0.0 200 200 34 366 "GET https://example.com:443/a HTTP/2.0" "x" - -`;
  assert.equal(readLine(balancer).bytes, 366);
});
