const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const SKIPPED_TAGS = new Set(['audio', 'button', 'canvas', 'form', 'iframe', 'noscript', 'script', 'select', 'style', 'svg', 'template', 'textarea', 'video']);
const RAW_TEXT_TAGS = new Set(['iframe', 'noscript', 'script', 'style', 'textarea']);
const SPACED_BLOCK_TAGS = new Set(['article', 'blockquote', 'details', 'p', 'pre', 'section']);
const LINE_TAGS = new Set(['aside', 'dd', 'div', 'dl', 'dt', 'figcaption', 'figure', 'footer', 'header', 'nav', 'tr']);
const EMPHASIS = { strong: '**', b: '**', em: '*', i: '*', code: '`' };
const HEADING_TAG = /^h([1-6])$/;
const HTML_TOKEN = /([^<]+)|<!--[\s\S]*?-->|<\/([a-z][a-z0-9-]*)[^>]*>|<([a-z][a-z0-9-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>|</giy;
const NAMED_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const ENTITY = /&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi;
const ATTRIBUTE_PATTERNS = {
  href: /\shref="([^"]*)"/i,
  alt: /\salt="([^"]*)"/i,
  'aria-label': /\saria-label="([^"]*)"/i,
  'aria-hidden': /\saria-hidden="([^"]*)"/i
};

function decodeEntities(value) {
  if (!value.includes('&')) return value;
  return value.replace(ENTITY, (whole, hex, decimal, name) => {
    if (name) return NAMED_ENTITIES[name.toLowerCase()] ?? whole;
    const code = hex ? Number.parseInt(hex, 16) : Number(decimal);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });
}

function squeeze(value) {
  return value.replace(/\s+/g, ' ').trim();
}

function escapeBrackets(value) {
  return value.replace(/[[\]]/g, '\\$&');
}

function plainLabel(value) {
  return escapeBrackets(squeeze(decodeEntities(value ?? '')));
}

function absoluteLink(href, pageUrl) {
  if (!href || href.startsWith('#') || !URL.canParse(href, pageUrl)) return null;
  const url = new URL(href, pageUrl);
  if (!['http:', 'https:', 'mailto:'].includes(url.protocol)) return null;
  return url.href.replace(/\(/g, '%28').replace(/\)/g, '%29');
}

class Frame {
  text = '';
  gap = '';
  startsWithSpace = false;

  constructor(inline) {
    this.inline = inline;
  }

  append(value) {
    this.text += this.gap + value;
    this.gap = '';
  }

  space() {
    if (!this.text) this.startsWithSpace = true;
    else if (!this.gap) this.gap = ' ';
  }

  breakLine(count) {
    if (this.inline) return this.space();
    if (!this.text) return;
    const present = this.gap.startsWith('\n') ? this.gap.length : 0;
    this.gap = '\n'.repeat(Math.max(count, present));
  }

  appendInline(captured, value) {
    if (captured.startsWithSpace) this.space();
    if (value) this.append(value);
    if (captured.gap) this.space();
  }
}

class MarkdownWriter {
  frames = [new Frame(false)];
  lists = [];
  tables = [];
  siblingGap = false;
  linkImageAlt = '';

  constructor(pageUrl) {
    this.pageUrl = pageUrl;
  }

  get frame() {
    return this.frames[this.frames.length - 1];
  }

  capture(inline, finish) {
    this.frames.push(new Frame(inline));
    return () => finish(this.frames.pop());
  }

  text(raw) {
    this.siblingGap = false;
    const value = decodeEntities(raw).replace(/\s+/g, ' ');
    const words = value.trim();
    if (value.startsWith(' ')) this.frame.space();
    if (!words) return;
    this.frame.append(escapeBrackets(words));
    if (value.endsWith(' ')) this.frame.space();
  }

  open(tag, attribute) {
    if (this.siblingGap) this.frame.space();
    this.siblingGap = false;
    const close = this.openTag(tag, attribute);
    if (VOID_TAGS.has(tag)) return null;
    return () => {
      close?.();
      this.siblingGap = true;
    };
  }

  openTag(tag, attribute) {
    const heading = HEADING_TAG.exec(tag);
    if (heading) return this.openHeading(Number(heading[1]));
    if (tag === 'summary') return this.openHeading(3);
    if (tag === 'a') return this.openLink(attribute('href'), attribute('aria-label'));
    if (tag === 'li') return this.openListItem();
    if (tag === 'ul' || tag === 'ol') return this.openList(tag === 'ol');
    if (tag === 'table') return this.openTable();
    if (tag === 'tr' && this.tables.length) return this.openRow();
    if ((tag === 'td' || tag === 'th') && this.tables.length) return this.openCell();
    if (EMPHASIS[tag]) return this.openEmphasis(EMPHASIS[tag]);
    if (tag === 'img') this.linkImageAlt ||= attribute('alt') ?? '';
    if (tag === 'br') this.frame.breakLine(1);
    if (tag === 'hr') this.frame.breakLine(2);
    if (SPACED_BLOCK_TAGS.has(tag)) return this.openBlock(2);
    if (LINE_TAGS.has(tag)) return this.openBlock(1);
    return null;
  }

  openBlock(spacing) {
    this.frame.breakLine(spacing);
    return () => this.frame.breakLine(spacing);
  }

  openHeading(level) {
    this.frame.breakLine(2);
    return this.capture(true, ({ text }) => {
      if (!text) return;
      this.frame.append(this.frame.inline ? text : `${'#'.repeat(level)} ${text}`);
      this.frame.breakLine(2);
    });
  }

