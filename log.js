// 수업 뒤 한 줄 기록. 수업 하나가 문서 하나다: { at, topic, notes: [쓴 자료], rows: { 학생 카드 id 또는 'all': { how, help, memo, goal: [목표 id], own: 학생이 돌아보기에서 고른 답, rest: '쉬고 싶어요'를 누른 때, say: 의사소통판에서 누른 낱말 } }, up }
// 지식그물과 컴퓨터 폴더에는 넣지 않는다. 학생을 골라 부탁할 때만 그 학생의 기록이 직원에게 간다
const HOW = { self: '혼자 했어요', help: '도와주니 했어요', hard: '어려웠어요' };
const MEMO = 300; // 한 줄 메모의 길이
const HELP = { wait: '기다리기', sign: '그림이나 몸짓', word: '말', model: '보여 주기', hand: '함께 하기' };
const named = (o, k) => Object.hasOwn(o, k || '') ? o[k] : '';
const ymd = t => new Date(t).toLocaleDateString('sv-SE');
const mark = h => `<svg class="mk" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" stroke-width="2.5"/>${h === 'self' ? '<circle cx="10" cy="10" r="7.5" fill="currentColor"/>' : h === 'help' ? '<path d="M10 2.5a7.5 7.5 0 0 0 0 15z" fill="currentColor"/>' : ''}</svg>`;
const kidName = i => i === 'all' ? '반 전체' : box.students.get(i)?.alias || '';
const sharing = () => box.prefs.get('logs')?.share !== false;

const logsOf = kid => [...box.logs].filter(([, d]) => d.rows?.[kid]).map(([id, d]) => ({ id, at: d.at, up: d.up, topic: d.topic, ...d.rows[kid] })).sort((a, b) => b.at - a.at || b.up - a.up);
const helps = x => (x.help || []).map(h => named(HELP, h)).filter(Boolean).join(', ');
const howMany = (list, pic) => Object.entries(HOW).map(([h, n]) => [n, list.filter(r => r.how === h).length, h]).filter(x => x[1]).map(([n, c, h]) => `${pic ? mark(h) : ''}${n} ${c}번`).join(', ');
const trendOf = (list, n) => { const t = list.filter(x => named(HOW, x.how)).slice(0, n).reverse(); return t.length > 1 ? `<span class="trend" role="img" aria-label="${t.map(x => HOW[x.how]).join(', 그다음 ')}">${t.map(x => mark(x.how)).join('<i>→</i>')}</span>` : ''; };
const logLine = (x, kid) => `${ymd(x.at)}, ${x.topic}${goalTag(kid, x) && ' ' + goalTag(kid, x)}: ${[named(HOW, x.how) + (helps(x) ? ` (도움: ${helps(x)})` : ''), x.memo, ownSay(x.own) && `학생이 고른 답: ${ownSay(x.own)}`, restLine(x.rest), wdLine(x.say)].filter(Boolean).join('. ')}`;

/* ---------- 직원에게 보낼 글 ---------- */
function logBrief(kids) {
  if (!sharing()) return '';
  const part = [...kids.map(i => [i, Math.max(15, 60 / kids.length | 0)]), ['all', kids.length ? 5 : 20]].map(([i, max]) => {
    const l = logsOf(i); return l.length ? `- ${kidName(i)}${l.length > max ? ` (모두 ${l.length}개 가운데 최근 ${max}개)` : ''}\n` + l.slice(0, max).map(x => '  - ' + logLine(x, i)).join('\n') : '';
  }).filter(Boolean).join('\n');
  return part && `수업 기록 (교사가 수업 뒤에 적은 한 줄 기록, 최근 것부터)\n${part}\n기록을 쓰는 법
- 그날의 모습일 뿐이므로 학생의 능력으로 단정하지 않습니다. 기록에 없는 일은 지어내지 않고, 기록이 적으면 적다고 말합니다.
- 혼자 한 것은 살리고, 도와주니 한 것은 도움을 한 단계만 줄여 보고, 어려웠던 것은 과제의 크기나 도움 방법을 먼저 바꿉니다.
${part.includes('학생이 고른 답:') ? '- ‘학생이 고른 답’은 학생이 화면에서 직접 고른 것입니다. 교사가 본 모습과 다르면 어느 쪽이 맞다고 정하지 않고 둘 다 살핍니다. 싫었다고 한 활동은 방법이나 자료를 바꾸어 제안합니다.\n' : ''}${part.includes('쉬고 싶어요 ') ? '- ‘쉬고 싶어요’는 학생이 단추를 눌러 스스로 쉬자고 말한 것입니다. 문제 행동으로 보지 않고, 활동의 길이와 어려움, 쉬는 때를 살피는 실마리로만 씁니다.\n' : ''}${part.includes('의사소통판 낱말: ') ? '- ‘의사소통판 낱말’은 학생이 화면의 판에서 누른 횟수입니다. 눌러 보며 익힌 것도 섞여 있으므로 그 말을 하려 했다고 단정하지 않습니다. 말소리나 몸짓으로 한 말은 들어 있지 않습니다. 이미 쓰는 낱말은 지키고 새 낱말은 조금씩만 더합니다.\n' : ''}- 어떤 기록을 보고 그렇게 정했는지 채팅 말에서 날짜와 함께 한 문장으로 알립니다.
- 교사가 부탁하지 않으면 기록의 내용을 학생용 자료, 가정 안내, 기억 노트, 수첩에 옮기지 않습니다.`;
}
const usesOf = id => [...box.logs].filter(([, d]) => d.notes?.includes(id)).map(([i, d]) => ({ id: i, ...d })).sort((a, b) => b.at - a.at);
// 붙인 노트에는 누구의 기록인지 빼고 수만 알린다
function useBrief(id) {
  if (!sharing()) return ''; const all = usesOf(id).flatMap(d => Object.values(d.rows)), t = howMany(all);
  return t && `\n(이 자료를 쓴 수업 기록: ${t})`;
}

