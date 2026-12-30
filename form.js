// 학기말 평가의 서식. 교과마다 묶거나 목표마다 한 줄로 두고, 칸을 켜고 끄고 이름을 학교 서식에 맞춘다. 나이스에는 칸마다 복사해 옮긴다
// 교과는 학생 카드의 목표에 적는다: goals: [{ …, a: '국어' }]. 교과마다 쓰는 칸은 평가의 areas: [{ a: '국어', now, what, way, plan }]에 둔다
const TECELL = { now: '현재 수행 수준', what: '교육 내용', way: '교육 방법', plan: '평가 계획' }, TEFORM = { area: '교과마다 묶기', goal: '목표마다 한 줄' };
const TENAME = { title: '개별화교육 평가', area: '교과', ...TECELL, goal: '학기 목표', res: '결과', eval: '평가', all: '종합 의견', next: '다음 학기에 이어 갈 점' }, TEONS = [...Object.keys(TECELL), 'res', 'all', 'next', 'num'], TECAPS = [...Object.keys(TECELL), 'eval', 'all', 'next'];
const TEAREA = { 교과: ['국어', '수학', '사회', '과학', '실과', '영어', '체육', '음악', '미술', '바른 생활', '슬기로운 생활', '즐거운 생활', '창의적 체험활동'], 영역: ['의사소통', '사회성', '일상생활', '신체활동', '행동 지원'] }, TEAREAS = Object.values(TEAREA).flat();
const teName = (id, k) => teOpt(id).names[k] || TENAME[k], teCap = (id, k) => teOpt(id).caps[teKind(k)] || 0;
// 나이스처럼 한글은 3바이트, 영문과 숫자와 띄어쓰기는 1바이트로 센다. 줄바꿈은 1이나 2로 세는 곳이 달라 넉넉하게 2로 센다
const teBytes = s => [...s].reduce((n, c) => { const u = c.codePointAt(0); return n + (u === 10 ? 2 : u < 128 ? 1 : u < 2048 ? 2 : u < 65536 ? 3 : 4); }, 0);
function cleanTeOpt(o) {
  const s = (x, n) => typeof x === 'string' ? x.replace(/\s+/g, ' ').slice(0, n) : '', of = (keys, x, f) => Object.fromEntries(keys.map(k => [k, isObj(x) && Object.hasOwn(x, k) ? f(x[k], k) : 0]).filter(x => x[1])); if (!isObj(o)) o = {};
  return { ...TEOPT, ...(named(TETONE, o.tone) && { tone: o.tone }), ...(named(TEFORM, o.form) && { form: o.form }), ...Object.fromEntries(TEONS.filter(k => typeof o[k] === 'boolean').map(k => [k, o[k]])), by: s(o.by, 30),
    names: of(Object.keys(TENAME), o.names, (x, k) => (v => v !== TENAME[k] && v)(s(x, k === 'title' ? 40 : 20).trim())), caps: of(TECAPS, o.caps, x => Number.isInteger(x) && x >= 30 && x <= 20000 && x) };
}

/* ---------- 칸의 이름표 ---------- */
// 'now/국어'처럼 교과마다 쓰는 칸, 목표 id, 'all', 'next'
const teKind = k => k.includes('/') ? k.slice(0, k.indexOf('/')) : k === 'all' || k === 'next' ? k : 'eval', teArea = k => k.slice(k.indexOf('/') + 1), teIsCell = k => k.includes('/');
const teOrd = a => a ? (i => i < 0 ? 99 : i)(TEAREAS.indexOf(a)) : 100;
const teAreas = d => [...new Set([...d.goals.map(g => g.a || ''), ...d.areas.filter(x => Object.keys(TECELL).some(c => x[c])).map(x => x.a)])].sort((a, b) => teOrd(a) - teOrd(b)); // 교과를 고르지 않은 목표는 맨 뒤
const teSort = d => ({ ...d, goals: teAreas(d).flatMap(a => d.goals.filter(g => (g.a || '') === a)) });
// 저장한 뒤에 목표의 교과를 바꾸었으면 바뀐 교과로 보인다
const teView = (id, kid, r) => { const v = { ...r, areas: r.areas || [], goals: r.goals.map(g => { const l = goalsOf(kid).find(x => x.id === g.id); return { ...g, a: (l ? l.a : g.a) || '' }; }) }; return teOpt(id).form === 'area' ? teSort(v) : v; };
const teNoArea = (id, kid) => teOpt(id).form === 'area' ? teGoals(id, kid).filter(g => !g.a).length : 0;

