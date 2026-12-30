// ○× 답하기. 선생님이 적은 질문을 크게 띄우고 학생이 차례로 ○나 ×를 누른다. Claude를 부르지 않는다
// ○는 늘 '네', ×는 늘 '아니요'다. 여러 학생이면 모두 답한 뒤에 모아 보고, 답은 그다음에 보인다
// 정답이 있는 질문을 모아 볼 때는 몇 명인지만 보이고 누가 골랐는지는 적지 않는다
// 질문은 반 전체 설정에 넣는다. oxq: [{ t: 질문, a: 'o' | 'x' | ''(정답 없음), w: 그림 낱말 }]
const OXMAX = 10, OXLEN = 50, OXT = { o: '네', x: '아니요', n: '잘 모르겠어요' };
const OXP = { o: SQ('<circle cx="100" cy="100" r="64" fill="none" stroke="#2151c4" stroke-width="30"/>'), x: SQ('<path d="M46 46 154 154M154 46 46 154" fill="none" stroke="#d23a25" stroke-width="32"/>'), both: SQ('<circle cx="56" cy="100" r="36" fill="none" stroke="#2151c4" stroke-width="20"/><path d="M118 70 178 130M178 70 118 130" fill="none" stroke="#d23a25" stroke-width="21"/>') };
const OXAI = [['방금 말한 것은 사람일까요?', '', '로봇'], ['씩씩한 친구로 바꾸면 인사가 달라질까요?', '', '공룡'], ['AI는 사람이에요?', 'x', '로봇'], ['AI도 틀릴 때가 있어요?', 'o', '컴퓨터'], ['전화번호를 AI에게 말해도 돼요?', 'x', '']].map(([t, a, w]) => ({ t, a, w }));
const OXAI2 = [['AI의 말은 언제나 맞을까요?', '', '로봇'], ['이 AI는 우리 그림을 보고 말했어요?', 'x', '로봇'], ['AI의 말을 들으면 확인해야 해요?', 'o', '컴퓨터']].map(([t, a, w]) => ({ t, a, w })); // 첫 질문은 수업 끝에 다시 묻는다. 정답을 정해 두면 처음 모아 볼 때 답이 드러난다
const oxTidy = (t, n) => typeof t === 'string' ? t.replace(/\s+/g, ' ').trim().slice(0, n) : '';
const cleanOx = l => (Array.isArray(l) ? l : []).filter(isObj).map(x => ({ t: oxTidy(x.t, OXLEN), a: x.a === 'o' || x.a === 'x' ? x.a : '', w: oxTidy(x.w, 20) })).filter(x => x.t).slice(0, OXMAX);
const oxSet = () => cleanOx(cls().oxq);

/* ---------- 지금 묻는 것 ---------- */
// 질문은 수업을 시작할 때 옮겨 둔다. r[질문 번호]: { v: 학생이 고른 것, all: 학생을 고르지 않고 할 때 차례로 고른 것, pick: 지금 고른 것, st: 'ask' | 'see' | 'show', tries, old: 다시 고르기 전 }
const oxNew = () => { const q = oxSet(); return { q: q.length ? q : [{ t: '', a: '', w: '' }], at: 0, r: [] }; }; // 적은 질문이 없으면 말로 묻는다
const oxNow = () => S.live.ox ||= oxNew(), oxR = (g = oxNow()) => g.r[g.at] ||= { v: {}, all: [], pick: '', st: 'ask', tries: 0, old: [] };
const oxText = q => q.t || '선생님 말을 잘 듣고 골라요.', oxKids = () => (S.live.who || []).filter(i => box.students.has(i)), oxMany = () => oxKids().length > 1;
// 아직 답하지 않은 학생. 질문마다 먼저 답하는 학생이 바뀌고, 쉬는 학생은 건너뛴다
const oxWait = (r, g = oxNow()) => { const l = oxKids(), n = g.at % (l.length || 1); return [...l.slice(n), ...l.slice(0, n)].filter(i => !r.v[i] && !S.live.rest?.[i]); };
const oxVotes = r => oxMany() ? oxKids().filter(i => r.v[i]).map(i => [i, r.v[i]]) : lookKey() === 'all' ? [...r.all, r.pick].filter(Boolean).map(v => ['all', v]) : r.v[lookKey()] ? [[lookKey(), r.v[lookKey()]]] : [];
const oxNum = l => Object.keys(OXT).map(v => [v, l.filter(x => x === v).length]), oxCount = l => oxNum(l).filter(x => x[1]).map(([v, n]) => `${OXT[v]} ${n}명`).join(', ');
const oxRight = (q, r) => { const l = oxVotes(r); return !!q.a && l.length > 0 && l.every(x => x[1] === q.a); };
const oxDone = k => { const g = S.live.ox; return shown() === 'ox' && g?.r[g.at]?.st === 'ask' && !!g.r[g.at].v[k]; };
function oxSay() {
  const g = oxNow(), q = g.q[g.at]; if (!q) return '모두 답했어요!'; const r = oxR(g), l = oxVotes(r).map(x => x[1]);
  if (r.st === 'see') return `${oxCount(l)}이에요.${q.a && !oxRight(q, r) && !r.tries ? ' 다시 생각해 볼까요?' : ''}`;
  if (r.st === 'show') return `${oxRight(q, r) ? '맞아요! ' : ''}답은 ${OXT[q.a]}예요.`;
  return `${r.tries ? '다시 생각해 볼까요? ' : ''}${oxText(q)}`;
}