/* ---------- 기록하지 않은 수업 ---------- */
const todos = () => (box.prefs.get('todo')?.list || []).filter(x => Date.now() - x.at < 7 * 864e5);
const itemKey = x => x.items.map(i => `${i.id} ${i.title}`).sort().join();
function addTodo(items, res = [], looks = [], at = Date.now(), rests = [], says = [], quiz = [], name = '') { // name: 저장한 수업의 이름, res: 놀이에서 혼자 고른 수, looks: 돌아보기에서 고른 답, rests: 쉬고 싶어요를 누른 때, says: 의사소통판에서 누른 낱말, quiz: AI 맞히기 놀이에서 고른 힌트
  if (!items.length || mode === 'load') return; const x = { at, items, ...(name && typeof name === 'string' && { name }) }, same = y => ymd(y.at) === ymd(x.at) && itemKey(y) === itemKey(x) && (y.name || '') === (x.name || ''), sum = sumRes([...res, ...todos().filter(same).flatMap(y => y.res || [])]); if (sum.length) x.res = sum;
  const look = [...todos().filter(same).flatMap(y => y.look || []).filter(a => a.k === 'all' || !looks.some(b => b.k === a.k)), ...looks].slice(-60); if (look.length) x.look = look; const rest = [...todos().filter(same).flatMap(y => y.rest || []), ...(Array.isArray(rests) ? rests : [])].slice(-40); if (rest.length) x.rest = rest;
  const say = wdMerge([...(Array.isArray(says) ? says : []), ...todos().filter(same).flatMap(y => y.say || [])]); if (say.length) x.say = say; const quiz1 = cleanQuiz([...todos().filter(same).flatMap(y => y.quiz || []), ...(Array.isArray(quiz) ? quiz : [])]); if (quiz1.length) x.quiz = quiz1;
  const list = [x, ...todos().filter(y => !same(y)).map(y => ({ ...y }))].slice(0, 8); for (let i = list.length - 1; i > 0 && bytes(JSON.stringify(list)) > 200000; i--) delete list[i].say; // 문서 하나에 넣을 수 있는 크기를 넘지 않게 오래된 낱말부터 뺀다
  put('prefs', { list }, 'todo');
}
const dropTodo = at => put('prefs', { list: todos().filter(x => x.at !== at) }, 'todo');
function paintTodo() {
  const list = mode === 'load' ? [] : todos(), el = $('clsTodo'); el.hidden = !list.length; if (!list.length) return;
  el.innerHTML = `<h3>기록할 수업</h3>` + list.map(x => `<div class="todo"><span><b>${esc(x.name || x.items.map(i => i.title).join(', '))}</b><br><span class="small">${x.name ? esc(x.items.map(i => i.title).join(', ')) + '. ' : ''}${new Date(x.at).toLocaleString('ko-KR', { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}${[x.look?.length && '돌아보기 답이 있습니다.', x.rest?.length && `‘쉬고 싶어요’가 ${x.rest.length}번 있습니다.`, x.say?.length && '의사소통판에서 누른 낱말이 있습니다.', x.quiz?.some(q => !q.g) && 'AI 맞히기 놀이에서 고른 힌트가 있습니다.', x.quiz?.some(q => q.g === 'pal') && 'AI 친구를 만들며 고른 것이 있습니다.', x.quiz?.some(q => q.g === 'ck') && 'AI 말 확인하기에서 확인한 수가 있습니다.', x.quiz?.some(q => q.g === 'ox') && '○× 답하기에서 고른 답이 있습니다.', x.quiz?.some(q => q.g === 'act') && '상황 연습하기에서 고른 방법이 있습니다.', x.quiz?.some(q => q.g === 'stk') && '스티커판에서 모은 스티커가 있습니다.'].filter(Boolean).map((t, i) => `${i ? '' : '.'} ${t}`).join('')}</span></span><button type="button" class="main" data-do="${x.at}">기록하기</button><button type="button" class="line" data-skip="${x.at}">기록 안 함</button></div>`).join('');
}
$('clsTodo').onclick = e => {
  const { do: d, skip } = e.target.dataset, x = todos().find(y => y.at === +(d || skip)); if (!x || !ready()) return;
  if (d) return logDlg({ at: x.at, ...(x.name && { topic: x.name, own: true }), items: x.items, pick: x.items.map((_, i) => i), todo: x.at, rows: gsRows(x.quiz, wdRows(x.say, restRows(x.rest, lookRows(x.look, resRows(x.res))))), auto: !!x.res?.length, quiz: cleanQuiz(x.quiz).some(q => !q.g), pal: cleanQuiz(x.quiz).some(q => q.g === 'pal'), ck: cleanQuiz(x.quiz).some(q => q.g === 'ck'), ox: cleanQuiz(x.quiz).some(q => q.g === 'ox'), act: cleanQuiz(x.quiz).some(q => q.g === 'act'), stk: cleanQuiz(x.quiz).some(q => q.g === 'stk') });
  dropTodo(x.at); toast('기록할 수업에서 뺐습니다.', '되돌리기', () => put('prefs', { list: [...todos(), x].sort((a, b) => b.at - a.at) }, 'todo'));
};

