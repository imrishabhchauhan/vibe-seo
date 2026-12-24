// A small web site in memory. `pages` maps a path to HTML, or to { status, headers, body }, or to a function of the request.
import http from 'node:http';

export async function serve(pages, t) {
  const seen = [];
  const server = http.createServer((request, response) => {
    seen.push({ path: request.url, agent: request.headers['user-agent'], headers: request.headers });
    let answer = pages[request.url] ?? pages['*'] ?? { status: 404, body: page({ title: 'Not found', body: '<h1>Not found</h1>' }) };
    if (typeof answer === 'function') answer = answer(request, origin);
    if (typeof answer === 'string') answer = { body: answer };
    const { status = 200, headers = {}, body = '' } = answer;
    const type = /\.xml$/.test(request.url) ? 'application/xml' : request.url === '/robots.txt' ? 'text/plain' : 'text/html; charset=utf-8';
    response.writeHead(status, { 'content-type': type, ...headers });
    response.end(typeof body === 'string' ? body.replaceAll('ORIGIN', origin) : body);
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const origin = `http://127.0.0.1:${server.address().port}`;
  t.after(() => server.close());
  return { origin, seen };
}

export const WORDS =
  'We bake bread from local wheat every morning at five and close when the last loaf is sold, mostly around two in the afternoon. Rye needs a day, so order it before noon and collect it tomorrow.';

/** A complete page without a fault. Every part can be replaced. */
export function page({
  title = 'Bread from Linden Lane',
  path = '/',
  head = '',
  body = `<h1>${title}</h1><p>${WORDS}</p><a href="/">Start</a>`,
  canonical = `<link rel="canonical" href="ORIGIN${path}">`,
} = {}) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${title}</title><meta name="description" content="About ${title}">${canonical}${head}</head><body>${body}</body></html>`;
}

export const sitemap = (...paths) =>
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((p) => `<url><loc>${p.startsWith('http') ? p : `ORIGIN${p}`}</loc></url>`).join('')}</urlset>`;
