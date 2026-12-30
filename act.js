// 상황 연습하기. 장면을 보고 어떻게 할지 그림으로 고르면 그다음에 어떻게 되는지 보여 준다. 수업할 때는 Claude를 부르지 않는다
// 맞고 틀림은 없다. 돌아가서 다른 방법도 해 볼 수 있고, 고른 방법만 기록에 남긴다
// 자료는 보통 노트다. 직원이 쓰거나 선생님이 직접 쓰고, 그림과 사진은 영상 장면과 같은 방법으로 넣는다
// ### 상황 1 / 그림: … / 말: … / 고르기 1: 짧은 문장 (그림: …) / 결과 1: 짧은 문장 (그림: …)
const ACN = 5, ACO = 4, ACLEN = 80, ACT = '상황 연습하기', ACEND = '이 방법도 해 볼 수 있어요.';
const ACHEAD = /^#{1,6}\s*상황(?:\s*(\d+)\s*[.:)]?\s*(.*)|\s*:?)$/, ACLINE = /^(?:[-*•]\s*)?(그림|말|고르기|결과)\s*(\d+)?\s*[.:)]\s*(.+)$/, acLine = l => l.replace(/\*\*/g, '').trim();
function acts(text) {
  if (!/고르기/.test(text)) return []; const out = []; let now = null, o = null, end = false;
  for (const raw of String(text).split('\n')) {
    const l = acLine(raw), f = ACLINE.exec(l); if (ACHEAD.test(l)) { out.push(now = { pic: '', say: '', opts: [] }); o = null; continue; } if (/^#{1,6}\s/.test(l)) now = null; if (!now || !f) continue;
    const [, k, no, t] = f, say = bare(t), pic = picIn(t);
    if (k === '말') now.say = [now.say, say].filter(Boolean).join(' '); if (k === '그림') { if (!o) now.pic = t.trim(); else o[end ? 'epic' : 'pic'] ||= t.trim(); }
    if (k === '고르기') { now.opts.push(o = { no: +no || now.opts.length + 1, say, pic, end: '', epic: '' }); end = false; }
    if (k === '결과') { const x = no && now.opts.find(y => y.no === +no) || o; if (x) { Object.assign(x, { end: say, epic: pic }); o = x; end = true; } }
  }
  return out.map(x => ({ ...x, opts: x.opts.filter(y => y.say).slice(0, ACO) })).filter(x => x.say && x.opts.length > 1).slice(0, ACN);
}
// 그림을 그리고 넘겨 볼 때 쓰는 낱장. lab: 어느 상황의 무엇인지, no: 몇 번째 상황인지, k: 'ask' | 'opt' | 'end'
const acList = text => acts(text).flatMap((x, i) => [{ pic: x.pic, say: x.say, sec: 6, k: 'ask', no: i, lab: `상황 ${i + 1}` }, ...x.opts.flatMap((o, j) => [{ pic: o.pic, say: o.say, sec: 5, k: 'opt', no: i, lab: `상황 ${i + 1}의 고르기 ${j + 1}` }, ...(o.end ? [{ pic: o.epic, say: o.end, sec: 5, k: 'end', no: i, lab: `상황 ${i + 1}의 결과 ${j + 1}` }] : [])])]);

/* ---------- 지금 하는 것 ---------- */
// 상황은 시작할 때 옮겨 둔다. r[상황 번호]: { 학생: [고른 방법의 번호] }, st: 'ask' 고르기, 'end' 결과 보기
const acNew = n => ({ l: acts(n.text), at: 0, st: 'ask', pick: -1, page: 0, r: [] });
const acNow = () => (S.live.acts ||= {})[S.live.item] ||= acNew(noteAt(S.live.item)), acMine = (g, k = lookKey()) => g.r[g.at]?.[k] || [];
const acAsk = x => /[?？]["”’]?$/.test(x.say) ? x.say : `${noStop(x.say)}. 어떻게 할까요?`;
// 상황만 짧게. 묻는 문장은 뺀다
const acCut = (t, n) => t.length > n ? t.slice(0, n - 1).trim() + '…' : t, acHead = x => { const l = (x.say.match(/\S.*?(?:[.!?。]+["”’]?(?=\s|$)|$)/g) || []).map(s => s.trim()).filter(Boolean), a = l.filter(s => !/[?？]["”’]?$/.test(s)); return noStop((a.length ? a : l).join(' ')) || x.say; };
// 고를 것이 둘씩 나오게 맞춘 학생에게는 두 가지씩 나누어 보인다. 맞추지 않은 학생에게는 선생님이 쓴 대로 모두 보인다
const acPage = (g, x) => gsPage(x.opts.map((_, i) => i), box.students.has(S.live.kid) && viewRaw(S.live.kid).many ? nowView().many : ACO, g.page);
const acWait = g => { const l = oxKids(), n = g.at % (l.length || 1); return [...l.slice(n), ...l.slice(0, n)].filter(i => !acMine(g, i).length && !S.live.rest?.[i]); }; // 아직 고르지 않은 학생. 상황마다 먼저 하는 학생이 바뀐다
const acDone = k => shown() === 'act' && acMine(acNow(), k).length > 0;
function acSay() {
  const g = acNow(), x = g.l[g.at]; if (!x) return '모두 해 봤어요! 어려운 일이 있으면 이렇게 해 볼 수 있어요.';
  if (g.st === 'end') { const o = x.opts[g.pick]; return `${noStop(o.say)}. ${o.end || ACEND}`; }
  return `${acMine(g).length ? '다른 방법도 해 볼까요?' : acAsk(x)} ${acPage(g, x).l.map(i => noStop(x.opts[i].say)).join('. ')}.`;
}

/* ---------- 학생 화면 ---------- */
function acView(n) {
  const L = S.live, g = acNow(), x = g.l[g.at], B = (s, t, c = 'line') => `<button type="button" class="${c}" data-s="${s}">${t}</button>`, only = L.ids.length < 2;
  if (!x) return `${gsAskP('모두 해 봤어요!')}<p class="big2 oxre">어려운 일이 있으면 이렇게 해 볼 수 있어요.</p><ul class="oxsum acsum">${g.l.map((y, i) => { const l = [...new Set(Object.values(g.r[i] || {}).flat())].sort((a, b) => a - b); return `<li>${img(picFor(n, y))}<span>${esc(seen(acHead(y)))}<span class="acpk">${l.map(j => `<b>${esc(seen(noStop(y.opts[j].say)))}</b>`).join(' ')}</span></span></li>`; }).join('')}</ul><div class="acts">${gsHear}${B('again', '처음부터 다시', only ? 'main' : 'line')}${only ? '' : B('home', '다른 것 하기', 'main')}</div>`;
  const trail = g.l.length > 1 ? `<ol class="trail" aria-label="상황 ${g.l.length}개 가운데 ${g.at + 1}번째">${g.l.map((_, i) => `<li class="${i === g.at ? 'now' : i < g.at ? 'done' : ''}">${i < g.at ? '✓' : i + 1}</li>`).join('')}</ol>` : '', mine = acMine(g);
  if (g.st === 'end') {
    const o = x.opts[g.pick], q = picFor(n, o), p = o.end && picFor(n, { pic: o.epic, say: o.end }) || '', rest = oxMany() ? acWait(g) : [], more = mine.length < x.opts.length;
    return `${trail}<div class="acmy"><span class="small">고른 방법</span>${p ? img(q) : ''}<b>${esc(seen(o.say))}</b></div><div class="page${p || q ? '' : ' plain'}">${img(p || q, seen(p ? o.epic : o.pic))}${gsAskP(seen(o.end || ACEND))}</div>
      <div class="acts">${gsHear}${more ? B('again', '다른 방법도 해 보기') : ''}${rest.length ? B('go', '넘어가기') + B('pass', '다음 친구', 'main') : B('go', '다음', 'main')}</div>`;
  }
  const v = acPage(g, x), p = picFor(n, x);
  return `${trail}<div class="ask${p ? '' : ' plain'}">${img(p, seen(x.pic))}${gsAskP(seen(acAsk(x)))}</div>${mine.length ? '<p class="big2 oxre">다른 방법도 해 볼까요?</p>' : ''}
    <div class="tiles opts" style="--n:${Math.max(2, v.l.length)}">${v.l.map(i => { const o = x.opts[i], q = picFor(n, o); return `<button type="button" class="tile opt${q ? '' : ' nopic'}" data-o="${i}">${mine.includes(i) ? '<i class="tag2">✓ 해 봤어요</i>' : ''}${img(q)}<b>${esc(seen(o.say))}</b></button>`; }).join('')}</div>
    <div class="acts">${g.at ? B('prev', '이전') : ''}${gsHear}${v.n > 1 ? B('more', `다른 방법 보기 (${v.k + 1}/${v.n})`) : ''}</div>`;
}

/* ---------- 누르기 ---------- */
const acTo = (g, at) => Object.assign(g, { at, st: 'ask', pick: -1, page: 0 }), acTurn = () => { const g = acNow(); acTo(g, g.at); };
// 여럿이 할 때는 아직 고르지 않은 학생 차례로 바로 넘어간다
const acGo = () => { hush(); const g = acNow(), w = g.l[g.at] && oxMany() && acWait(g)[0]; return w ? takeTurn(w) : gsGo(acSay()); };
function acClick({ o, s }) {
  const L = S.live, g = acNow(), x = g.l[g.at], k = lookKey(); if (s === 'hear') return void tell(acSay());
  if (!x) { if (s === 'again') { L.acold = [...(L.acold || []), g].slice(-6); delete L.acts[L.item]; acGo(); } return; }
  if (g.st === 'end') {
    if (s === 'go') { acTo(g, g.at + 1); return acGo(); } if (s === 'pass') { acTo(g, g.at); return acGo(); }
    if (s === 'again') { hush(); acTo(g, g.at); const mine = acMine(g); while (g.page < ACO && acPage(g, x).l.every(i => mine.includes(i))) g.page++; gsGo(acSay()); } return;
  }
  if (s === 'prev' && g.at) { hush(); acTo(g, g.at - 1); return gsGo(acSay()); } if (s === 'more') { hush(); g.page++; return gsGo(acSay()); }
  if (o == null || !x.opts[o]) return; hush(); const r = g.r[g.at] ||= {}; r[k] = [...new Set([...(r[k] || []), +o])]; Object.assign(g, { st: 'end', pick: +o }); gsGo(acSay());
}

/* ---------- 수업 기록으로 ---------- */
// 어떤 상황에서 무엇을 골랐는지 고른 차례대로 남긴다. 좋고 나쁨은 매기지 않는다
function acOut(L) {
  const m = new Map();
  for (const g of [...(L?.acold || []), ...Object.values(L?.acts || {})]) g.l.forEach((x, i) => { for (const [k, p] of Object.entries(g.r[i] || {})) if (p.length && (k === 'all' || box.students.has(k))) { const l = m.get(k) || new Map(), t = acCut(acHead(x), 40); m.set(k, l.set(t, [...new Set([...(l.get(t) || []), ...p.map(j => acCut(noStop(x.opts[j].say), 36))])])); } });
  return [...m].map(([k, l]) => ({ k, g: 'act', w: ACT, c: [...l].map(([t, a]) => `“${t}”에서 ${a.map(y => `‘${y}’`).join(', ')}`).slice(0, 20) }));
}
function acMemo(x, room) { let t = '상황 연습에서 고른 방법:', n = 0; for (const c of x.c) { if (t.length + c.length + 16 > room) break; t += `${n ? '.' : ''} ${c}`; n++; } return !n ? room > 24 ? `상황 연습하기: 상황 ${x.c.length}개` : '' : n < x.c.length ? `${t}. 그 밖에 상황 ${x.c.length - n}개` : t; }

/* ---------- 인쇄 ---------- */
const ACCSS = '.acp{break-inside:avoid;border:1.5pt solid #333;border-radius:4mm;padding:4mm;margin:0 0 6mm}.acp img{width:100%;height:auto;border:1pt solid #333}.acp p{margin:0;line-height:1.35;text-wrap:balance}.acq{display:grid;grid-template-columns:64mm 1fr;gap:6mm;align-items:center}.acq p{font-size:18pt;font-weight:700}.aco{display:grid;grid-template-columns:34mm 1fr 8mm 34mm 1fr;gap:3mm;align-items:center;border-top:1pt solid #999;margin-top:3mm;padding-top:3mm;font-size:13pt}.aco i{font-style:normal;font-size:18pt;text-align:center}.acp .none{border:1pt dashed #777;min-height:18mm;display:block}';
function acPrint(id) {
  const n = { ...box.saved.get(id), id }, pic1 = x => { const p = picFor(n, x); return p ? `<img src="${esc(picSrc(p))}" alt="">` : '<span class="none"></span>'; }, t = s => esc(onPaper(s));
  return printPage(n.title, acts(n.text).map(x => `<div class="acp"><div class="acq">${pic1(x)}<p>${bySent(onPaper(acAsk(x)))}</p></div>${x.opts.map(o => `<div class="aco">${pic1(o)}<p><b>${t(o.say)}</b></p>${o.end ? `<i>→</i>${pic1({ pic: o.epic, say: o.end })}<p>${t(o.end)}</p>` : ''}</div>`).join('')}</div>`).join(''), onPaper(n.title), ACCSS);
}

/* ---------- 수업 화면 준비 ---------- */
function acCard() {
  const n = rows('saved').filter(x => useKind(x) === 'act').length;
  return `<article class="card"><span class="tab">연습하기</span><h3>${ACT}</h3><div class="ths">${[0, 1, 2, 3].map(i => img(ACPICS[i])).join('')}</div><p class="sub">“친구가 내 색연필을 가져갔어요. 어떻게 할까요?”처럼 장면을 보고 할 일을 고르면, 그다음에 어떻게 되는지 나옵니다. 맞고 틀림은 없고, 돌아가서 다른 방법도 해 볼 수 있습니다. 수업할 때는 Claude 사용량을 쓰지 않습니다.</p>${n ? `<p class="small">저장한 상황 연습 ${n}개가 이 목록 아래쪽에 있습니다.</p>` : ''}<div class="row"><button type="button" class="line" data-actask>직원에게 부탁하기</button><button type="button" class="line" data-actnew>직접 쓰기</button><button type="button" class="line" data-acttry>예시 보기</button></div></article>`;
}
const acSample = () => { const { pics, ...s } = ACSAMPLE; return { ...s, pics: Object.fromEntries(acList(s.text).map((x, i) => [picKey(x), pics[i]])) }; };
function acTry() {
  if (!ready()) return; const old = byTitle(ACSAMPLE.title); if (old && useKind(old) === 'act') return playNote(old.id);
  const now = Date.now(), id = put('saved', { ...acSample(), title: uniq(ACSAMPLE.title), kids: [], at: now, up: now, demo: true }); if (id) { playNote(id); toast('예시를 지식그물에 넣었습니다. 말을 고쳐 우리 반 것으로 써도 됩니다.'); }
}

/* ---------- 직원에게 부탁하기 ---------- */
// 부탁하는 글만 만들어 대화창에 넣어 둔다. 보내는 것은 선생님이 누른다
const ACEX = ['친구가 내 물건을 가져갔을 때', '놀이에 같이 끼고 싶을 때', '시간표가 갑자기 바뀌었을 때', '교실이 너무 시끄러울 때', '모르는 문제가 나왔을 때', '놀이에서 졌을 때'];
function acWant(kept) {
  if (!ready()) return; const sid = staffOf('story').gone ? team()[0]?.id : 'story', d = kept || { t: '', n: 2, m: 3, odd: false }, chips = (k, l) => l.map(v => `<button type="button" class="chip" data-k="${k}" data-v="${v}" aria-pressed="${d[k] === v}">${v}개</button>`).join('');
  const f = openDlg(`<h2>상황 연습 부탁하기</h2><p class="sub">‘${esc(staffOf(sid).name)}’ 직원에게 보낼 글을 만들어 대화창에 넣어 둡니다. 대화창에서 학생을 고른 뒤 보내면 그 학생 카드에 맞추어 씁니다.</p>
    <label class="f" for="acT">어떤 상황을 연습할까요?<input id="acT" maxlength="200" autocomplete="off" value="${esc(d.t)}" placeholder="예: 모둠 활동에서 친구가 내 색연필을 가져갔을 때"></label>
    <div class="row" role="group" aria-label="자주 겪는 상황">${ACEX.map(t => `<button type="button" class="chip" data-ex="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <div class="f stack" style="gap:6px"><b>비슷한 상황 몇 개</b><div class="row" role="group" aria-label="비슷한 상황 몇 개">${chips('n', [1, 2, 3])}</div></div>
    <div class="f stack" style="gap:6px"><b>상황마다 고르는 방법</b><div class="row" role="group" aria-label="상황마다 고르는 방법">${chips('m', [2, 3, 4])}</div><p class="small" id="acP"></p></div>
    <div class="f stack" style="gap:6px"><div class="row"><button type="button" class="chip" data-odd aria-pressed="${d.odd}">잘 통하지 않는 방법도 하나 넣기</button></div><p class="small">켜면 ‘소리를 크게 질러요’ 같은 방법도 하나 나옵니다. 결과는 꾸중 없이 일어난 일만 보여 줍니다.</p></div>
    <p class="warn" id="acE" role="alert" hidden></p><div class="row"><button class="main">부탁할 글 만들기</button>${CLOSE}</div>`, 'wide');
  const show = () => { for (const b of f.querySelectorAll('[data-k]')) b.setAttribute('aria-pressed', d[b.dataset.k] === +b.dataset.v); f.querySelector('[data-odd]').setAttribute('aria-pressed', d.odd); $('acP').textContent = `그림은 모두 ${d.n * (1 + d.m * 2)}장쯤 필요합니다. 그림이 많을수록 그릴 때 Claude 사용량을 더 씁니다.`; };
  f.oninput = () => { d.t = $('acT').value; $('acE').hidden = true; };
  f.onclick = e => { const b = e.target.closest('button'); if (!b) return; const { k, v, ex } = b.dataset; if (k) d[k] = +v; if ('odd' in b.dataset) d.odd = !d.odd; if (ex) { $('acT').value = d.t = ex; $('acE').hidden = true; $('acT').focus(); } if (k || 'odd' in b.dataset) show(); };
  f.onsubmit = e => {
    e.preventDefault(); const t = noStop(d.t.replace(/\s+/g, ' ').trim()); if (!t) { $('acE').textContent = '연습할 상황을 적어 주세요.'; $('acE').hidden = false; return $('acT').focus(); }
    const k = 's/' + sid; S.drafts[k] = `상황 연습을 만들어 주세요. 연습할 상황: ${t}. ${d.n > 1 ? `비슷한 상황을 ${d.n}개` : '상황은 1개만'}, 고르는 방법은 상황마다 ${d.m}개씩 넣어 주세요.${d.odd ? ' 그 가운데 하나는 잘 통하지 않는 방법으로 넣고, 결과는 꾸중 없이 일어난 일만 써 주세요.' : ''}`; closeDlg(); openTalk(k);
  };
  keepText(f, () => acWant(d), () => !!d.t.trim()); show(); $('acT').focus();
}

/* ---------- 직접 쓰기, 말 고치기 ---------- */
const acWrite = l => l.map((x, i) => [`### 상황 ${i + 1}`, x.pic && `그림: ${x.pic}`, `말: ${x.say}`, ...x.opts.flatMap((o, j) => [[o.say, o.pic, '고르기'], [o.end, o.epic, '결과']].filter(y => y[0]).map(([t, p, k]) => `${k} ${j + 1}: ${t}${p ? ` (그림: ${p})` : ''}`))].filter(Boolean).join('\n')).join('\n\n');
// 노트에서 상황이 적힌 곳만 새 글로 바꾼다. 선생님용 설명과 노트 링크처럼 다른 글은 그대로 둔다
function acSwap(text, l) {
  const out = [], tail = []; let at = -1, inside = false;
  for (const raw of String(text || '').split('\n')) { const t = acLine(raw); if (ACHEAD.test(t)) { if (at < 0) at = out.length; inside = true; continue; } if (/^#{1,6}\s/.test(t)) inside = false; if (!inside) out.push(raw); else if (t && !ACLINE.test(t)) tail.push(raw); }
  const n = at < 0 ? out.length : at; return [out.slice(0, n).join('\n').trim(), acWrite(l), tail.join('\n').trim(), out.slice(n).join('\n').trim()].filter(Boolean).join('\n\n');
}
const acTidy = (t, n = ACLEN) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, n), acDraw = t => acTidy(String(t || '').replace(/[()]/g, ' '), 200), acOpt = () => ({ say: '', pic: '', end: '', epic: '' });
function acDlg(id, kept) {
  if (!ready()) return; const was = id && box.saved.get(id); if (id && !was) return; const from = { title: '', kids: [], l: was ? acts(was.text) : [{ say: '', pic: '', opts: [acOpt(), acOpt(), acOpt()] }], see: false };
  const d = kept || structuredClone(from), first = JSON.stringify(from.l), kids = rows('students').reverse(), moved = () => JSON.stringify(d.l) !== first || !!d.title.trim(), back = () => id ? playNote(id) : closeDlg();
  // 말만 바꾸면 이미 있는 그림이나 사진을 그대로 쓴다. 그림 설명이 없던 것은 예전 말을 설명으로 남긴다
  for (const x of d.l) for (const o of [x, ...x.opts]) { if (o.k0 == null) o.k0 = !o.pic && was && picFor({ ...was, id }, o) ? o.say : ''; if (o.end != null && o.e0 == null) o.e0 = !o.epic && o.end && was && picFor({ ...was, id }, { pic: '', say: o.end }) ? o.end : ''; }
  const f = openDlg(`<h2>${id ? '말 고치기' : '상황 연습 직접 쓰기'}</h2><p class="sub">학생이 읽거나 들을 말이니 한 문장으로 짧게 써 주세요. 결과는 그 방법을 쓴 뒤에 일어나는 일입니다.</p>
    ${id ? '' : `<label class="f" for="acN">제목<input id="acN" maxlength="60" autocomplete="off" value="${esc(d.title)}" placeholder="비워 두면 첫 상황으로 정합니다"></label>`}
    <div class="stack" id="acL"></div><div class="row"><button type="button" class="line" data-x="add">상황 더하기</button><button type="button" class="chip" data-x="see"></button></div><p class="small" id="acS"></p>
    ${!id && kids.length ? `<div class="row" id="acK"><span class="small">누구에게 맞춘 자료인가요?</span>${kids.map(c => `<button type="button" class="chip" data-kid="${esc(c.id)}" aria-pressed="${d.kids.includes(c.id)}">${esc(c.alias)}</button>`).join('')}</div>` : ''}
    <div class="warn" id="acR" role="alert" hidden></div><p class="warn" id="acE" role="alert" hidden></p><div class="row"><button class="main">저장하고 그림 준비하기</button>${id ? '<button type="button" class="line" data-x="back">저장하지 않고 돌아가기</button>' : ''}${CLOSE}</div>`, 'wide');
  const bad = (t, at) => { $('acE').textContent = t; $('acE').hidden = !t; if (at) f.querySelector(`[data-f="${at}"]`)?.focus(); };
  const show = () => {
    const box1 = (at, label, v, hint, n = ACLEN) => `<label class="f">${label}<input data-f="${at}" maxlength="${n}" autocomplete="off" value="${esc(v)}" placeholder="${hint}"></label>`, pic1 = (at, v) => d.see ? box1(at, '그림 설명', v, '그림에 보일 것', 200) : '';
    $('acL').innerHTML = d.l.map((x, i) => `<div class="acs" role="group" aria-label="상황 ${i + 1}"><div class="row"><b>상황 ${i + 1}</b>${d.l.length > 1 ? `<button type="button" class="line" data-x="out" data-i="${i}" aria-label="상황 ${i + 1} 빼기">빼기</button>` : ''}</div>${box1(`${i}.say`, '무슨 일이 있나요?', x.say, '예: 친구가 내 색연필을 가져갔어요. 어떻게 할까요?')}${pic1(`${i}.pic`, x.pic)}
      ${x.opts.map((o, j) => `<div class="aco1" role="group" aria-label="상황 ${i + 1}의 방법 ${j + 1}"><b>${j + 1}</b><div>${box1(`${i}.${j}.say`, '고르는 방법', o.say, '예: “돌려줘.” 하고 말해요')}${pic1(`${i}.${j}.pic`, o.pic)}</div><div>${box1(`${i}.${j}.end`, '결과', o.end, '예: 친구가 돌려주었어요')}${pic1(`${i}.${j}.epic`, o.epic)}</div>${x.opts.length > 2 ? `<button type="button" class="line" data-x="cut" data-i="${i}" data-j="${j}" aria-label="상황 ${i + 1}의 방법 ${j + 1} 빼기">빼기</button>` : ''}</div>`).join('')}
      ${x.opts.length < ACO ? `<div class="row"><button type="button" class="line" data-x="opt" data-i="${i}" aria-label="상황 ${i + 1}에 방법 더하기">방법 더하기</button></div>` : ''}</div>`).join('');
    f.querySelector('[data-x=add]').disabled = d.l.length >= ACN; const s = f.querySelector('[data-x=see]'); s.setAttribute('aria-pressed', d.see); s.textContent = d.see ? '그림 설명 접기' : '그림 설명도 쓰기';
    $('acS').textContent = d.see ? '그림 설명은 Claude가 그림을 그릴 때 봅니다. 설명을 바꾸면 그 그림은 다시 그려야 합니다. 비워 두면 말만 보고 그립니다.' : id ? '말만 고치면 그림은 그대로 둡니다. 뜻이 달라졌으면 ‘그림 설명도 쓰기’에서 설명도 고쳐 주세요.' : '그림은 저장한 다음 화면에서 그리거나 사진으로 넣습니다.';
  };
  const save = () => {
    bad(''); const l = d.l.map((x, i) => ({ ...x, i })).filter(x => x.say.trim() || x.opts.some(o => o.say.trim() || o.end.trim())); if (!l.length) return bad('상황을 하나 이상 적어 주세요.', '0.say');
    for (const x of l) { if (!x.say.trim()) return bad(`상황 ${x.i + 1}에 무슨 일이 있는지 적어 주세요.`, `${x.i}.say`); const no = x.opts.findIndex(o => !o.say.trim() && o.end.trim()); if (no >= 0) return bad(`상황 ${x.i + 1}의 방법 ${no + 1}에 고르는 방법을 적어 주세요.`, `${x.i}.${no}.say`); if (x.opts.filter(o => o.say.trim()).length < 2) return bad(`상황 ${x.i + 1}에 고르는 방법을 두 가지 이상 적어 주세요.`, `${x.i}.${x.opts.findIndex(o => !o.say.trim())}.say`); }
    const all = { title: d.title }; l.forEach((x, i) => { all[`${i}.say`] = x.say; all[`${i}.pic`] = x.pic; x.opts.forEach((o, j) => { for (const k of ['say', 'pic', 'end', 'epic']) all[`${i}.${j}.${k}`] = o[k]; }); });
    guard($('acR'), all, '이대로 저장', v => {
      const now = Date.now(), old = id && box.saved.get(id); if (id && !old) { closeDlg(); return toast('그 사이에 지운 노트라서 저장하지 못했습니다.'); }
      const g = (o, at, k, kp, k0) => { const say = acTidy(v[`${at}.${k}`]), pic = acDraw(v[`${at}.${kp}`]) || (k0 && k0 !== say ? acDraw(k0) : ''); return { [k]: say, [kp]: pic }; };
      const out = l.map((x, i) => ({ ...g(x, i, 'say', 'pic', x.k0), opts: x.opts.map((o, j) => ({ ...g(o, `${i}.${j}`, 'say', 'pic', o.k0), ...g(o, `${i}.${j}`, 'end', 'epic', o.e0) })).filter(o => o.say) })), text = acSwap(old ? old.text : '', out);
      let n = { ...(old || { staff: 'story', kind: 'doc', tags: ['상황연습'], at: now, sum: acCut(`${acHead(out[0])}. 이럴 때 할 수 있는 방법을 골라 보는 상황 연습`, 110), kids: d.kids }), title: old ? old.title : uniq(acTidy(v.title, 60) || `${acCut(acHead(out[0]), 30)} 상황 연습`), text, up: now }; delete n.demo; n = withPrev(n, old || undefined);
      const nid = put('saved', n, id || undefined); if (!nid) return; if (!old) fileUnder('상황 연습', n); fileNote({ ...n, id: nid }); playNote(nid); toast(old ? '말을 고쳤습니다.' : '상황 연습을 저장했습니다. 이제 그림을 준비해 주세요.');
    });
  };
  f.oninput = e => { bad(''); if (e.target.id === 'acN') d.title = e.target.value; const [i, j, k] = (e.target.dataset.f || '').split('.'); if (!i) return; if (k) d.l[i].opts[j][k] = e.target.value; else d.l[i][j] = e.target.value; };
  f.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const { x, kid } = b.dataset, i = +b.dataset.i, j = +b.dataset.j, to = at => { show(); f.querySelector(`[data-f="${at}"]`)?.focus(); }; if (kid) { d.kids = d.kids.includes(kid) ? d.kids.filter(y => y !== kid) : [...d.kids, kid]; return b.setAttribute('aria-pressed', d.kids.includes(kid)); } if (!x) return; bad('');
    if (x === 'back') return back(); if (x === 'see') { d.see = !d.see; show(); return b.focus(); } if (x === 'add') { d.l.push({ say: '', pic: '', opts: [acOpt(), acOpt(), acOpt()] }); return to(`${d.l.length - 1}.say`); }
    if (x === 'out') { d.l.splice(i, 1); return to(`${Math.min(i, d.l.length - 1)}.say`); } if (x === 'opt') { d.l[i].opts.push(acOpt()); return to(`${i}.${d.l[i].opts.length - 1}.say`); } if (x === 'cut') { d.l[i].opts.splice(j, 1); return to(`${i}.${Math.min(j, d.l[i].opts.length - 1)}.say`); }
  };
  f.onsubmit = e => { e.preventDefault(); save(); }; keepText(f, () => acDlg(id, d), moved); show(); if (!id) $('acN').focus();
}

/* ---------- 예시 ---------- */
const ACARM = { give: '<path d="M-30 38l-12 40M30 40l58 14" stroke="#f3c9a0" stroke-width="13" fill="none"/>', take: '<path d="M30 38l12 40M-30 40l-58 14" stroke="#f3c9a0" stroke-width="13" fill="none"/>', ears: '<path d="M-30 38l-26-14 20-32M30 38l26-14-20-32" stroke="#f3c9a0" stroke-width="13" fill="none"/>', one: '<path d="M-30 38l-12 40" stroke="#f3c9a0" stroke-width="13"/>', wide: '<path d="M-30 40l-44 46M30 40l44 46" stroke="#f3c9a0" stroke-width="13"/>' };
// 사람이 크게 보이도록 가운데를 당겨 그린다
const ACSHOT = (wall, body) => SHOT(wall, '#efc391', `<g transform="translate(320 262) scale(1.32) translate(-320 -262)">${body}</g>`), ACSAD = s => s.replace('M-9 8q9 8 18 0', 'M-9 13q9-8 18 0'), ACLOUD = s => s.replace('<path d="M-9 8q9 8 18 0" fill="none"/>', '<ellipse cx="0" cy="13" rx="8" ry="9" fill="#7a2a20"/>');
const ACME = (x, arms = ARM.rest, y = 134) => PERSON(x, y, '#ffd43b', '#3b2a20', arms), ACYOU = (x, arms = ARM.rest) => PERSON(x, 134, '#14a3a3', '#1d1b16', arms), ACYOU2 = (x, arms = ARM.rest) => PERSON(x, 134, '#d9437f', '#6b3f22', arms), ACTEA = x => `<g transform="translate(${x} 120) scale(1.08)">${PERSON(0, 0, '#8d63dc', '#6d6459', ARM.rest)}</g>`;
const ACPEN = (x, y, c, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})" stroke="#1d1b16" stroke-width="4" stroke-linejoin="round"><path d="M-34-8h48l20 8-20 8h-48z" fill="${c}"/></g>`, ACDESK = '<path d="M40 244h560v26H40z" fill="#dc9c63" stroke="#1d1b16" stroke-width="5"/>';
const ACPAPER = (x, y, c) => `<g stroke="#1d1b16" stroke-width="4" stroke-linejoin="round"><path d="M${x} ${y}h108l16-24h-108z" fill="#fff"/><path d="M${x + 24} ${y - 8}q22-20 38-4t34-4" fill="none" stroke="${c}" stroke-width="6"/></g>`, ACBUB = (x, y, body) => `<g transform="translate(${x} ${y})"><path d="M-46-30h92a16 16 0 0 1 16 16v28a16 16 0 0 1-16 16h-58l-22 20-4-20h-8a16 16 0 0 1-16-16v-28a16 16 0 0 1 16-16z" fill="#fff" stroke="#1d1b16" stroke-width="4" stroke-linejoin="round"/>${body}</g>`;
const ACNOISE = (x, y, k = 1, c = '#e2452f') => `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M-14-26l14 18-18 14 18 20M14-34l16 22-22 18 22 24"/></g>`, ACMUFF = x => `<g transform="translate(${x} 134)" stroke="#1d1b16" stroke-width="4"><path d="M-40-8q0-46 40-46t40 46" fill="none" stroke="#2151c4" stroke-width="10"/><rect x="-50" y="-24" width="18" height="34" rx="8" fill="#4a78ea"/><rect x="32" y="-24" width="18" height="34" rx="8" fill="#4a78ea"/></g>`;
// 입에 손가락을 댄 모습. 얼굴 위에 덧그린다
const ACHUSH = x => `<g transform="translate(${x} 134)" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M30 42l16 16-38-24M2 28V9" stroke="#1d1b16" stroke-width="17"/><path d="M30 42l16 16-38-24" stroke="#f3c9a0" stroke-width="12"/><path d="M2 28V9" stroke="#f3c9a0" stroke-width="10"/></g>`;
const ACASK = ACPEN(-14, 2, '#e2452f') + '<path d="M30-8q0-11 11-11t11 10q0 8-11 12v5" fill="none" stroke="#2151c4" stroke-width="7" stroke-linecap="round"/><circle cx="41" cy="19" r="4.5" fill="#2151c4"/>';
const [ACW, ACY] = ['#bfe3f2', '#ffe9b0'], ACPICS = [
  ACSHOT(ACW, ACSAD(ACME(215)) + ACYOU(430, ACARM.take) + ACDESK + ACPAPER(155, 262, '#e2452f') + ACPEN(330, 188, '#e2452f', 200)),
  ACSHOT(ACW, ACME(205, ACARM.give) + ACYOU(445, ARM.hold) + ACDESK + ACPAPER(130, 262, '#e2452f') + ACPEN(445, 208, '#e2452f', -20) + ACBUB(322, 112, ACPEN(0, 0, '#e2452f'))),
  ACSHOT(ACW, ACME(210, ACARM.give) + ACYOU(430, ACARM.take) + ACDESK + ACPAPER(130, 262, '#e2452f') + ACPEN(320, 188, '#e2452f', 180)),
  ACSHOT(ACW, ACME(205, ARM.up) + ACTEA(462) + ACBUB(338, 108, ACASK)),
  ACSHOT(ACW, ACTEA(320) + ACME(180, ARM.hold) + ACYOU(460) + ACDESK + ACPAPER(120, 262, '#e2452f') + ACPEN(180, 208, '#e2452f', -20)),
  ACSHOT(ACW, ACME(240, ARM.up) + ACDESK + ACPEN(300, 122, '#4a78ea', -60) + ACPEN(424, 176, '#1f8a4c', -84) + ACPEN(446, 172, '#ffd43b', -90) + ACPEN(468, 176, '#8d63dc', -96) + '<path d="M404 180h84l-8 66h-68z" fill="#aab4c2" stroke="#1d1b16" stroke-width="5"/>' + ACPAPER(120, 262, '#e2452f')),
  ACSHOT(ACW, ACME(320, ACARM.wide) + '<g stroke="#1d1b16" stroke-width="5"><path d="M246 176h148v98H246z" fill="#fff"/><path d="M262 256q24-42 46-14t50-20" fill="none" stroke="#2151c4" stroke-width="11" stroke-linecap="round"/><circle cx="286" cy="206" r="13" fill="#4a78ea"/></g><circle cx="246" cy="222" r="9" fill="#f3c9a0" stroke="#1d1b16" stroke-width="4"/><circle cx="394" cy="222" r="9" fill="#f3c9a0" stroke="#1d1b16" stroke-width="4"/>'),
  ACSHOT(ACY, ACSAD(ACME(320, ACARM.ears)) + ACLOUD(ACYOU(140)) + ACLOUD(ACYOU2(500)) + ACNOISE(222, 124, 1.1) + ACNOISE(416, 124, 1.1)),
  ACSHOT(ACY, ACME(320, ACARM.ears) + ACMUFF(320)),
  ACSHOT(ACY, ACME(320, ARM.hold) + ACMUFF(320) + ACDESK + ACPAPER(262, 262, '#4a78ea') + ACNOISE(190, 130, .55, '#98a3b1') + ACNOISE(446, 130, .55, '#98a3b1')),
  ACSHOT(ACY, ACME(205, ACARM.give) + ACTEA(462) + `<rect x="286" y="138" width="92" height="92" rx="10" fill="#fff" stroke="#1d1b16" stroke-width="5"/><g transform="translate(292 144) scale(.4)">${inner(BASE.쉬고싶어)}</g>`),
  ACSHOT('#d9cdf3', '<path d="M452 84h100v176H452z" fill="#8d63dc" stroke="#1d1b16" stroke-width="5"/><path d="M485 84v176M519 84v176" stroke="#1d1b16" stroke-width="3"/>' + ACME(280, ARM.hold, 150) + '<path d="M170 318q-8-78 62-78h96q70 0 62 78z" fill="#3fae5a" stroke="#1d1b16" stroke-width="5"/><path d="M216 268q64 22 128 0" fill="none" stroke="#1d1b16" stroke-width="4"/>'),
  ACSHOT(ACY, ACME(195, ACARM.one) + ACHUSH(195) + ACYOU(400) + ACYOU2(500) + ACBUB(306, 112, ACNOISE(0, 4, .5, '#1d1b16'))),
  ACSHOT(ACY, ACME(180) + ACYOU(370, ACARM.one) + ACHUSH(370) + ACYOU2(488, ACARM.one) + ACHUSH(488))
];
const ACSAMPLE = { staff: 'story', title: '친구들과 있을 때 상황 연습', tags: ['상황연습', '예시'], sum: '색연필을 친구가 가져갔을 때와 교실이 시끄러울 때 할 수 있는 방법을 골라 보는 상황 연습', pics: ACPICS, text: `### 상황 1
그림: 노란 옷을 입은 하늘이가 그림을 그리는데 친구가 빨간 색연필을 가져간다
말: 내가 쓰던 색연필을 친구가 가져갔어요. 어떻게 할까요?
고르기 1: “돌려줘.” 하고 말해요 (그림: 하늘이가 손을 내밀며 말한다)
결과 1: 친구가 “미안해.” 하고 돌려주었어요. (그림: 친구가 하늘이에게 빨간 색연필을 건넨다)
고르기 2: 선생님께 도와 달라고 해요 (그림: 하늘이가 손을 들고 선생님을 부른다)
결과 2: 선생님이 함께 말해 주셨어요. (그림: 선생님이 두 사람 사이에 서고 하늘이가 색연필을 들고 있다)
고르기 3: 다른 색연필을 써요 (그림: 하늘이가 파란 색연필을 꺼내 든다)
결과 3: 파란색으로 그림을 끝까지 그렸어요. (그림: 하늘이가 파란 그림을 들어 보인다)

### 상황 2
그림: 하늘이가 교실에서 귀를 막고 있고 둘레에 큰 소리가 난다
말: 교실이 너무 시끄러워요. 어떻게 할까요?
고르기 1: 귀마개를 써요 (그림: 하늘이가 두 손으로 귀마개를 쓴다)
결과 1: 소리가 작아져서 편해졌어요. (그림: 귀마개를 쓴 하늘이가 그림을 그린다)
고르기 2: 쉬고 싶다고 카드를 보여 줘요 (그림: 하늘이가 선생님께 쉼 카드를 보여 준다)
결과 2: 조용한 자리에서 잠깐 쉬었어요. (그림: 하늘이가 푹신한 의자에 앉아 쉰다)
고르기 3: “조금만 조용히 해 줘.” 하고 말해요 (그림: 하늘이가 친구들에게 작은 소리로 말해 달라고 한다)
결과 3: 친구들이 목소리를 낮추었어요. (그림: 친구가 입에 손가락을 대고 있다)

### 선생님용
- 고른 뒤에 바로 “다른 방법도 해 볼까요?” 하고 권해 보세요. 어떤 방법을 골라도 괜찮습니다.
- 우리 반에서 실제로 쓰는 귀마개, 쉼 카드, 조용한 자리의 사진으로 그림을 바꾸면 더 쉽게 떠올립니다.
- 실제로 그 일이 있기 전, 편안할 때 짧게 여러 번 해 봅니다.` };