  openLink(href, label) {
    this.linkImageAlt = '';
    return this.capture(true, captured => {
      const text = captured.text || plainLabel(label) || plainLabel(this.linkImageAlt);
      const target = absoluteLink(decodeEntities(href ?? ''), this.pageUrl);
      this.frame.appendInline(captured, text && target ? `[${text}](${target})` : text);
    });
  }

  openEmphasis(delimiter) {
    return this.capture(true, captured => {
      const { text } = captured;
      this.frame.appendInline(captured, text && !text.includes(delimiter) ? `${delimiter}${text}${delimiter}` : text);
    });
  }

  openList(ordered) {
    const spacing = this.lists.length ? 1 : 2;
    this.frame.breakLine(spacing);
    this.lists.push(ordered ? 1 : null);
    return () => {
      this.lists.pop();
      this.frame.breakLine(spacing);
    };
  }

  openListItem() {
    const depth = this.lists.length - 1;
    const marker = this.lists[depth] ? `${this.lists[depth]++}.` : '-';
    return this.capture(this.frame.inline, ({ text }) => {
      if (!text) return;
      const lines = text.split('\n').filter(Boolean);
      this.frame.breakLine(1);
      this.frame.append(`${marker} ${lines.join(`\n${' '.repeat(marker.length + 1)}`)}`);
      this.frame.breakLine(1);
    });
  }

  openTable() {
    this.frame.breakLine(2);
    this.tables.push({ rows: 0, cells: [] });
    return () => {
      this.tables.pop();
      this.frame.breakLine(2);
    };
  }

  openRow() {
    const table = this.tables[this.tables.length - 1];
    table.cells = [];
    return () => {
      if (!table.cells.length) return;
      this.frame.breakLine(1);
      this.frame.append(`| ${table.cells.join(' | ')} |`);
      if (table.rows === 0 && !this.frame.inline) this.frame.append(`\n|${' --- |'.repeat(table.cells.length)}`);
      this.frame.breakLine(1);
      table.rows += 1;
    };
  }

  openCell() {
    const table = this.tables[this.tables.length - 1];
    return this.capture(true, ({ text }) => void table.cells.push(text.replace(/\|/g, '\\|')));
  }

  toString() {
    return this.frames[0].text;
  }
}

function attributeReader(source) {
  return name => ATTRIBUTE_PATTERNS[name].exec(source)?.[1] ?? null;
}

function rawTextEnd(html, tag, from) {
  const end = html.indexOf(`</${tag}`, from);
  return end < 0 ? html.length : end;
}

function bodyMarkdown(html, pageUrl) {
  const writer = new MarkdownWriter(pageUrl);
  const openElements = [];
  let skippedFrom = -1;
  let position = 0;

  while (position < html.length) {
    HTML_TOKEN.lastIndex = position;
    const token = HTML_TOKEN.exec(html);
    if (!token) break;
    position = HTML_TOKEN.lastIndex;
    const [, text, closingTag, openingTag, attributes] = token;

    if (text !== undefined) {
      if (skippedFrom < 0) writer.text(text);
      continue;
    }
    if (closingTag) {
      const name = closingTag.toLowerCase();
      const matched = openElements.findLastIndex(element => element.name === name);
      if (matched < 0) continue;
      while (openElements.length > matched) openElements.pop().close?.();
      if (openElements.length <= skippedFrom) skippedFrom = -1;
      continue;
    }
    if (!openingTag) continue;

    const name = openingTag.toLowerCase();
    const attribute = attributeReader(attributes);
    const skipped = SKIPPED_TAGS.has(name) || attribute('aria-hidden') === 'true';
    const close = skippedFrom < 0 && !skipped ? writer.open(name, attribute) : null;
    if (VOID_TAGS.has(name) || attributes.endsWith('/')) {
      close?.();
      continue;
    }
    if (skipped && skippedFrom < 0) skippedFrom = openElements.length;
    openElements.push({ name, close });
    if (RAW_TEXT_TAGS.has(name)) position = rawTextEnd(html, name, position);
  }
  while (openElements.length) openElements.pop().close?.();
  return writer.toString();
}

function firstMatch(html, pattern) {
  return squeeze(decodeEntities(pattern.exec(html)?.[1] ?? ''));
}

function pageHead(html, pageUrl) {
  const headEnd = html.indexOf('</head>');
  const head = headEnd < 0 ? html : html.slice(0, headEnd);
  return {
    title: firstMatch(head, /<title[^>]*>([^<]*)<\/title>/i),
    description: firstMatch(head, /<meta name="description" content="([^"]*)"/i),
    url: firstMatch(head, /<link rel="canonical" href="([^"]*)"/i) || pageUrl,
    language: firstMatch(head, /<html[^>]*\slang="([^"]*)"/i)
  };
}

function pageContent(html) {
  const about = html.indexOf('<section id="about"');
  const start = about < 0 ? html.indexOf('<main') : about;
  const end = about < 0 ? html.lastIndexOf('</main>') : html.indexOf('</section>', about);
  return start >= 0 && end > start ? html.slice(start, end) : '';
}

function frontMatter(head, extraLines) {
  return [
    '---',
    ...Object.entries(head)
      .filter(([, value]) => value)
      .map(([name, value]) => `${name}: ${JSON.stringify(value)}`),
    ...extraLines,
    '---'
  ].join('\n');
}

export function htmlToMarkdown(html, { pageUrl, extraFrontMatter = [] }) {
  const content = pageContent(html);
  if (!content) return null;
  return `${frontMatter(pageHead(html, pageUrl), extraFrontMatter)}\n\n${bodyMarkdown(content, pageUrl)}\n`;
}