/* ---------- 기록 쓰기 ---------- */
let logBack = null; // 쓰던 가운데 앱이 새 판으로 바뀌면 자료를 불러온 뒤 다시 연다
function logDlg(d) {
  if (!ready()) return;
  d = S.log = { at: Date.now(), topic: '', items: [], pick: [], rows: {}, dirty: false, ...d };
  const noteIds = () => d.items.length ? [...new Set(d.pick.map(i => d.items[i].id).filter(Boolean))] : d.notes || [];
  const guess = (i, r) => { if (d.id || r.goal || i === 'all') return; r.goal = guessGoal(i, d.topic, noteIds()); r.same = !!r.goal.length; };
  const kids = rows('students').reverse(), who = [...kids.map(c => [c.id, c.alias]), ['all', '반 전체']].sort((a, b) => (b[0] === d.back) - (a[0] === d.back)), titles = () => d.pick.map(i => d.items[i].title).join(', ');
  if (!d.topic) d.topic = titles();
  for (const [i, r] of Object.entries(d.rows)) if (r.how || r.memo) guess(i, r);
  const old = [...new Set([...box.logs.values()].sort((a, b) => b.at - a.at).map(x => x.topic))].slice(0, 20);
  const f = openDlg(`<h2>수업 기록</h2><p class="sub">표시하거나 메모한 학생만 저장합니다. ${Object.values(d.rows).some(r => r.own) ? '돌아보기에서 고른 답도 함께 저장합니다. 학생의 답과 선생님이 본 모습은 달라도 괜찮습니다. ' : ''}${Object.values(d.rows).some(r => r.rest?.length) ? '‘쉬고 싶어요’를 누른 것도 함께 저장합니다. ' : ''}${Object.values(d.rows).some(r => wdLine(r.say)) ? '의사소통판에서 누른 낱말도 함께 저장합니다. ' : ''}${d.quiz ? 'AI 맞히기 놀이에서 고른 힌트를 메모에 미리 적어 두었습니다. ' : ''}${d.pal ? 'AI 친구를 만들며 고른 것을 메모에 미리 적어 두었습니다. ' : ''}${d.ck ? 'AI 말 확인하기에서 혼자 확인한 수를 메모에 미리 적어 두었습니다. ' : ''}${d.ox ? '○× 답하기에서 고른 답을 메모에 미리 적어 두었습니다. ' : ''}${d.act ? '상황 연습하기에서 고른 방법을 메모에 미리 적어 두었습니다. ' : ''}${d.stk ? '이번에 모은 스티커 수를 메모에 미리 적어 두었습니다. ' : ''}${hasNames() ? '메모에 적은 학생 이름은 별칭으로 바꾸어 저장합니다.' : '메모에도 이름 대신 별칭을 써 주세요.'}</p>${d.auto ? '<p class="box"><span><b>놀이 결과를 미리 적어 두었습니다.</b> 열 개 가운데 여덟 개 이상을 혼자 골랐으면 ‘혼자 했어요’로 표시했습니다. 살펴보고 고친 뒤 저장해 주세요.</span></p>' : ''}
    <div class="ltop"><label class="f" for="lT">활동<input id="lT" maxlength="80" list="lTs" value="${esc(d.topic)}" placeholder="예: 물의 순환 실험"></label><label class="f" for="lD">날짜<input id="lD" type="date" max="${ymd(Date.now())}" value="${esc(d.date || ymd(d.at))}"></label></div><datalist id="lTs">${old.map(t => `<option value="${esc(t)}">`).join('')}</datalist>
    ${d.items.length > 1 ? `<div class="row"><span class="small">이 기록에 넣을 활동</span>${d.items.map((x, i) => `<button type="button" class="chip" data-it="${i}" aria-pressed="${d.pick.includes(i)}">${esc(x.title)}</button>`).join('')}</div>` : ''}
    <div class="lrows">${who.map(([i, name]) => { const r = d.rows[i] || {}; return `<div class="lrow" role="group" aria-label="${esc(name)}" data-r="${esc(i)}"><b>${esc(name)}</b><div class="row">${Object.entries(HOW).map(([h, t]) => `<button type="button" class="chip" data-h="${h}" aria-pressed="${r.how === h}">${mark(h)}${t}</button>`).join('')}</div>
      <div class="row lhelp"${r.how === 'help' || r.how === 'hard' ? '' : ' hidden'}><span class="small">어떤 도움</span>${Object.entries(HELP).map(([h, t]) => `<button type="button" class="chip" data-p="${h}" aria-pressed="${!!r.help?.includes(h)}">${t}</button>`).join('')}</div>
      ${ownSay(r.own) ? `<div class="row own">${ownPics(r.own)}<span>학생이 고른 답: ${esc(ownSay(r.own))}</span><button type="button" class="line" data-own>빼기</button></div>` : ''}${restLine(r.rest) ? `<div class="row own calmr1">${img(calmPic())}<span>${esc(restLine(r.rest))}</span><button type="button" class="line" data-norest aria-label="${esc(name)}, 쉬고 싶어요 빼기">빼기</button></div>` : ''}${wdLine(r.say) ? `<div class="row own calmr1">${pic('bubble')}<span>${esc(wdLine(r.say))}</span><button type="button" class="line" data-nosay aria-label="${esc(name)}, 의사소통판 낱말 빼기">빼기</button></div>` : ''}<div class="row lgoal">${i === 'all' ? '' : goalPick(i, r)}</div>
      ${(r.memo || '').length > 60 ? '<textarea rows="3"' : '<input'} data-m maxlength="${MEMO}" aria-label="${esc(name)} 한 줄 메모" placeholder="한 줄 메모${i === 'all' ? ' (예: 시간이 5분 모자랐음)' : ' (예: 얼음 그림을 먼저 짚음)'}"${(r.memo || '').length > 60 ? `>${esc(r.memo)}</textarea>` : ` value="${esc(r.memo)}">`}</div>`; }).join('')}</div>
    ${kids.length ? '' : '<div class="row"><span class="sub">학생 카드를 만들면 학생마다 기록할 수 있습니다.</span><button type="button" class="line" data-card>학생 카드 만들기</button></div>'}
    <div class="warn" id="lR" role="alert" hidden></div><p class="warn" id="lE" role="alert" hidden></p>
    <div class="row"><button class="main">저장</button>${d.id ? '<button type="button" class="line" data-del>이 수업 기록 지우기</button>' : ''}${CLOSE}</div>`, 'wide');
  const rowOf = e => { const i = e.target.closest('[data-r]').dataset.r; return d.rows[i] ||= {}; }, touch = () => { d.dirty = true; $('lE').hidden = true; };
  const drawGoal = e => { const el = e.target.closest('[data-r]'), i = el.dataset.r, r = rowOf(e); if (i === 'all') return; if (r.how || r.memo?.trim()) guess(i, r); const h = goalPick(i, r), g = el.querySelector('.lgoal'); if (!!h !== !!g.innerHTML) g.innerHTML = h; };
  f.oninput = e => { touch(); if (e.target.id === 'lT') { d.topic = e.target.value; d.own = true; } else if (e.target.id === 'lD') d.date = e.target.value; else if ('m' in e.target.dataset) { rowOf(e).memo = e.target.value; drawGoal(e); } };
  f.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const { h, p, it, gl } = b.dataset;
    if (gl) { const r = rowOf(e); touch(); r.goal = r.goal?.includes(gl) ? r.goal.filter(x => x !== gl) : [...(r.goal || []), gl]; b.setAttribute('aria-pressed', r.goal.includes(gl)); }
    if (h) { const r = rowOf(e), box1 = b.closest('.lrow'); touch(); r.how = r.how === h ? '' : h; if (r.how !== 'help' && r.how !== 'hard') r.help = []; for (const x of box1.querySelectorAll('[data-h]')) x.setAttribute('aria-pressed', x.dataset.h === r.how); box1.querySelector('.lhelp').hidden = r.how !== 'help' && r.how !== 'hard'; for (const x of box1.querySelectorAll('[data-p]')) x.setAttribute('aria-pressed', !!r.help?.includes(x.dataset.p)); drawGoal(e); }
    if (p) { const r = rowOf(e); touch(); r.help = r.help?.includes(p) ? r.help.filter(x => x !== p) : [...(r.help || []), p]; b.setAttribute('aria-pressed', r.help.includes(p)); }
    if (it) { touch(); d.pick = d.pick.includes(+it) ? d.pick.filter(x => x !== +it) : [...d.pick, +it].sort(); b.setAttribute('aria-pressed', d.pick.includes(+it)); if (!d.own) $('lT').value = d.topic = titles(); }
    if ('own' in b.dataset) { const r = rowOf(e), at = b.closest('.lrow'); touch(); delete r.own; b.closest('.own').remove(); at.querySelector('[data-m]').focus(); }
    for (const [x, f1] of [['norest', 'rest'], ['nosay', 'say']]) if (x in b.dataset) { const r = rowOf(e), at = b.closest('.lrow'); touch(); delete r[f1]; b.closest('.own').remove(); at.querySelector('[data-m]').focus(); }
    if ('card' in b.dataset) { S.log = null; closeDlg(); go('students'); cardDlg(); }
    if ('del' in b.dataset) { S.log = null; closeDlg(); drop('logs', d.id, '수업 기록을 지웠습니다.'); }
  };
  // 메모 칸에서 Enter를 누르면 저장하지 않고 다음 학생으로 간다
  f.onkeydown = e => { if (e.key !== 'Enter' || e.isComposing || e.target.tagName !== 'INPUT' && !('m' in e.target.dataset)) return; e.preventDefault(); const all = [...f.querySelectorAll('[data-m]')]; (all[all.indexOf(e.target) + 1] || f.querySelector('button.main')).focus(); };
  f.onsubmit = e => {
    e.preventDefault(); const list = Object.entries(d.rows).map(([i, r]) => [i, { how: named(HOW, r.how) ? r.how : '', help: r.help || [], memo: (r.memo || '').trim().replace(/\s+/g, ' '), ...(goalNames(i, r).length && { goal: goalsOf(i).map(g => g.id).filter(x => r.goal.includes(x)) }), ...(cleanOwn(r.own) && { own: cleanOwn(r.own) }), ...(cleanRests(r.rest).length && { rest: cleanRests(r.rest).map(x => ({ ...x, t: veil(x.t) })) }), ...(wdClean(r.say) && { say: wdVeil(wdClean(r.say)) }) }]).filter(([, r]) => r.how || r.memo || r.own || r.rest || r.say);
    if (!list.length) { $('lE').textContent = '한 명이라도 표시하거나 메모를 적어 주세요.'; $('lE').hidden = false; return; }
    const topic = d.topic.trim() || '수업', day0 = /^\d{4}-\d\d-\d\d$/.test(d.date || '') && d.date !== ymd(d.at) ? new Date(d.date + 'T12:00').getTime() : d.at;
    guard($('lR'), { topic, ...Object.fromEntries(list.map(([i, r]) => ['m/' + i, r.memo])) }, '이대로 저장', v => {
      const topic = v.topic; for (const [i, r] of list) r.memo = v['m/' + i];
      const notes = d.items.length ? noteIds() : d.notes?.length ? d.notes : [byTitle(topic)?.id].filter(Boolean);
      S.log = null; if (!put('logs', { at: day0, topic, notes, rows: Object.fromEntries(list), up: Date.now() }, d.id)) { S.log = d; return; }
      if (d.todo) dropTodo(d.todo); closeDlg(); if (d.back) kidDlg(d.back); toast('수업 기록을 저장했습니다.');
    });
  };
  (d.topic ? f.querySelector('[data-h]') : $('lT')).focus();
}
$('dlg').addEventListener('close', () => { if ($('dlg').open) return; const d = S.log; S.log = null; if (d?.dirty) toast('저장하지 않은 수업 기록이 있습니다.', '이어서 쓰기', () => logDlg(d)); });
const editLog = (id, back) => { const { up, ...d } = box.logs.get(id); logDlg({ ...JSON.parse(JSON.stringify(d)), id, back }); };

