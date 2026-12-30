// 저장한 수업. 오늘 고른 활동과 그 활동의 설정에 이름을 붙여 두었다가 한 번에 다시 준비한다. Claude를 부르지 않는다
// 문서 하나가 수업 하나다: { name, at, up, c: { on: [켜 둔 활동], ids: [자료와 놀이], tt: [그 제목], ask, gset, pset, ckset, oxq, plan: 켜 둔 활동의 설정, who: [함께 쓰는 학생] } }
// 설정은 켜 둔 활동의 것만 넣는다. 그래서 불러와도 다른 활동의 설정과 목소리, 이름 보이기는 그대로다. who가 없으면 그날 고른 학생을 그대로 둔다
const LSMAX = 30, LSNAME = 30, LSON = ['day', 'first', 'stick', 'tale', 'pal', 'guess', 'check', 'ox', 'look'];
// 수업안에 나오는 준비를 한 번에 하는 단추. has: 단추 아래에 적는 말, pick: 학생을 골라 두면 좋은 수업인지, c: 저장할 내용
const LSPRE = {
  ai: { name: '첫 AI 수업', has: () => `AI 친구 만들기와 ○× 질문 ${OXAI.length}개`, c: () => ({ on: ['pal', 'ox'], oxq: OXAI.map(x => ({ ...x })), who: [] }) },
  ai2: { name: '두 번째 AI 수업', pick: true, has: () => `AI 말 확인하기 놀이와 ○× 질문 ${OXAI2.length}개`, c: () => ({ on: ['check', 'ox'], ckset: cleanCk({ how: 'app', n: 5, ask: ['name', 'look'] }), oxq: OXAI2.map(x => ({ ...x })) }) }
};
// 활동마다 함께 넣는 설정: [활동, 설정 이름, 모양 다듬기, 선생님이 적은 글이 있는지, 부르는 이름]
const LSKEY = [
  ['look', 'ask', x => Object.keys(LOOK).filter(q => Array.isArray(x) && x.includes(q))],
  ['guess', 'gset', x => isObj(x) ? cleanGs(x) : null, x => x.words.length, () => 'AI 맞히기 놀이에 더 넣은 낱말'],
  ['pal', 'pset', x => isObj(x) ? cleanPset(x) : null, x => x.names.length, () => 'AI 친구에 더 넣은 이름'],
  ['check', 'ckset', x => isObj(x) ? cleanCk(x) : null, x => x.own.length, x => `AI 말 확인하기에 직접 쓴 말 ${x.own.length}개`],
  ['ox', 'oxq', x => cleanOx(x), x => x.length, x => `○× 질문 ${x.length}개`],
  ['first', 'plan', x => (p => p.a && p.b ? p : null)(cleanPlan(isObj(x) && typeof x.a === 'string' && typeof x.b === 'string' ? x : null)), () => true, () => '반 전체의 먼저, 나중에 판'],
  ['stick', 'stk', x => cleanSk(x), x => skTyped(x), () => '반 전체의 스티커판']
];
const lsFull = x => Array.isArray(x) ? x.length > 0 : !!x, lsEq = (a, b) => canon(lsFull(a) ? a : null) === canon(lsFull(b) ? b : null);
const lsTidy = t => typeof t === 'string' ? t.replace(/\s+/g, ' ').trim().slice(0, LSNAME).trim() : '';
// ‘이름’ 뒤에 붙는 말. ㄹ 받침 뒤에는 '으로'가 아니라 '로'가 온다
const lsQ = (n, a, b) => `‘${n}’${josa(n, a, b).slice(n.length)}`, lsTo = n => lsQ(n, (n.charCodeAt(n.length - 1) - 0xAC00) % 28 === 8 ? '로' : '으로', '로');
const lsKeyOf = n => n.replace(/\s/g, '').toLowerCase(); // 띄어쓰기만 다른 이름은 같은 이름이다
function cleanSet(x) {
  if (!isObj(x)) return null; const l = (Array.isArray(x.ids) ? x.ids : []).map((i, n) => [i, x.tt?.[n]]).filter(([i], n, a) => typeof i === 'string' && goodId(gameIn(i)?.id || clipIn(i) || i) && a.findIndex(y => y[0] === i) === n).slice(0, 6);
  const o = { on: LSON.filter(k => Array.isArray(x.on) && x.on.includes(k)), ids: l.map(y => y[0]), tt: l.map(y => typeof y[1] === 'string' ? y[1].slice(0, 100) : '') };
  for (const [k, key, tidy] of LSKEY) { const v = o.on.includes(k) && key in x ? tidy(x[key]) : null; if (lsFull(v)) o[key] = v; }
  if (Array.isArray(x.who)) o.who = [...new Set(x.who.filter(i => typeof i === 'string' && goodId(i)))].slice(0, MAXWHO);
  return o.on.length || o.ids.length ? o : null;
}
// 지금 오늘 수업에 넣은 것
const lsNow = (c = cls()) => cleanSet({ ...c, on: LSON.filter(k => c[k] && (k !== 'day' || ttHas('all') || ttKids().length) && (k !== 'first' || c.plan || planKids())), ids: c.ids.filter(itemKind), tt: c.ids.filter(itemKind).map(itemTitle), who: undefined, ask: lookAsks(), gset: gsSet(), pset: plSet(), ckset: ckSet(), stk: skOf('all') });
const lsAll = () => [...box.sets].map(([id, d]) => ({ id, name: d.name, at: d.at || 0, c: cleanSet(d.c) })).filter(x => x.c).sort((a, b) => b.at - a.at);
// 불러온 수업. 활동을 넣거나 빼면 더는 그 수업이 아니다. 질문처럼 설정만 고친 것은 같은 수업이다
function lsCur() {
  const id = cls().set, d = id && box.sets.get(id), c = d && cleanSet(d.c), now = c && lsNow(), ids = c && c.ids.filter(itemKind); if (!now) return null;
  return { id, name: d.name, c, same: lsEq(c.on, now.on) && ids.length === now.ids.length && ids.every(i => now.ids.includes(i)), moved: LSKEY.some(([k, key]) => c.on.includes(k) && (key in c || k === 'ox') && !lsEq(c[key], now[key])) };
}
const lsTitle = () => (x => x?.same ? x.name : '')(lsCur());
const lsMore = (c, k) => k === 'ox' ? c.oxq ? `질문 ${c.oxq.length}개` : '말로 묻기' : k === 'look' && c.ask ? `물어볼 것 ${c.ask.length}개` : k === 'guess' && c.gset ? c.gset.how === 'mind' ? '마음속으로 정하기' : '그림에서 고르기' : k === 'check' && c.ckset ? c.ckset.how === 'ai' ? '진짜 AI가 짐작한 말' : '연습 로봇의 말' : k === 'pal' && c.pset ? `학생이 고를 것 ${c.pset.ask.length}가지` : k === 'first' && c.plan ? `먼저 ${c.plan.a}, 나중에 ${c.plan.b}` : k === 'stick' && c.stk ? `${c.stk.n}칸, ${c.stk.rule}` : k === 'day' ? '그날의 일과표가 나옵니다' : '';
const lsParts = c => { const f = k => c.on.includes(k) ? [[itemTitle(k), lsMore(c, k)]] : []; return [...f('day'), ...f('first'), ...f('stick'), ...c.ids.map((i, n) => [itemKind(i) ? itemTitle(i) : c.tt[n] || '이름 없는 자료', itemKind(i) ? '' : '지금은 쓸 수 없는 자료']), ...['tale', 'pal', 'guess', 'check', 'ox', 'look'].flatMap(f)]; };
const lsLine = c => lsParts(c).map(([t, m]) => t + (/^(질문|말로|지금은)/.test(m) ? ` (${m})` : '')).join(', ');

