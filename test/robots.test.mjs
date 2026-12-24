// robots.txt, against the examples in Google's documentation and in RFC 9309.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { groupFor, mayFetch, parseRobots } from '../skills/vibe-seo/scripts/lib.mjs';

const may = (text, path, bot = 'googlebot') => mayFetch(parseRobots(text), bot, `https://example.com${path}`).allowed;

// https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec
// prettier-ignore
const PATHS = [
  ['/fish', ['/fish', '/fish.html', '/fish/salmon.html', '/fishheads', '/fishheads/yummy.html', '/fish.php?id=anything'], ['/Fish.asp', '/catfish', '/?id=fish', '/desert/fish']],
  ['/fish*', ['/fish', '/fish.html', '/fishheads/yummy.html', '/fish.php?id=anything'], ['/Fish.asp', '/catfish', '/desert/fish']],
  ['/fish/', ['/fish/', '/fish/?id=anything', '/fish/salmon.htm'], ['/fish', '/fish.html', '/animals/fish/', '/Fish/Salmon.asp']],
  ['/*.php', ['/index.php', '/filename.php', '/folder/filename.php', '/folder/filename.php?parameters', '/folder/any.php.file.html', '/filename.php/'], ['/', '/windows.PHP']],
  ['/*.php$', ['/filename.php', '/folder/filename.php'], ['/filename.php?parameters', '/filename.php/', '/filename.php5', '/windows.PHP']],
  ['/fish*.php', ['/fish.php', '/fishheads/catfish.php?parameters'], ['/Fish.PHP']],
];
for (const [rule, hit, miss] of PATHS)
  test(`path ${rule}`, () => {
    for (const path of hit) assert.equal(may(`user-agent: *\ndisallow: ${rule}`, path), false, path);
    for (const path of miss) assert.equal(may(`user-agent: *\ndisallow: ${rule}`, path), true, path);
  });

// prettier-ignore
const ORDER = [
  ['the longer rule wins', 'allow: /p\ndisallow: /', '/page', true],
  ['the less strict rule wins a tie', 'allow: /folder\ndisallow: /folder', '/folder/page', true],
  ['a wildcard counts by its length', 'allow: /page\ndisallow: /*.htm', '/page.htm', false],
  ['a rule for the start page only', 'allow: /$\ndisallow: /', '/', true],
  ['a rule for the start page only, other page', 'allow: /$\ndisallow: /', '/page.htm', false],
  ['an empty disallow opens all', 'disallow:', '/x', true],
];
for (const [name, rules, path, expected] of ORDER) test(name, () => assert.equal(may(`user-agent: *\n${rules}`, path), expected));

test('only the most exact group counts', () => {
  const text = 'user-agent: *\ndisallow: /private\n\nuser-agent: Googlebot\ndisallow: /tmp';
  assert.equal(may(text, '/private'), true);
  assert.equal(may(text, '/tmp'), false);
  assert.equal(may(text, '/private', 'bingbot'), false);
});
test('two groups with one name are joined', () => {
  const text = 'user-agent: googlebot\ndisallow: /a\nuser-agent: *\ndisallow: /\nuser-agent: Googlebot\ndisallow: /b';
  assert.deepEqual([may(text, '/a'), may(text, '/b'), may(text, '/c')], [false, false, true]);
});
test('several names above one group', () => {
  const text = 'User-agent: GPTBot\nUser-agent: CCBot\nDisallow: /';
  assert.deepEqual(
    ['gptbot', 'ccbot', 'googlebot'].map((bot) => may(text, '/', bot)),
    [false, false, true],
  );
});
test('a line without meaning does not split a group', () => {
  assert.equal(may('user-agent: a\nsitemap: https://example.com/s.xml\nuser-agent: googlebot\ndisallow: /', '/', 'a'), false);
});
test('comments, byte order mark, Windows and old Mac line ends', () => {
  assert.equal(may('\uFEFFUser-agent: * # all\r\nDisallow: /x # not this\r\n', '/x'), false);
  assert.equal(may('User-agent: *\rDisallow: /x\r', '/x'), false);
});
test('letters of other scripts match with and without percent signs', () => {
  assert.equal(may('user-agent: *\ndisallow: /ツ', '/%E3%83%84'), false);
  assert.equal(may('user-agent: *\ndisallow: /%e3%83%84', '/ツ'), false);
  assert.equal(may('user-agent: *\ndisallow: /foo/bar/%62%61%7A', '/foo/bar/baz'), false);
});
test('robots.txt itself may be read', () => assert.equal(may('user-agent: *\ndisallow: /', '/robots.txt'), true));
test('a name with a version is the same bot', () =>
  assert.equal(groupFor(parseRobots('user-agent: Googlebot/2.1\ndisallow: /'), 'googlebot')?.name, 'googlebot'));
test('Googlebot-Image does not catch Googlebot', () => assert.equal(may('user-agent: Googlebot-Image\ndisallow: /', '/'), true));