/* ---------- 교과마다 쓰는 칸의 근거 ---------- */
const teSrc = (d, k, logs) => teIsCell(k) ? logs.filter(x => d.goals.some(g => g.a === teArea(k) && x.goal?.includes(g.id))) : teKind(k) === 'eval' ? teFor(logs, k) : logs;
const TEEARLY = 42; // 현재 수행 수준은 학기 첫날부터 여섯 주 안의 기록만 본다
const teEarly = (id, d, k, logs) => { const end = nwGo(teMs(teTerm(id).from), TEEARLY); return teSrc(d, k, logs).filter(x => x.at < end).slice(0, 5); };
function tePrev(id, kid, a) { const p = teGo(id, -1), r = teRow(p, kid); if (!r?.ok) return null; const v = teView(p, kid, r); return { eval: v.goals.filter(g => g.a === a && g.x), plan: v.areas.find(x => x.a === a)?.plan || '' }; }
const teHas = (id, kid, d, k, logs) => teKind(k) === 'now' ? teEarly(id, d, k, logs).length + (tePrev(id, kid, teArea(k))?.eval.length || 0) : teSrc(d, k, logs).length;
const TEWAY = { wait: '기다려 주기', sign: '그림이나 몸짓으로 알려 주기', word: '말로 알려 주기', model: '보여 주기', hand: '함께 하기' };
// 기준은 선생님만 안다. 지난 학기에 적은 계획이 없으면 이 앱에 기록한 방법만 적는다
function teCell(id, kid, d, k, logs) {
  const form = teOpt(id).tone === 'form', c = teKind(k), l = teSrc(d, k, logs);
  if (c === 'plan') return l.length ? tePrev(id, kid, teArea(k))?.plan || (form ? '수업에서 관찰하여 혼자 함, 도움을 받아 함, 어려워함으로 기록하고 학기 처음과 견주어 봄.' : '수업에서 관찰하여 혼자 했는지, 도움을 받았는지, 어려워했는지 기록하고 학기 처음과 견주어 봅니다.') : '';
  if (c === 'what') return nwActs(l).join(', ');
  if (c === 'way') { const w = teCount(l, x => x.help || []).map(([h]) => named(TEWAY, h)).filter(Boolean).slice(0, 4); return w.length ? `${w.join(', ')}${teEnd(w.at(-1), '을', '를')} 도움으로 ${form ? '씀.' : '썼습니다.'}` : ''; }
  const e = teMarks(teEarly(id, d, k, logs)), W = form ? { self: '혼자 함', help: '도움을 받아 함', hard: '어려워함' } : { self: '혼자 한 때가', help: '도움을 받아 한 때가', hard: '어려워한 때가' };
  return e.length ? `학기 처음 기록 ${e.length}개 가운데 ${Object.keys(W).map(h => [h, e.filter(x => x.how === h).length]).filter(x => x[1]).map(([h, n]) => `${W[h]} ${n}번`).join(', ')}${form ? '.' : '입니다.'}` : '';
}

