'use strict';
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'src', 'formats.json');
const FALLBACK = { tl: 'fil', kaa: 'kk', crh: 'tr', kum: 'ru', azb: 'fa', qxq: 'fa' };
const NUMERIC_DATES = { kaa: 'dmy', crh: 'dmy', kum: 'dmy', azb: 'iso', qxq: 'iso' };
const LIST_SEPARATORS = { ug: '، ' };
const LATIN = { numberingSystem: 'latn' };

function part(parts, type) {
  const found = parts.find(p => p.type === type);
  return found ? found.value : '';
}

function numberFormat(locale) {
  const grouped = new Intl.NumberFormat(locale, LATIN).formatToParts(1234567);
  const percent = new Intl.NumberFormat(locale, { ...LATIN, style: 'percent' }).formatToParts(0.97);
  return {
    group: part(grouped, 'group'),
    groupFrom: /\D/.test(new Intl.NumberFormat(locale, LATIN).format(1234)) ? 4 : 5,
    decimal: part(new Intl.NumberFormat(locale, { ...LATIN, minimumFractionDigits: 1 }).formatToParts(1.5), 'decimal'),
    percent: percent.map(p => (p.type === 'integer' ? '#' : p.value)).join(''),
  };
}

function monthNames(locale) {
  const format = new Intl.DateTimeFormat(locale, { dateStyle: 'long', calendar: 'gregory', numberingSystem: 'latn', timeZone: 'UTC' });
  return Array.from({ length: 12 }, (_, month) => format.format(new Date(Date.UTC(2026, month, 22))).replace('2026', '{y}').replace('22', '{d}'));
}

const codes = Object.keys(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'i18n', 'site.json'), 'utf8')).languages);
const out = {};
for (const code of codes) {
  const locale = FALLBACK[code] || code;
  if (!Intl.NumberFormat.supportedLocalesOf([locale]).length) throw new Error('no locale data for ' + code);
  out[code] = numberFormat(locale);
  out[code].dates = NUMERIC_DATES[code] || monthNames(locale);
  out[code].list = LIST_SEPARATORS[code] || part(new Intl.ListFormat(locale, { type: 'conjunction', style: 'narrow' }).formatToParts(['1', '2', '3']), 'literal');
}
fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