/* ---------- 수업 화면 위쪽 칸 ---------- */
const lsHas = (n, l = lsAll()) => l.some(x => lsKeyOf(x.name) === lsKeyOf(n)), lsPreB = (at, l) => Object.entries(LSPRE).filter(([, p]) => !lsHas(p.name, l)).map(([k, p]) => `<button type="button" class="line" data-${at}="${k}">‘${p.name}’ 준비하기</button>`);
function paintSets() {
  const el = $('clsSets'), l = lsAll(), cur = lsCur(), any = !!lsNow(), SHOW = 12, had = el.contains(document.activeElement) && JSON.stringify(document.activeElement.dataset); el.hidden = mode === 'load'; if (el.hidden) return;
  // 첫 AI 수업을 저장해 둔 반에는 다음 수업의 단추를 바로 보인다. 그 밖에는 ‘이름 바꾸기, 지우기’ 안에 있다
  const next = lsHas(LSPRE.ai.name, l) && !lsHas(LSPRE.ai2.name, l) ? lsPreB('ls', l).join('') : '', tip = cur?.same && lsKeyOf(cur.name) === lsKeyOf(LSPRE.ai2.name) && box.students.size > 0 && !todays().length;
  const save = `<button type="button" class="line" data-ls="save"${any ? '' : ' disabled'}>오늘 수업 저장하기</button>`;
  el.innerHTML = '<h3>저장한 수업</h3>' + (!l.length ? `<p class="sub">오늘 수업에 넣은 활동과 질문에 이름을 붙여 저장해 두면, 다음에는 한 번만 눌러 같은 수업을 준비할 수 있습니다.</p><div class="row">${save}${lsPreB('ls', l).join('')}</div><p class="small">${Object.values(LSPRE).map(p => `‘${p.name}’\u2060에는 ${p.has()}`).join('가, ')}가 들어 있습니다.</p>` :
    `<div class="row">${l.slice(0, SHOW).map(x => `<button type="button" class="chip long" data-set="${esc(x.id)}" aria-pressed="${!!cur?.same && cur.id === x.id}">${esc(x.name)}</button>`).join('')}</div><p class="sub">${cur?.same ? `${esc(lsTo(cur.name))} 준비되어 있습니다: ${esc(lsLine(lsNow()))}.${cur.moved ? ' 저장한 뒤에 바뀐 설정이 있습니다.' : ''}${tip ? ' 오늘 참여하는 학생을 ‘함께 쓰는 학생’에서 고르면 차례가 저절로 바뀌고 기록도 따로 남습니다.' : ''}` : '누르면 오늘 수업이 그 수업의 활동과 질문으로 바뀝니다.'}</p>
    <div class="row">${cur?.same && cur.moved ? '<button type="button" class="line" data-ls="again">바뀐 대로 저장하기</button>' : ''}${save}${next}<button type="button" class="line" data-ls="all">${l.length > SHOW ? `모두 보기 (${l.length}개)` : '이름 바꾸기, 지우기'}</button></div>`);
  if (had) ([...el.querySelectorAll('button:not(:disabled)')].find(b => JSON.stringify(b.dataset) === had) || el.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true });
}
$('clsSets').onclick = e => {
  const { set, ls } = e.target.closest('button')?.dataset || {}; if (!set && !ls || !ready()) return; if (set) return lsLoad(set);
  if (ls === 'save') lsDlg(); if (LSPRE[ls]) lsAi(ls); if (ls === 'all') lsAllDlg();
  if (ls === 'again') { const x = lsCur(), d = x && box.sets.get(x.id); if (x && put('sets', { ...d, up: Date.now(), c: { ...lsNow(), ...(x.c.who && { who: x.c.who }) } }, x.id)) toast(`바뀐 대로 저장했습니다: ‘${x.name}’`, '되돌리기', () => put('sets', d, x.id)); }
};