/* ---------- 학생 화면 ---------- */
const oxTrail = g => g.q.length > 1 ? `<ol class="trail" aria-label="${g.q.length}개 가운데 ${g.at + 1}번째">${g.q.map((_, i) => `<li class="${i === g.at ? 'now' : i < g.at ? 'done' : ''}">${i < g.at ? '✓' : i + 1}</li>`).join('')}</ol>` : '';
function oxView() {
  const L = S.live, g = oxNow(), q = g.q[g.at], B = (s, t, c = 'line', off) => `<button type="button" class="${c}" data-s="${s}"${off ? ' disabled' : ''}>${t}</button>`, back = g.at ? B('prev', '이전') : '';
  if (!q) {
    const sure = g.q.filter(x => x.a), more = g.q.length < OXMAX * 2, only = L.ids.length < 2;
    return `${gsAskP('모두 답했어요!')}${sure.length ? `<ul class="oxsum">${sure.map(x => `<li>${img(OXP[x.a])}<span>${esc(seen(x.t))} <b>${OXT[x.a]}</b></span></li>`).join('')}</ul>` : ''}<div class="acts">${back}${B('again', '처음부터 다시')}${more ? B('free', '말로 하나 더 묻기', only ? 'main' : 'line') : ''}${only ? '' : B('home', '다른 것 하기', 'main')}</div>`;
  }
  const r = oxR(g), k = lookKey(), many = oxMany(), votes = oxVotes(r), p = q.w && gsPic(q.w), ask = `<div class="ask">${p ? img(p) : ''}${gsAskP(seen(oxText(q)))}</div>`;
  if (r.st === 'see') {
    const n = Object.fromEntries(oxNum(votes.map(x => x[1]))), who = v => q.a || !many ? `<div class="oxtok" aria-hidden="true">${'<i></i>'.repeat(Math.min(n[v], 12))}</div>` : `<div class="oxwho">${votes.filter(x => x[1] === v).map(([i]) => `<span>${turnFace(i)}${esc(seen(box.students.get(i).alias))}</span>`).join('')}</div>`;
    return `${oxTrail(g)}${ask}<div class="tiles opts oxsee" style="--n:2">${['o', 'x'].map(v => `<div class="tile">${img(OXP[v])}<b>${OXT[v]} ${n[v]}명</b>${n[v] ? who(v) : ''}</div>`).join('')}</div>${n.n ? `<p class="hint">${OXT.n} ${n.n}명</p>` : ''}${q.a && !oxRight(q, r) && !r.tries ? '<p class="big2 oxre">다시 생각해 볼까요?</p>' : ''}<div class="acts">${back}${gsHear}${B('again', '다시 고르기')}${q.a ? B('show', '답 보기', 'main') : B('go', '다음', 'main')}</div>`;
  }
  if (r.st === 'show') return `${oxTrail(g)}${ask}<div class="tiles opts one oxans"><div class="tile">${img(OXP[q.a])}<b>${OXT[q.a]}</b></div></div><p class="big2 oxre">${oxRight(q, r) ? '맞아요! ' : ''}답은 ‘${OXT[q.a]}’예요.</p><div class="acts">${back}${gsHear}${B('go', '다음', 'main')}</div>`;
  const mine = k === 'all' ? r.pick : r.v[k] || '', rest = oxWait(r, g).filter(i => i !== k), some = Object.keys(r.v).some(i => i !== k), n = votes.length - (many && r.v[k] ? 1 : 0);
  const main = many ? rest.length ? ['pass', '다음 친구'] : ['see', '모아 보기'] : r.all.length ? ['see', '모아 보기'] : q.a ? ['see', '확인하기'] : ['go', '다음'];
  return `${oxTrail(g)}${ask}${r.tries ? '<p class="big2 oxre">다시 생각해 볼까요?</p>' : ''}
    <div class="tiles opts oxask" style="--n:2">${['o', 'x'].map(v => `<button type="button" class="tile opt" data-o="${v}" aria-pressed="${mine === v}">${img(OXP[v])}<b>${OXT[v]}</b></button>`).join('')}<button type="button" class="tile opt oxno" data-o="n" aria-pressed="${mine === 'n'}"><b>${OXT.n}</b></button></div>
    ${many && n ? `<p class="hint">${n}명이 답했어요.</p>` : ''}<div class="acts">${back}${gsHear}${many ? some && rest.length ? B('see', '모아 보기') : some ? '' : B('go', '넘어가기') : k === 'all' ? B('other', '다음 사람', 'line', !mine) : ''}${B(main[0], main[1], 'main', !mine)}</div>`;
}
// 여럿이 할 때는 아직 답하지 않은 학생 차례로 바로 넘어간다
const oxGo = () => { hush(); const g = oxNow(), r = g.q[g.at] && oxR(g), w = r?.st === 'ask' && oxMany() && oxWait(r, g)[0]; return w ? takeTurn(w) : gsGo(oxSay()); };
const oxTurn = id => { const g = oxNow(), r = g.q[g.at] && oxR(g); if (r?.st === 'see' && !r.v[id]) r.st = 'ask'; }; // 모아 보다가 답하지 않은 학생을 고르면 그 학생에게 묻는다
const oxRound = r => { r.old = [...r.old, { v: r.v, all: [...r.all, r.pick].filter(Boolean) }].slice(-4); Object.assign(r, { v: {}, all: [], pick: '', st: 'ask', tries: r.tries + 1 }); };
function oxClick({ o, s }) {
  const L = S.live, g = oxNow(), q = g.q[g.at], k = lookKey(); if (s === 'hear') return void tell(oxSay());
  if (s === 'prev') { if (!g.at) return; hush(); g.at--; return gsGo(oxSay()); }
  if (!q) { if (s === 'again') { L.oxs = [...(L.oxs || []), g].slice(-4); L.ox = null; return oxGo(); } if (s === 'free' && g.q.length < OXMAX * 2) { g.q.push({ t: '', a: '', w: '' }); return oxGo(); } return; }
  const r = oxR(g), v = oxVotes(r); if (s === 'go') { if (r.st === 'ask' && !v.length && !oxMany()) return; if (k === 'all' && r.pick) { r.all.push(r.pick); r.pick = ''; } g.at++; return oxGo(); }
  if (s === 'again' && r.st === 'see') { oxRound(r); return oxGo(); } if (s === 'show' && r.st === 'see' && q.a) { r.st = 'show'; return gsGo(oxSay()); } if (r.st !== 'ask') return;
  if (o != null) {
    if (!Object.hasOwn(OXT, o)) return; if (k === 'all') r.pick = o; else r.v[k] = o;
    for (const b of $('show').querySelectorAll('[data-o]')) b.setAttribute('aria-pressed', b.dataset.o === o); for (const b of $('show').querySelectorAll('.acts button:disabled')) b.disabled = false; return void tell(OXT[o]);
  }
  if (s === 'pass') return oxGo(); if (s === 'other' && r.pick) { r.all = [...r.all, r.pick].slice(-40); r.pick = ''; hush(); return gsGo(oxSay()); }
  if (s !== 'see' || !v.length) return; hush();
  if (oxMany() || v.length > 1) { if (r.pick) { r.all.push(r.pick); r.pick = ''; } r.st = 'see'; } else if (v[0][1] !== q.a && v[0][1] !== 'n' && !r.tries) oxRound(r); else r.st = 'show'; return gsGo(oxSay());
}

