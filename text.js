// 글 다루기: 마크다운 그리기, 직원 답에서 자료와 수첩 떼어 내기, 노트 제목과 링크
const norm = s => String(s || '').normalize('NFC').trim().toLowerCase();
const cleanTitle = t => (String(t || '').normalize('NFC').replace(/[\\/:*?"<>|#^[\]\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 70).replace(/[. ]+$/, '')) || '이름 없는 노트';
const byTitle = t => rows('saved').find(n => norm(cleanTitle(n.title)) === norm(cleanTitle(t)));
function uniq(t, skip) {
  const base = cleanTitle(t); let out = base, i = 2;
  while (rows('saved').some(n => n.id !== skip && norm(cleanTitle(n.title)) === norm(out))) out = `${base} (${i++})`;
  return out;
}
const linksIn = t => [...new Set([...String(t).matchAll(/\[\[([^\]|#]+)[^\]]*\]\]/g)].map(m => m[1].trim()))];

// 글자는 모두 텍스트로만 넣는다
function inline(el, t) {
  t.split(/<br\s*\/?>/i).forEach((line, i) => {
    if (i) el.append(document.createElement('br'));
    for (const p of line.split(/(\*\*.+?\*\*|\[\[[^\]]+\]\])/g)) {
      if (!p) continue;
      if (p.startsWith('**') && p.length > 4) { const b = document.createElement('b'); b.textContent = p.slice(2, -2); el.append(b); }
      else if (p.startsWith('[[')) { const a = document.createElement('button'), n = p.slice(2, -2).split('|')[0]; a.type = 'button'; a.className = 'wl' + (byTitle(n) ? '' : ' no'); a.dataset.wl = n; a.textContent = n; el.append(a, ' '); }
      else el.append(p);
    }
  });
  return el;
}
function md(text) {
  const out = document.createElement('div'), mk = (t, s) => inline(document.createElement(t), s);
  out.className = 'md';
  let list = null, table = null, m;
  for (const raw of String(text).split('\n')) {
    const l = raw.trim();
    if (l[0] === '|') {
      list = null;
      const cells = l.replace(/^\||\|$/g, '').split('|').map(c => c.trim());
      if (cells.every(c => /^:?-+:?$/.test(c))) { if (table?.rows.length === 1) for (const c of [...table.rows[0].cells]) { const h = document.createElement('th'); h.append(...c.childNodes); c.replaceWith(h); } continue; }
      if (!table) { const w = document.createElement('div'); w.className = 'scroll'; table = document.createElement('table'); w.append(table); out.append(w); }
      const tr = table.insertRow(); cells.forEach(c => inline(tr.insertCell(), c));
      continue;
    }
    table = null;
    if (!l) { if (list?.tagName === 'UL') list = null; continue; }
    if ((m = /^(#{1,6})\s+(.*)/.exec(l))) { list = null; out.append(mk(m[1].length > 3 ? 'h4' : 'h3', m[2])); }
    else if ((m = /^[-*•]\s+(.*)/.exec(l))) { if (list?.tagName !== 'UL') { list = document.createElement('ul'); out.append(list); } list.append(mk('li', m[1])); }
    else if ((m = /^(\d+)[.)]\s+(.*)/.exec(l))) { if (list?.tagName !== 'OL') { list = document.createElement('ol'); list.start = +m[1]; out.append(list); } list.append(mk('li', m[2])); }
    else if (/^-{3,}$/.test(l)) list = null;
    else { list = null; out.append(mk('p', l)); }
  }
  return out;
}

// 직원의 답 → {parts: [{say} | {title, text, done, mem?} | {plan: [{name, task}]}], memo}
function parse(raw, live) {
  let t = String(raw || ''), memo = '';
  t = t.replace(/<수첩>([\s\S]*?)(<\/수첩>|$)/g, (_, x) => { memo = x.trim(); return ''; });
  if (live) t = t.replace(/<[^>\n]{0,80}$/, '');
  const parts = [], re = /<배정>([\s\S]*?)(?:<\/배정>|$)|<(자료|기억)(?:\s+제목\s*=\s*["“”'‘’]?([^"“”'‘’>\n]*)["“”'‘’]?)?\s*>([\s\S]*?)(<\/\2>|$)/g;
  let i = 0, m;
  const say = s => { s = s.trim(); if (s) parts.push({ say: s }); };
  while ((m = re.exec(t))) {
    say(t.slice(i, m.index));
    if (m[2]) parts.push({ title: cleanTitle(m[3] || m[2]), text: m[4].trim(), done: !!m[5], ...(m[2] === '기억' && { mem: true }) });
    else { const plan = [...m[1].matchAll(/^\s*(?:[-*•]|\d+[.)])\s*\**([^:*\n]{1,20})\**\s*:\s*(.+)$/gm)].map(x => ({ name: x[1].replace(/\s*직원$/, '').trim(), task: x[2].trim() })); if (plan.length) parts.push({ plan }); }
    i = re.lastIndex; if (!m[0]) break;
  }
  say(t.slice(i));
  return { parts, memo: /^없음/.test(memo) ? '' : memo.slice(0, 300) };
}
// 글 맨 끝의 관련, 목차, 요약, 태그 줄을 떼어 낸다. 관련 줄은 글에 남긴다
function splitTags(text) {
  const lines = String(text).trimEnd().split('\n'), got = {}, rel = [];
  while (lines.length) {
    const l = lines.at(-1).trim(); if (!l) { lines.pop(); continue; }
    const m = /^\**\s*(관련|목차|요약|태그)\s*\**\s*:\s*\**\s*(.*)$/.exec(l); if (!m) break;
    lines.pop(); if (m[1] === '관련') rel.unshift(m[2]); else got[m[1]] ??= m[2].trim();
  }
  const body = lines.join('\n').trim(), hub = (got.목차 || '').replace(/[[\]]/g, '').replace(/\s*목차$/, '').trim();
  return { text: [body, rel.length ? '관련: ' + rel.join(' ') : ''].filter(Boolean).join('\n\n'), tags: cleanTags((got.태그 || '').split(/[\s,#]+/)), hub: hub && !/^없음/.test(hub) ? cleanTitle(hub).slice(0, 30) : '', sum: (got.요약 || '').slice(0, 120) };
}
const cleanTags = a => [...new Set(a.map(x => String(x).replace(/[#,\s[\]"']/g, '')).filter(Boolean))].slice(0, 8);

// 말과 가까운 노트 찾기: 두 글자씩 겹치는 정도로 고른다
const grams = s => { const g = new Set(); for (const w of norm(s).split(/[^0-9a-z가-힣]+/)) for (let i = 0; i < w.length - 1; i++) g.add(w.slice(i, i + 2)); return g; };
function related(q, n = 3, skip = []) {
  const a = grams(q); if (!a.size) return [];
  return rows('saved').filter(d => d.kind !== 'hub' && !skip.includes(d.id)).map(d => {
    const h = grams(d.title + ' ' + (d.tags || []).join(' ')), b = grams(d.text.slice(0, 3000)); let s = 0;
    for (const x of a) s += h.has(x) ? 3 : b.has(x) ? 1 : 0;
    return [s / Math.sqrt(a.size) * (d.kind === 'mem' ? 1.3 : 1), d];
  }).filter(x => x[0] > 1.6).sort((x, y) => y[0] - x[0]).slice(0, n).map(x => x[1]);
}

const hash = s => { let h = 5381; for (const c of String(s)) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36) + '-' + String(s).length.toString(36); };
// "관련:" 줄에 링크를 더한다. 줄이 없으면 만든다
function addLinks(text, titles) {
  const have = linksIn(text).map(norm), add = [...new Set(titles)].filter(t => !have.includes(norm(t))).map(t => `[[${t}]]`).join(' ');
  if (!add) return text;
  return /^\s*관련\s*:/m.test(text) ? text.replace(/^(\s*관련\s*:.*?)\s*$/m, (_, l) => l + ' ' + add) : text.trimEnd() + '\n\n관련: ' + add;
}
// 화면 밖으로 내보낼 HTML: 링크 단추를 보통 글자로 바꾼다
function cleanHtml(text) { const el = md(text); for (const b of el.querySelectorAll('button')) b.replaceWith(b.textContent); return el.innerHTML; }
const plainText = t => t.replace(/\*\*/g, '').replace(/\[\[([^\]]+)\]\]/g, '$1');