/* ---------- 불러오기 ---------- */
// 불러오면 사라질 글. 다른 저장한 수업에도 있으면 다시 쓸 수 있으므로 묻지 않는다
const lsLose = c => { const now = cls(), l = lsAll(); return LSKEY.filter(([k, key, , typed]) => typed && c.on.includes(k) && (key in c || k === 'ox')).map(([k, key, tidy, typed, name]) => [k, c[key], tidy(now[key]), typed, name]).filter(([, next, v, typed]) => lsFull(v) && typed(v) && !lsEq(v, next)).filter(([k, , v]) => { const key = LSKEY.find(x => x[0] === k)[1]; return !l.some(x => lsEq(x.c[key], v)); }).map(([k, , v, , name]) => [k, name(v)]); };
function lsLoad(id, sure) {
  const d = box.sets.get(id), c = d && cleanSet(d.c); if (!c || !ready()) return; const lost = sure ? [] : lsLose(c); if (lost.length) return lsAsk(id, d, lost);
  const was = box.prefs.get('class'), next = { ...cls(), set: id }, ids = c.ids.filter(itemKind), gone = c.tt.filter((_, n) => !itemKind(c.ids[n])), who = c.who?.filter(i => box.students.has(i));
  for (const k of LSON) next[k] = c.on.includes(k); next.ids = ids; for (const [k, key] of LSKEY) if (key in c) next[key] = c[key]; else if (k === 'ox' && c.on.includes(k)) delete next[key]; if (who) next.who = who;
  if (!put('prefs', next, 'class')) return; if (dlg.open) closeDlg();
  toast([clsIds().length ? `‘${d.name}’ 준비가 끝났습니다.` : `${lsQ(d.name, '을', '를')} 불러왔지만 오늘 보여 줄 활동이 없습니다.`, gone.length && `지금 쓸 수 없는 자료 ${gone.length}개는 뺐습니다${gone.some(Boolean) ? `: ${gone.filter(Boolean).map(t => `‘${t}’`).join(', ')}` : ''}.`, who && who.length < c.who.length && '카드를 지운 학생은 뺐습니다.'].filter(Boolean).join(' '), '되돌리기', () => put('prefs', was || {}, 'class'));
}
function lsAsk(id, d, lost) {
  const c = cls(), keep = lost.every(([k]) => c[k]), what = lost.map(x => x[1]).join(', '), f = openDlg(`<h2>적어 둔 것이 바뀝니다</h2><p>아직 저장하지 않은 <b>${esc(what)}</b>${josa(what, '이', '가').slice(what.length)} ‘${esc(d.name)}’의 것으로 바뀝니다.</p>${keep ? '<p class="sub">오늘 수업을 먼저 저장해 두면 나중에 다시 쓸 수 있습니다.</p>' : ''}<div class="row">${keep ? '<button type="button" class="main" data-x="save">오늘 수업 먼저 저장하기</button>' : ''}<button type="button" class="${keep ? 'line' : 'main'}" data-x="go">바꾸고 불러오기</button>${CLOSE}</div>`);
  f.onsubmit = e => e.preventDefault(); f.onclick = e => { const { x } = e.target.dataset; if (x === 'go') lsLoad(id, true); if (x === 'save') lsDlg(id); }; f.querySelector('button').focus();
}
function lsAi(k) {
  if (box.sets.size >= LSMAX) return toast(LSOVER); const p = LSPRE[k], id = put('sets', { name: p.name, at: Date.now(), up: Date.now(), c: { ids: [], tt: [], ...p.c() } }); if (id) lsLoad(id);
}
const LSOVER = `수업은 ${LSMAX}개까지 저장할 수 있습니다. 쓰지 않는 수업을 지워 주세요.`;