/* ---------- 수업 기록으로 ---------- */
// 질문마다 무엇을 골랐는지 남긴다. 다시 골랐으면 처음 고른 것도 함께 남긴다. 맞고 틀림은 적지 않는다
function oxOut(L) {
  const m = new Map(); let no = 0; const add = (k, t, a) => { if (!m.has(k)) m.set(k, new Map()); const l = m.get(k), x = l.get(t) || []; if (x.at(-1) !== a) x.push(a); l.set(t, x); };
  for (const g of [...(L?.oxs || []), L?.ox].filter(Boolean)) g.q.forEach((q, i) => { const r = g.r[i]; if (!r) return; const t = q.t ? `“${q.t}”` : `말로 물은 질문 ${++no}`; for (const x of [...r.old, { v: r.v, all: [...r.all, r.pick].filter(Boolean) }]) { for (const [k, v] of Object.entries(x.v)) if (box.students.has(k)) add(k, t, OXT[v]); if (x.all.length) add('all', t, x.all.length > 1 ? oxCount(x.all) : OXT[x.all[0]]); } });
  return [...m].map(([k, l]) => ({ k, g: 'ox', w: '○× 답하기', c: [...l].map(([t, a]) => `${t} ${a.slice(-3).join(', 다시 골라 ')}`).slice(0, 20) }));
}
// 메모에 들어갈 만큼만 적고 나머지는 몇 개인지 적는다
function oxMemo(x, room) { let t = '○× 답하기:', n = 0; for (const c of x.c) { if (t.length + c.length + 9 > room) break; t += `${n ? ',' : ''} ${c}`; n++; } return !n ? room > 24 ? `○× 답하기: 질문 ${x.c.length}개` : '' : n < x.c.length ? `${t}, 그 밖에 ${x.c.length - n}개` : t; }

