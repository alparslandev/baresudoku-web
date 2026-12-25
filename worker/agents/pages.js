import { htmlToMarkdown } from './markdown.js';

const MARKDOWN_TYPE = 'text/markdown';
const HTML_TYPE = 'text/html';
const HTML_ONLY_HEADERS = ['content-length', 'content-encoding', 'content-security-policy', 'etag', 'last-modified', 'link'];

export const CONTENT_SIGNAL = 'search=yes, ai-input=yes, ai-train=yes';
export const DISCOVERY_LINKS = ['</.well-known/api-catalog>; rel="api-catalog"', '</.well-known/ai-catalog.json>; rel="ai-catalog"', '</llms.txt>; rel="describedby"; type="text/plain"'];

function acceptedQuality(accept, type) {
  for (const range of accept.toLowerCase().split(',')) {
    const [name, ...parameters] = range.split(';').map(part => part.trim());
    if (name !== type) continue;
    const quality = parameters.find(parameter => parameter.startsWith('q='));
    const value = quality ? Number(quality.slice(2)) : 1;
    return Number.isFinite(value) ? value : 0;
  }
  return null;
}

export function prefersMarkdown(accept) {
  if (!accept) return false;
  const markdown = acceptedQuality(accept, MARKDOWN_TYPE);
  if (!markdown) return false;
  return markdown >= (acceptedQuality(accept, HTML_TYPE) ?? 0);
}

function isHtml(response) {
  return (response.headers.get('content-type') ?? '').toLowerCase().startsWith(HTML_TYPE);
}

function frontMatter(site) {
  return [
    'agent:',
    `  instructions: ${JSON.stringify(site.searchInstructions)}`,
    `  endpoint: ${JSON.stringify(`${site.url}/.well-known/search?q={query}`)}`,
    '  method: "GET"',
    '  documentation: "https://developers.cloudflare.com/ai-search/how-to/search-for-agents/"'
  ];
}

function markdownHeaders(source, pageUrl) {
  const headers = new Headers(source.headers);
  for (const name of HTML_ONLY_HEADERS) headers.delete(name);
  headers.set('content-type', `${MARKDOWN_TYPE}; charset=utf-8`);
  headers.set('content-signal', CONTENT_SIGNAL);
  headers.set('vary', 'Accept');
  headers.append('link', `<${pageUrl}>; rel="canonical"`);
  for (const link of DISCOVERY_LINKS) headers.append('link', link);
  return headers;
}

export async function pageMarkdown(assets, site, path) {
  const page = await assets.fetch(new Request(site.url + path));
  if (page.status !== 200 || !isHtml(page)) return null;
  return htmlToMarkdown(await page.text(), { pageUrl: site.url + path, extraFrontMatter: [] });
}

export async function pageResponse(request, assets, site) {
  const readable = request.method === 'GET' || request.method === 'HEAD';
  const wanted = readable && prefersMarkdown(request.headers.get('accept'));
  const page = await assets.fetch(wanted && request.method === 'HEAD' ? new Request(request, { method: 'GET' }) : request);
  if (!readable || !isHtml(page)) return page;
  if (wanted && page.status === 200) {
    const pageUrl = site.url + new URL(request.url).pathname;
    const markdown = htmlToMarkdown(await page.clone().text(), { pageUrl, extraFrontMatter: frontMatter(site) });
    if (markdown) return new Response(request.method === 'HEAD' ? null : markdown, { headers: markdownHeaders(page, pageUrl) });
    console.error('[agents:pageResponse] sayfada metin yok', pageUrl);
  }
  const response = new Response(request.method === 'HEAD' ? null : page.body, page);
  response.headers.append('vary', 'Accept');
  for (const link of DISCOVERY_LINKS) response.headers.append('link', link);
  return response;
}