/* ---------- 저장하기 ---------- */
function lsDlg(then) { // then: 저장한 뒤에 이어서 불러올 수업
  if (!ready()) return; const now = lsNow(); if (!now) return toast('오늘 수업에 넣은 활동이 없습니다.'); const cur = lsCur(), kids = todays(), free = !box.students.size;
  const first = lsTidy(lsParts(now).map(x => x[0]).join(', ')), over0 = !!cur && !then && cur.same, d = { over: over0, who: !(over0 && !cur.c.who) };
  const f = openDlg(`<h2>오늘 수업 저장하기</h2>${cur ? `<div class="row" role="group" aria-label="저장하는 방법"><button type="button" class="chip" data-o="0">새 수업으로 저장</button><button type="button" class="chip long" data-o="1">‘${esc(cur.name)}’에 바꾸어 저장</button></div>` : ''}
    <label class="f" for="lsN">수업 이름<input id="lsN" maxlength="${LSNAME}" autocomplete="off" placeholder="예: 월요일 아침 모임"></label><p class="small">수업 뒤 기록에도 이 이름이 활동 이름으로 적혀, 같은 수업의 기록이 한데 모입니다.</p>
    <div class="stack" style="gap:6px"><b>함께 저장하는 것</b><ul class="lsl">${lsParts(now).map(([t, m]) => `<li>${esc(t)}${m ? ` <span class="small">${esc(m)}</span>` : ''}</li>`).join('')}</ul></div>
    ${free ? '' : `<div class="row"><button type="button" class="chip long" data-w aria-pressed="${d.who}">${kids.length ? `함께 쓰는 학생도 저장: ${esc(kids.map(i => box.students.get(i).alias).join(', '))}` : '학생을 고르지 않은 것도 저장'}</button></div><p class="small" id="lsW"></p>`}
    <p class="small">목소리, 이름 보이기, 쉬고 싶어요는 수업마다 저장하지 않습니다. 자료를 나중에 고치면 고친 내용으로 열립니다.</p>
    <div class="warn" id="lsR" role="alert" hidden></div><div class="row"><button class="main">저장</button>${CLOSE}</div>`);
  const show = () => { for (const b of f.querySelectorAll('[data-o]')) b.setAttribute('aria-pressed', (b.dataset.o === '1') === d.over); if (free) return; f.querySelector('[data-w]').setAttribute('aria-pressed', d.who); $('lsW').textContent = d.who ? (kids.length ? '불러오면 이 학생들이 함께 골라집니다.' : '불러오면 학생을 고르지 않고 반 전체로 엽니다.') : '불러올 때 그날 고른 학생을 그대로 둡니다.'; };
  const bad = t => { $('lsR').textContent = t; $('lsR').hidden = false; $('lsN').focus(); };
  f.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.o) { const was = d.over ? cur.name : first; d.over = b.dataset.o === '1'; if ([was, ''].includes($('lsN').value.trim())) $('lsN').value = d.over ? cur.name : first; $('lsR').hidden = true; show(); } if ('w' in b.dataset) { d.who = !d.who; show(); } };
  f.onsubmit = e => {
    e.preventDefault(); const name = lsTidy($('lsN').value), id = d.over ? cur.id : undefined; if (!name) return bad('수업 이름을 적어 주세요.');
    if (lsAll().some(x => x.id !== id && lsKeyOf(x.name) === lsKeyOf(name))) return bad('같은 이름의 수업이 있습니다. 다른 이름을 적어 주세요.'); if (!id && box.sets.size >= LSMAX) return bad(LSOVER);
    guard($('lsR'), name, '이대로 저장', v => {
      const c = { ...lsNow(), ...(!free && d.who && { who: kids }) }, me = put('sets', { name: lsTidy(v) || name, at: box.sets.get(id)?.at || Date.now(), up: Date.now(), c }, id); if (!me) return;
      setCls({ set: me }); closeDlg(); if (then) return lsLoad(then); toast(`저장했습니다: ‘${box.sets.get(me).name}’`);
    });
  };
  $('lsN').value = d.over ? cur.name : first; $('lsN').defaultValue = $('lsN').value; keepText(f, () => lsDlg(then)); show(); $('lsN').focus(); $('lsN').select();
}