/* ---------- 수업 화면에 넣기 ---------- */
const oxCard = c => { const l = oxSet(); return `<article class="card"><span class="tab">묻고 답하기</span><h3>○× 답하기</h3><div class="ths">${img(OXP.o)}${img(OXP.x)}</div><p class="sub">선생님이 적은 질문이 크게 나오고, 학생이 차례로 ○ ‘네’나 × ‘아니요’를 누릅니다. 질문을 적지 않으면 선생님이 말로 묻습니다. Claude 사용량을 쓰지 않습니다.</p>${l.length ? `<p class="small">질문 ${l.length}개: ${esc(l[0].t)}${l.length > 1 ? ' …' : ''}</p>` : ''}<div class="row"><button type="button" class="chip" data-ox aria-pressed="${c.ox}">${c.ox ? '오늘 수업에 넣음' : '오늘 수업에 넣기'}</button><button type="button" class="line" data-oxset>${l.length ? '질문 고치기' : '질문 적기'}</button></div></article>`; };
const oxPicks = () => [...new Map([...wordShots().slice(0, 12).map(([, x]) => x.w), '로봇', '컴퓨터', ...Object.keys(DR), ...PLANW, '바다', '숲', '우주', ...[...box.pics.values()].sort((a, b) => b.at - a.at).map(x => x.w)].filter(w => gsPic(w)).map(w => [symWord(w), w])).values()].slice(0, 48);