/* ---------- 학생별로 보기 ---------- */
const logRows = (list, kid) => { // 학생이 고른 답이 하나도 없으면 그 칸을 두지 않는다
  const own = list.some(x => ownSay(x.own)), calm = list.some(x => restLine(x.rest)), says = list.some(x => wdLine(x.say)), head = ['날짜', '활동', '모습', '도움', '메모', ...(own ? ['학생이 고른 답'] : []), ...(calm ? ['쉬고 싶어요'] : []), ...(says ? ['의사소통판 낱말'] : []), ...(kid ? ['목표'] : [])];
  return `| ${head.join(' | ')} |\n|${head.map(() => '---|').join('')}\n` + [...list].reverse().map(x => '| ' + [ymd(x.at), x.topic, named(HOW, x.how), helps(x), x.memo, ...(own ? [ownSay(x.own)] : []), ...(calm ? [restLine(x.rest).replace(/^쉬고 싶어요 /, '')] : []), ...(says ? [wdLine(x.say).replace(/^의사소통판 낱말: /, '')] : []), ...(kid ? [goalNames(kid, x).join(', ')] : [])].map(c => String(c || ' ').replace(/[|\n]/g, '/')).join(' | ') + ' |').join('\n');
};
const logTable = kid => { const l = logsOf(kid); return logRows(l, l.some(x => goalNames(kid, x).length) ? kid : ''); };
let kidTab = ''; // '' 활동별, '1' 목표별, 'own' 돌아보기 답, 'rest' 쉬고 싶어요, 'say' 의사소통판 낱말
function kidDlg(kid) {
  const all = logsOf(kid), name = kidName(kid), top = all.slice(0, 150), goals = goalsOf(kid), owns = ownsOf(kid).length, tabs = [['', '활동별로 보기'], goals.length && ['1', '목표별로 보기'], owns && ['own', '돌아보기 답'], restsOf(kid).length && ['rest', '쉬고 싶어요'], wdOf(kid).length && ['say', '의사소통판 낱말']].filter(Boolean), tab = tabs.some(([v]) => v === kidTab) ? kidTab : '', by = tab === '1', mine = tab === 'own', calm = tab === 'rest', words = tab === 'say';
  const groups = by ? [...goals.filter(g => !g.done), ...goals.filter(g => g.done)].map(g => [(g.done ? '이룬 목표: ' : '') + g.t, top.filter(x => x.goal?.includes(g.id))]).concat([['목표와 잇지 않은 기록', top.filter(x => !goalNames(kid, x).length)]]).filter(x => x[1].length) : byTopic(top).map(l => [l[0].topic, l]);
  const f = openDlg(`<h2>${esc(name)} 수업 기록</h2><p class="sub">${words ? '학생이 의사소통판에서 누른 낱말을 모았습니다.' : calm ? '학생이 ‘쉬고 싶어요’를 누른 때를 모았습니다.' : mine ? `학생이 돌아보기에서 고른 답이 있는 기록 ${owns}개를 모았습니다.` : all.length ? `기록 ${all.length}개를 ${by ? '목표' : '활동'}별로 모았습니다.${all.length > 150 ? ' 여기에는 최근 150개만 보이고, 인쇄와 복사에는 모두 들어갑니다.' : ''}` : '아직 기록이 없습니다.'}</p>
    ${all.length && tabs.length > 1 ? `<div class="row" role="group" aria-label="모아 보기">${tabs.map(([v, t]) => `<button type="button" class="chip" data-by="${v}" aria-pressed="${v === tab}">${t}</button>`).join('')}</div>` : ''}<div class="row">${all.length && sharing() ? '<button type="button" class="main" data-k="next">' + (words ? '다음 판 부탁하기' : '다음에 해 볼 것 추천받기') + '</button><button type="button" class="line" data-k="sum">' + (words ? '낱말 정리 부탁하기' : '변화 정리 부탁하기') + '</button>' : ''}<button type="button" class="line" data-k="add">기록하기</button>${kid === 'all' ? '' : '<button type="button" class="line" data-k="goal">목표</button>'}${all.length ? '<button type="button" class="line" data-k="news">한 주 소식</button>' + (kid === 'all' ? '' : '<button type="button" class="line" data-k="term">학기말 평가</button>') + '<button type="button" class="line" data-k="print">인쇄</button><button type="button" class="line" data-k="copy">표로 복사</button>' : ''}${CLOSE}</div>${all.length && !sharing() ? '<p class="sub">직원에게 기록 보여 주기가 꺼져 있습니다. 켜면 이 기록을 보고 다음 활동을 추천받을 수 있습니다.</p>' : ''}
    ${words ? wdView(kid) : calm ? restView(kid) : mine ? ownView(kid) : groups.map(([t, g]) => `<section class="lgroup"><div class="row"><h3>${esc(t)}</h3>${trendOf(g, 8)}</div>${g.map(x => `<div class="lent"><span class="small">${day(x.at)}</span><div>${by ? `${esc(x.topic)}${named(HOW, x.how) ? ', ' : ''}` : ''}${named(HOW, x.how) ? `<b>${mark(x.how)}${HOW[x.how]}</b> ` : ''}${helps(x) ? `<span class="small">도움: ${esc(helps(x))}</span>` : ''}${x.memo ? `<p>${esc(x.memo)}</p>` : ''}${ownSay(x.own) ? `<p class="small own">${ownPics(x.own)}<span>학생이 고른 답: ${esc(ownSay(x.own))}</span></p>` : ''}${restLine(x.rest) ? `<p class="small own">${img(calmPic())}<span>${esc(restLine(x.rest))}</span></p>` : ''}${wdLine(x.say) ? `<p class="small">${esc(wdLine(x.say))}</p>` : ''}${!by && goalNames(kid, x).length ? `<p class="small">목표: ${esc(goalNames(kid, x).join(', '))}</p>` : ''}</div><button type="button" class="line" data-e="${esc(x.id)}">고치기</button></div>`).join('')}</section>`).join('')}`, 'wide');
  f.dataset.kid = kid; if (mine) $('ownS').scrollLeft = 1e6; // 최근 것부터 보이게
  f.onsubmit = e => e.preventDefault();
  f.onclick = e => {
    const { k, e: id, by: v, like, bd } = e.target.closest('button')?.dataset || {}; if (bd) return boardDlg(bd); if (like) return addLike(kid, like); if (v != null) { kidTab = v; kidDlg(kid); return $('dlg').querySelector(`[data-by="${v}"]`).focus(); } if (id) return editLog(id, kid); if (!k) return; if (k === 'goal') return goalDlg(kid); if (k === 'news') return nwEdit(nwFirst(), kid); if (k === 'term') return teEdit(teFirst(), kid);
    const table = words ? wdTable(kid) : calm ? restTable(kid) : mine ? ownTable(kid) : by ? goalTable(kid) : logTable(kid);
    if (k === 'add') return logDlg({ back: kid }); if (k === 'print') return void printOut(`${name} ${words ? '의사소통판 낱말 기록' : calm ? '쉬고 싶어요 기록' : mine ? '돌아보기 답' : `${by ? '목표와 ' : ''}수업 기록`}`, table); if (k === 'copy') return void copyDoc(table);
    if (words) return askFor('aac', kid, wdAsk(kid, k)); askFor('support', kid, k === 'next' ? '수업 기록을 보고, 잘된 점을 살려 다음 수업에서 해 볼 한 가지를 추천해 주세요.' : calm ? '이 학생이 ‘쉬고 싶어요’를 누른 때를 정리해 주세요. 어느 활동에서, 시작하고 얼마 뒤에 쉬었는지 보고, 활동의 길이나 쉬는 때를 어떻게 바꾸어 볼지 날짜와 함께 제안해 주세요.' : mine ? '이 학생이 돌아보기에서 고른 답을 활동별로 정리해 주세요. 좋았다고 한 활동과 싫었다고 한 활동, 교사 표시와 달랐던 날, 더 확인해 볼 점을 날짜와 함께 적어 주세요.' : `지금까지의 수업 기록을 ${by ? '목표' : '활동'}별로 정리해 주세요. 처음과 지금 달라진 점, 도움이 된 방법, 더 지켜볼 점을 날짜와 함께 적어 주세요.`);
  };
}
const kidLogs = kid => { const l = logsOf(kid); return l.length ? `<div class="lsum">${l.slice(0, 2).map(x => `<p>${named(HOW, x.how) ? mark(x.how) : ''}<span>${day(x.at)}, ${esc(x.topic)}${named(HOW, x.how) ? ': ' + HOW[x.how] : ''}</span></p>`).join('')}</div>` : ''; };
const logBtn = kid => `<button type="button" class="line" data-log="${esc(kid)}">수업 기록${logsOf(kid).length ? ` ${logsOf(kid).length}개` : ''}</button>`;