/* ---------- 모두 보기 ---------- */
function lsAllDlg(edit) {
  const l = lsAll(), f = openDlg(`<h2>저장한 수업</h2><p class="sub">${l.length ? '불러오면 오늘 수업이 그 수업의 활동과 질문으로 바뀝니다. 지워도 자료와 수업 기록은 그대로 남습니다.' : '저장한 수업이 없습니다.'}</p><div class="stack" style="gap:0">${l.map(x => { const who = x.c.who?.filter(i => box.students.has(i)); return `<div class="item lsr" role="group" aria-label="${esc(x.name)}">${edit === x.id ? `<label class="f" for="lsE">수업 이름<input id="lsE" maxlength="${LSNAME}" autocomplete="off" value="${esc(x.name)}"></label><button class="main">저장</button><button type="button" class="line" data-x="stop" data-i="${esc(x.id)}">그만두기</button><div class="warn" id="lsR" role="alert" hidden></div>` :
    `<span><b>${esc(x.name)}</b><br><span class="small">${esc(lsLine(x.c))}${who ? `. ${who.length ? esc(who.map(i => box.students.get(i).alias).join(', ')) : '학생을 고르지 않음'}` : ''}</span></span><button type="button" class="main" data-x="load" data-i="${esc(x.id)}">불러오기</button><button type="button" class="line" data-x="name" data-i="${esc(x.id)}">이름 바꾸기</button><button type="button" class="line" data-x="out" data-i="${esc(x.id)}">지우기</button>`}</div>`; }).join('')}</div>
    <div class="row">${lsPreB('x', l).join('')}${CLOSE}</div>`, 'wide lsall');
  const at = (x, i) => (f.querySelector(`[data-x="${x}"][data-i="${CSS.escape(i || '')}"]`) || f.querySelector('button'))?.focus();
  f.onclick = e => {
    const { x, i } = e.target.closest('button')?.dataset || {}; if (!x) return; if (x === 'load') lsLoad(i); if (LSPRE[x]) lsAi(x); if (x === 'name') lsAllDlg(i); if (x === 'stop') lsAllDlg().at('name', i);
    if (x === 'out') { const n = l.findIndex(y => y.id === i), d = box.sets.get(i); if (!d) return; box.sets.delete(i); paint('sets'); flush('sets', i); lsAllDlg().at('out', (l[n + 1] || l[n - 1])?.id); toast(`지웠습니다: ‘${d.name}’`, '되돌리기', () => { put('sets', d, i); if (dlg.querySelector('form.lsall')) lsAllDlg().at('out', i); }); }
  };
  f.onsubmit = e => {
    e.preventDefault(); if (!edit || !$('lsE')) return; const name = lsTidy($('lsE').value), bad = t => { $('lsR').textContent = t; $('lsR').hidden = false; $('lsE').focus(); };
    if (!name) return bad('수업 이름을 적어 주세요.'); if (l.some(x => x.id !== edit && lsKeyOf(x.name) === lsKeyOf(name))) return bad('같은 이름의 수업이 있습니다. 다른 이름을 적어 주세요.');
    guard($('lsR'), name, '이대로 저장', v => { if (put('sets', { ...box.sets.get(edit), name: lsTidy(v) || name, up: Date.now() }, edit)) lsAllDlg().at('name', edit); });
  };
  if (edit) { keepText(f, () => lsAllDlg(edit)); $('lsE')?.focus(); $('lsE')?.select(); } return { at };
}