/* ---------- 목표의 교과 고르기 ---------- */
function teAreaDlg(pairs, back) { // pairs: [[학생, 목표], …]
  const mine = [...new Set(rows('students').flatMap(s => goalsOf(s.id).map(g => g.a)).filter(a => a && !TEAREAS.includes(a)))], kids = [...new Set(pairs.map(p => p[0]))], opt = (a, now) => `<option${a === now ? ' selected' : ''}>${esc(a)}</option>`;
  const f = openDlg(`<h2>목표의 교과 고르기</h2><p class="sub">학기말 평가를 교과마다 묶을 때 씁니다. 학생 카드의 목표에 함께 저장합니다.</p>
    ${kids.map(k => `<section class="goal"><h3>${esc(kidName(k))}</h3>${pairs.map(([i, g], n) => i !== k ? '' : `<div class="tepick"><label for="ta${n}">${esc(g.t)}</label><select id="ta${n}" data-n="${n}"><option value="">고르지 않음</option>${Object.entries(TEAREA).map(([h, l]) => `<optgroup label="${h}">${l.map(a => opt(a, g.a)).join('')}</optgroup>`).join('')}${mine.length ? `<optgroup label="직접 쓴 것">${mine.map(a => opt(a, g.a)).join('')}</optgroup>` : ''}<option value="+">직접 쓰기</option></select><input data-w="${n}" maxlength="20" autocomplete="off" aria-label="${esc(g.t)}: 교과나 영역 이름" placeholder="예: 읽기" hidden></div>`).join('')}</section>`).join('')}
    <div class="row"><button class="main">저장</button><button type="button" class="line" data-a="back">돌아가기</button></div>`, 'wide');
  f.onchange = e => { const n = e.target.dataset.n; if (!n) return; const w = f.querySelector(`[data-w="${n}"]`); w.hidden = e.target.value !== '+'; if (!w.hidden) w.focus(); };
  f.onclick = e => { if (e.target.closest('[data-a=back]')) back(); };
  f.onsubmit = e => {
    e.preventDefault(); const to = pairs.map(([k, g], n) => { const v = $('ta' + n).value; return [k, g.id, g.a || '', veil((v === '+' ? f.querySelector(`[data-w="${n}"]`).value : v).trim().replace(/\s+/g, ' ')).slice(0, 20)]; }).filter(x => x[2] !== x[3]);
    const set = i => { for (const k of kids) { const m = new Map(to.filter(x => x[0] === k).map(x => [x[1], x[i]])); if (m.size && !setGoals(k, goalsOf(k).map(g => { if (!m.has(g.id)) return g; const { a: _, ...r } = g; return m.get(g.id) ? { ...r, a: m.get(g.id) } : r; }))) return false; } return true; };
    if (!set(3)) return; back(); if (to.length) toast(`목표 ${to.length}개의 교과를 저장했습니다.`);
  };
}