function oxDlg(kept) {
  if (!ready()) return; const d = kept || { q: oxSet().map(x => ({ ...x })), open: -1 }, was = JSON.stringify(oxSet()), moved = () => JSON.stringify(cleanOx(d.q)) !== was; if (!d.q.length) d.q.push({ t: '', a: '', w: '' });
  const f = openDlg(`<h2>○× 답하기 질문</h2><p class="sub">학생은 ○ ‘네’와 × ‘아니요’로 답합니다. 네, 아니요로 답할 수 있게 짧게 물어봐 주세요. 적은 순서대로 나옵니다.</p>
    <div class="stack" id="oxL" style="gap:10px"></div><div class="row" id="oxB"></div>
    <p class="small">정답을 정한 질문은 모두 답한 뒤에 몇 명이 골랐는지만 보이고, 누가 골랐는지는 화면에 나오지 않습니다. 정답 없는 질문은 누가 무엇을 골랐는지도 보여 주어 서로 이야기할 수 있습니다.</p>
    <div class="warn" id="oxR" role="alert" hidden></div><div class="row"><button class="main">저장</button><button type="button" class="line" data-x="try">저장하고 해 보기</button>${CLOSE}</div>`, 'wide');
  const show = () => {
    $('oxL').innerHTML = d.q.map((x, i) => { const n = `질문 ${i + 1}`, p = x.w && gsPic(x.w); return `<div class="oxr" role="group" aria-label="${n}"><b>${i + 1}</b><input data-t="${i}" maxlength="${OXLEN}" autocomplete="off" aria-label="${n}" value="${esc(x.t)}" placeholder="예: 오늘 이야기에 토끼가 나왔어요?"><select data-a="${i}" aria-label="${n}의 정답">${[['', '정답 없음, 생각 묻기'], ['o', '정답은 ○ 네'], ['x', '정답은 × 아니요']].map(([v, t]) => `<option value="${v}"${v === x.a ? ' selected' : ''}>${t}</option>`).join('')}</select>
      <div class="row">${p ? img(p, x.w) : ''}<button type="button" class="line" data-x="pic" data-i="${i}" aria-expanded="${d.open === i}" aria-label="${n} ${p ? '그림 바꾸기' : '그림 넣기'}">${p ? '그림 바꾸기' : '그림 넣기'}</button><button type="button" class="line" data-x="up" data-i="${i}" aria-label="${n} 위로"${i ? '' : ' disabled'}>위로</button><button type="button" class="line" data-x="down" data-i="${i}" aria-label="${n} 아래로"${i < d.q.length - 1 ? '' : ' disabled'}>아래로</button><button type="button" class="line" data-x="out" data-i="${i}" aria-label="${n} 빼기">빼기</button></div>
      ${d.open === i ? `<div class="ppick" role="group" aria-label="${n}의 그림"><button type="button" class="line" data-w="" aria-pressed="${!x.w}"><span>그림 없이</span></button>${oxPicks().map(w => `<button type="button" class="line" data-w="${esc(w)}" aria-pressed="${symWord(w) === symWord(x.w)}">${img(gsPic(w))}<span>${esc(w)}</span></button>`).join('')}</div>` : ''}</div>`; }).join('') || '<p class="sub">질문이 없습니다. 이대로 저장하면 선생님이 말로 묻는 화면이 나옵니다.</p>';
    const left = OXMAX - d.q.filter(x => x.t.trim()).length, ai = OXAI.filter(x => !d.q.some(y => norm(y.t) === norm(x.t))).slice(0, left);
    $('oxB').innerHTML = `<button type="button" class="line" data-x="add"${d.q.length >= OXMAX ? ' disabled' : ''}>질문 더하기</button>${ai.length ? `<button type="button" class="line" data-x="ai">‘첫 AI 수업’ 질문 ${ai.length}개 넣기</button>` : ''}<span class="small">${OXMAX}개까지 적을 수 있습니다.</span>`;
  }, at = (x, i) => (f.querySelector(`[data-x="${x}"][data-i="${i}"]:not(:disabled)`) || f.querySelector(`[data-t="${i}"]`) || f.querySelector('[data-x=add]'))?.focus();
  const save = after => { const l = cleanOx(d.q); guard($('oxR'), Object.fromEntries(l.map((x, i) => [i, x.t])), '이대로 저장', v => { const q = cleanOx(l.map((x, i) => ({ ...x, t: v[i] }))), { oxq: _, ...rest } = cls(); if (put('prefs', { ...rest, ...(q.length && { oxq: q }) }, 'class')) { closeDlg(); after(q); } }); };
  f.oninput = e => { const { t, a } = e.target.dataset; if (t) d.q[t].t = e.target.value; if (a) d.q[a].a = e.target.value; };
  f.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const { x, w } = b.dataset, i = +b.dataset.i, swap = j => { [d.q[i], d.q[j]] = [d.q[j], d.q[i]]; d.open = -1; show(); at(x, j); };
    if (w != null) { const n = d.open; d.q[n].w = w; d.open = -1; show(); return at('pic', n); } if (x === 'pic') { d.open = d.open === i ? -1 : i; show(); return at('pic', i); } if (x === 'up') return swap(i - 1); if (x === 'down') return swap(i + 1);
    if (x === 'out') { d.q.splice(i, 1); d.open = -1; show(); return at('out', Math.min(i, d.q.length - 1)); } if (x === 'add') { d.q.push({ t: '', a: '', w: '' }); d.open = -1; show(); return f.querySelector(`[data-t="${d.q.length - 1}"]`).focus(); }
    if (x === 'ai') { const l = d.q.filter(y => y.t.trim()), ai = OXAI.filter(y => !l.some(z => norm(z.t) === norm(y.t))); d.q = [...l, ...ai.map(y => ({ ...y }))].slice(0, OXMAX); d.open = -1; show(); return f.querySelector(`[data-t="${l.length}"]`)?.focus(); }
    if (x === 'try') save(() => openShow(['ox'], todays(), true));
  };
  f.onsubmit = e => { e.preventDefault(); save(q => toast(q.length ? `질문 ${q.length}개를 저장했습니다.` : '질문을 비웠습니다. 선생님이 말로 묻는 화면이 나옵니다.')); }; keepText(f, () => oxDlg(d), moved); show();
}