// 노트에서 보는, 이 자료를 쓴 수업
function useHtml(n) {
  if (n.kind === 'mem' || n.kind === 'hub') return ''; const l = usesOf(n.id);
  return `<div><h3>이 자료를 쓴 수업</h3>${l.slice(0, 6).map(d => `<div class="item"><span>${day(d.at)}: ${Object.entries(d.rows).filter(([i, r]) => kidName(i) && (named(HOW, r.how) || r.memo || ownSay(r.own) || restLine(r.rest) || wdLine(r.say))).map(([i, r]) => esc([kidName(i), named(HOW, r.how) || r.memo || ownSay(r.own) || (wdClean(r.say) ? `낱말 ${wdClean(r.say).w.length}가지` : `쉬고 싶어요 ${r.rest.length}번`)].join(' '))).join(', ')}</span><button type="button" class="line" data-elog="${esc(d.id)}">고치기</button></div>`).join('')}<div class="row"><button type="button" class="line" data-a="log">수업 기록 남기기</button></div></div>`;
}

/* ---------- 학생 카드를 지울 때 기록도 함께 ---------- */
async function eachLog(ids, change) { // 한꺼번에 많이 쓰지 않게 여덟 개씩
  let ok = true; for (let i = 0; i < ids.length; i += 8) ok = (await Promise.all(ids.slice(i, i + 8).map(id => { const d = change(box.logs.get(id), id); if (d && Object.keys(d.rows).length) box.logs.set(id, d); else box.logs.delete(id); return flush('logs', id, 5); }))).every(r => r === true) && ok;
  paint('logs'); return ok;
}
function dropKid(id) {
  const ids = logsOf(id).map(x => x.id), news = nwOf(id), ends = teOf(id), c = box.students.get(id), what = [ids.length && `수업 기록 ${ids.length}개`, news.length && `한 주 소식 ${news.length}개`, ends.length && `학기말 평가 ${ends.length}개`].filter(Boolean).join(', '); if (!c || !ready()) return;
  if (!what) return drop('students', id, '학생 카드를 지웠습니다.');
  const f = openDlg(`<h2>${esc(c.alias)} 카드를 지울까요?</h2><p>${goalsOf(id).length ? '목표와 ' : ''}${what}도 함께 지웁니다. 남겨야 할 기록이면 먼저 인쇄하거나 백업해 두세요.</p><div class="row">${ids.length ? '<button type="button" class="line" data-g="see">기록 먼저 보기</button>' : ''}<button type="button" class="line" data-g="del">카드와 기록 지우기</button>${CLOSE}</div>`);
  f.onclick = async e => {
    const g = e.target.dataset.g; if (g === 'see') return kidDlg(id); if (g !== 'del') return; closeDlg();
    const was = new Map(ids.map(i => [i, box.logs.get(i)])), sent = [...news.map(i => ['news', i]), ...ends.map(i => ['terms', i])].map(([k, i]) => [k, i, box[k].get(i)?.rows[id]]);
    await eachLog(ids, d => { if (!d) return null; const { [id]: _, ...r } = d.rows; return { ...d, rows: r }; });
    const letters = r => { for (const [k, i, x] of sent) { const d = box[k].get(i); if (d && x) { const { [id]: _, ...rows } = d.rows; put(k, { ...d, rows: r ? { ...rows, [id]: x } : rows }, i); } } }; letters(false);
    drop('students', id); toast(`학생 카드와 ${what}를 지웠습니다.`, '되돌리기', () => { put('students', c, id); letters(true); eachLog(ids, (d, i) => d ? { ...d, rows: { ...d.rows, [id]: was.get(i).rows[id] } } : { ...was.get(i), rows: { [id]: was.get(i).rows[id] } }); });
  };
}
function paintLogSet() {
  const n = box.logs.size, on = sharing();
  $('logSet').innerHTML = `<h3>수업 기록</h3><p class="sub">${n ? `수업 ${n}번을 기록했습니다. ` : ''}기록은 이 앱에서 선생님만 보는 곳에 저장하고, 지식그물이나 컴퓨터 폴더에는 넣지 않습니다. 아래를 켜 두면 학생을 골라 부탁하거나 한 주 소식이나 학기말 평가의 초안을 부탁할 때 그 학생의 기록을 Claude에게 함께 보냅니다. 돌아보기에서 고른 답과 ‘쉬고 싶어요’를 누른 때, 의사소통판에서 누른 낱말도 기록에 들어 있습니다.</p><div class="row"><button type="button" class="chip" id="logShare" aria-pressed="${on}">${on ? '직원에게 기록 보여 주기: 켜짐' : '직원에게 기록 보여 주기: 꺼짐'}</button><button type="button" class="chip" id="logWords" aria-pressed="${wdOn()}">${wdOn() ? '의사소통판 낱말 모으기: 켜짐' : '의사소통판 낱말 모으기: 꺼짐'}</button></div><p class="small">${wdOn() ? '수업 화면에서 선생님이 시범으로 누를 때는 판 위쪽의 ‘선생님이 보여 주기’를 먼저 눌러 주세요. 그동안 누른 것은 세지 않습니다.' : '꺼 둔 동안 누른 낱말은 남지 않습니다. 이미 저장한 기록은 그대로 있습니다.'}</p>`;
}
$('logSet').onclick = e => { const id = e.target.id; if (id !== 'logShare' && id !== 'logWords' || !ready()) return; put('prefs', { share: sharing() !== (id === 'logShare'), words: wdOn() !== (id === 'logWords') }, 'logs'); };
$('logNew').onclick = () => logDlg();