/* ---------- 서식 고치기 ---------- */
function teFormDlg(id, kept) {
  const o = kept || structuredClone(teOpt(id)); let dirty = !!kept;
  const row = (k, on, cap) => `<div class="tefr">${on ? `<button type="button" class="chip" data-c="${k}" aria-pressed="${o[k]}">${TENAME[k]}</button>` : `<span>${k === 'title' ? '제목' : TENAME[k]}</span>`}<input data-nm="${k}" maxlength="${k === 'title' ? 40 : 20}" autocomplete="off" aria-label="${k === 'title' ? '제목' : TENAME[k]}: 서식에 적힌 이름" value="${esc(o.names[k] || TENAME[k])}">${cap ? `<input data-cp="${k}" inputmode="numeric" maxlength="5" autocomplete="off" aria-label="${TENAME[k]}: 바이트 제한" placeholder="없음" value="${o.caps[k] || ''}">` : ''}</div>`;
  const chips = (at, m, v) => Object.entries(m).map(([x, w]) => `<button type="button" class="chip" data-${at}="${x}" aria-pressed="${v === x}">${w}</button>`).join('');
  const f = openDlg(`<h2>평가 서식 고치기</h2><p class="sub">학교 서식에 적힌 칸 이름으로 바꾸고, 쓰지 않는 칸은 눌러서 끕니다. 다음 학기에도 그대로 씁니다.</p>
    <div class="teset"><div class="stack" style="gap:6px"><b>짜임</b><div class="row" role="group" aria-label="짜임">${chips('f', TEFORM, o.form)}</div></div><div class="stack" style="gap:6px"><b>말투</b><div class="row" role="group" aria-label="말투">${chips('o', TETONE, o.tone)}</div></div></div>
    <div class="tefs"><div class="tefr tefh" aria-hidden="true"><b>칸</b><b>서식에 적힌 이름</b><b>바이트 제한</b></div>
      ${row('title')}<div data-only>${row('area')}${Object.keys(TECELL).map(k => row(k, true, true)).join('')}</div>${row('goal')}${row('res', true)}${row('eval', false, true)}${row('all', true, true)}${row('next', true, true)}</div>
    <p class="small">바이트 제한은 나이스 칸에 나온 수를 적습니다. 한글은 3, 영문과 숫자와 띄어쓰기는 1, 줄바꿈은 2로 세어 넘으면 알려 드립니다. 실제 제한은 나이스 화면이 기준입니다.</p>
    <div class="row"><button type="button" class="chip" data-c="num" aria-pressed="${o.num}">종이에 기록 횟수 넣기</button></div>
    <label class="f" for="teN">작성한 사람<input id="teN" maxlength="30" autocomplete="off" placeholder="예: 도움반 선생님" value="${esc(o.by)}"></label>
    <div class="row"><button class="main">저장</button><button type="button" class="line" data-a="back">돌아가기</button><button type="button" class="line" data-a="base">처음 서식으로</button></div>`, 'wide');
  const only = () => { f.querySelector('[data-only]').hidden = o.form !== 'area'; }, back = msg => teDlg(id, undefined, msg); only();
  f.oninput = e => { const { nm, cp } = e.target.dataset, v = e.target.value; dirty = true; if (nm) o.names[nm] = v; else if (cp) { const n = v.replace(/\D/g, ''); if (n !== v) e.target.value = n; o.caps[cp] = +n; } else o.by = v; };
  f.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const { c, f: form, o: tone, a } = b.dataset;
    if (c) { o[c] = !o[c]; dirty = true; b.setAttribute('aria-pressed', o[c]); } if (form || tone) { if (form) o.form = form; else o.tone = tone; dirty = true; for (const x of b.parentElement.children) x.setAttribute('aria-pressed', x === b); only(); }
    if (a === 'base') { const { by } = o; dirty = true; teFormDlg(id, { ...structuredClone(TEOPT), by }); toast('처음 서식으로 되돌려 두었습니다. 저장해야 바뀝니다.'); }
    if (a === 'back') { leaving(); const go = lost; lost = null; back(); if (go) toast('저장하지 않은 내용이 있습니다.', '이어서 쓰기', go); }
  };
  f.onsubmit = e => {
    e.preventDefault(); const low = Object.entries(o.caps).find(([, n]) => n && (n < 30 || n > 20000)); if (low) { toast('바이트 제한은 30에서 20000 사이로 적어 주세요.'); return f.querySelector(`[data-cp="${low[0]}"]`).focus(); }
    const was = teOpt(id), v = cleanTeOpt({ ...o, by: veil(o.by.trim()), names: Object.fromEntries(Object.entries(o.names).map(([k, x]) => [k, veil(x)])) }); if (!teSet(id, { opt: v })) return; dirty = false;
    back(`서식을 저장했습니다.${v.tone !== was.tone && Object.keys(teDoc(id).rows).length ? ' 말투는 새로 쓰는 글부터 바뀝니다.' : ''}`); const bad = risks([v.by, ...Object.values(v.names)].join('\n')); if (bad.length) toast(`${bad.join(', ')}(으)로 보이는 내용이 있습니다. 넣어도 되는지 살펴봐 주세요.`);
  };
  keepText(f, () => teFormDlg(id, o), () => dirty);
}

