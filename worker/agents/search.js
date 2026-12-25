const LIMIT = 10;
const MAX_QUERY = 200;
const FIELD_WEIGHTS = [6, 3, 1];
const STEM = 4;
const LETTERS = { ı: 'i', ß: 'ss', ø: 'o', ł: 'l', đ: 'd', æ: 'ae' };
const indexes = new Map();

export function words(text) {
  const plain = String(text)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[ıßøłđæ]/g, letter => LETTERS[letter]);
  return plain.match(/[\p{L}\p{N}]+/gu) ?? [];
}

function sharedStart(a, b) {
  let length = 0;
  while (length < a.length && a[length] === b[length]) length++;
  return length;
}

function closeness(term, field) {
  let best = 0;
  for (const word of field) {
    if (word === term) return 1;
    const shared = sharedStart(term, word);
    if (shared === term.length && shared >= STEM) best = Math.max(best, 0.8);
    else if (shared >= STEM && shared >= Math.max(term.length, word.length) * 0.5) best = Math.max(best, 0.5);
  }
  return best;
}

export function rankPages(pages, text) {
  const terms = [...new Set(words(text))];
  const matches = pages.map(page => {
    const fields = [page.t, page.q ?? '', page.d].map(words);
    return terms.map(term => fields.reduce((sum, field, i) => sum + FIELD_WEIGHTS[i] * closeness(term, field), 0));
  });
  const rarity = terms.map((_, i) => Math.log(1 + pages.length / (1 + matches.filter(scores => scores[i] > 0).length)));
  return pages
    .map((page, order) => ({ page, order, score: matches[order].reduce((sum, score, i) => sum + score * rarity[i], 0) }))
    .filter(hit => hit.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, LIMIT)
    .map(hit => hit.page);
}

async function indexOf(assets, site, language) {
  if (indexes.has(language)) return indexes.get(language);
  const response = await assets.fetch(new Request(`${site.url}/search/${language}.json`));
  if (response.status !== 200) return null;
  const pages = await response.json();
  indexes.set(language, pages);
  return pages;
}

export async function searchPages(assets, site, text, language) {
  const query = String(text ?? '')
    .slice(0, MAX_QUERY)
    .trim();
  const order = language ? [language.toLowerCase()] : site.searchLanguages;
  for (const code of order) {
    if (!/^[a-z]{2,3}(-[a-z]{4})?$/.test(code)) continue;
    const pages = await indexOf(assets, site, code);
    const hits = pages ? rankPages(pages, query) : [];
    if (hits.length) return hits.map(({ t, d, p }) => ({ title: t, description: d, url: site.url + p }));
  }
  return [];
}

export function resultsMarkdown(site, query, results) {
  const lines = [
    '# Search results',
    '',
    `Search: ${String(query ?? '')
      .slice(0, MAX_QUERY)
      .replace(/\s+/g, ' ')}`,
    ''
  ];
  if (!results.length) lines.push('No page matches this search.');
  for (const { title, description, url } of results) lines.push(`- [${title.replace(/[[\]]/g, '\\$&')}](${url}): ${description}`);
  lines.push('', 'Request a page link with the header Accept: text/markdown for its full text.', '', `Source: ${site.name} (${site.url}).`);
  return lines.join('\n') + '\n';
}

export async function searchResponse(request, assets, site) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q') ?? '';
  const results = await searchPages(assets, site, query, searchParams.get('lang'));
  return new Response(request.method === 'HEAD' ? null : resultsMarkdown(site, query, results), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8', 'Cache-Control': 'public, max-age=3600', 'Access-Control-Allow-Origin': '*', 'X-Robots-Tag': 'noindex' }
  });
}