/* ---------- 나이스로 옮기기 ---------- */
const teNeat = s => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/…/g, '...').replace(/\u00a0/g, ' ').replace(/[ \t]+$/gm, '').trim(); // 키보드로 칠 수 있는 부호로 바꾼다
function teNeis(id, kid) {
  const r = teRow(id, kid); if (!r?.ok) return; const v = teView(id, kid, r), list = teParts(id, v).filter(k => teGet(v, k).trim()).map(k => { const g = v.goals.find(x => x.id === k), a = teIsCell(k) ? teArea(k) : g && teOpt(id).form === 'area' ? g.a : '', t = teNeat(nwShow(teGet(v, k), kid)); return { k, n: `${a ? a + ', ' : ''}${teName(id, teKind(k))}`, g: g?.t || '', t, b: teBytes(t), cap: teCap(id, k) }; });
  let at = 0, told = false; const did = new Set();
  const f = openDlg(`<h2>${esc(kidName(kid))} 나이스로 옮기기</h2><p class="sub">한 칸씩 복사해 나이스의 같은 칸에 붙여 넣습니다. 이 앱은 나이스에 연결하지 않습니다.${list.some(x => x.t.includes(reg[kid]?.c?.at(-1) || '\0')) ? ' 복사한 글에는 등록한 이름이 들어갑니다.' : ''}</p>
    <div class="tenow"><p id="teQ" role="status"></p><div class="row"><button type="button" class="main" id="teC"></button><button type="button" class="line" data-a="list">목록으로</button><button type="button" class="line" data-a="edit">글 고치기</button></div></div>
    <ol class="tens">${list.map((x, i) => `<li data-i="${i}"><div><b>${esc(x.n)}</b>${x.g ? `<br><span class="small">목표: ${esc(x.g)}</span>` : ''}<p>${esc(x.t)}</p><span class="small${x.cap && x.b > x.cap ? ' teover' : ''}">${x.t.length}자, ${x.b}바이트${x.cap ? (x.b > x.cap ? `. 제한 ${x.cap}바이트보다 ${x.b - x.cap}바이트 깁니다` : ` (제한 ${x.cap})`) : ''}</span></div><button type="button" class="line" data-c="${i}" aria-label="${esc(x.n)}${x.g ? ', ' + esc(x.g) : ''} 복사">복사</button></li>`).join('')}</ol>`, 'wide');
  const show = () => {
    const x = list[at]; $('teQ').innerHTML = x ? `${list.length}칸 가운데 ${did.size}칸을 복사했습니다. 다음은 <b>${esc(x.n)}</b>입니다.` : `${list.length}칸을 모두 복사했습니다.`; $('teC').textContent = x ? '다음 칸 복사' : '처음부터 다시';
    for (const li of f.querySelectorAll('.tens li')) { const i = +li.dataset.i; li.toggleAttribute('aria-current', i === at); const b = li.querySelector('button'); b.textContent = did.has(i) ? '✓ 복사함' : '복사'; }
  };
  const copy = async i => {
    try { await navigator.clipboard.writeText(list[i].t); } catch { return toast('복사하지 못했습니다. 글을 끌어서 선택해 주세요.'); }
    did.add(i); const rest = [...list.keys()].filter(n => !did.has(n)); at = rest.find(n => n > i) ?? rest[0] ?? list.length; if (!told) { told = true; teDone(id, [kid]); } if (!f.isConnected) return; show(); f.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' }); toast(`${list[i].n} 칸을 복사했습니다. 나이스에 붙여 넣어 주세요.`);
  };
  f.onsubmit = e => e.preventDefault();
  f.onclick = e => { const b = e.target.closest('button'); if (!b) return; const { a, c } = b.dataset; if (a === 'list') return teDlg(id); if (a === 'edit') return teEdit(id, kid); if (c) return copy(+c); if (b.id === 'teC') { if (at < list.length) return copy(at); did.clear(); at = 0; show(); } };
  show(); $('teC').focus();
}
