// 학생 목표. 학생 카드에 goals: [{ id, t, at, done, a: 교과 }]로 두고, 수업 기록의 학생 줄에 goal: [목표 id]로 잇는다
// 목표를 이루었는지는 앱이 정하지 않는다. 기록을 세어 보여 주기만 하고 선생님이 정한다
const MAXGOAL = 6, goalT = new Map(); // goalT: 다른 창을 보고 오는 동안 맡아 두는, 쓰던 목표
const goalsOf = kid => box.students.get(kid)?.goals || [], goalsNow = kid => goalsOf(kid).filter(g => !g.done);
const logsFor = (kid, id) => logsOf(kid).filter(x => x.goal?.includes(id));
const goalNames = (kid, x) => goalsOf(kid).filter(g => x.goal?.includes(g.id)).map(g => g.t);
function setGoals(kid, goals) { const c = box.students.get(kid); if (!c) return false; const { goals: _, ...rest } = c; return put('students', { ...rest, ...(goals.length && { goals }) }, kid); }
// 표시가 있는 기록 가운데 최근 세 번이 모두 같을 때만 살펴볼 점을 알린다
function goalHint(list) {
  const l = list.filter(x => named(HOW, x.how)).slice(0, 3); if (l.length < 3) return '';
  return l.every(x => x.how === 'self') ? '최근 세 번 모두 혼자 했습니다. 이룬 목표인지, 다른 곳이나 다른 사람과도 하는지 살펴보세요.' : l.every(x => x.how === 'hard') ? '최근 세 번 모두 어려워했습니다. 목표를 더 작게 나누거나 도움을 바꾸어 보세요.' : '';
}

/* ---------- 직원에게 보낼 글 ---------- */
// 번호는 기록의 [목표 1]과 맞춘다
function goalBrief(kid) {
  const all = goalsOf(kid).map((g, i) => ({ ...g, n: i + 1 }));
  return all.filter(g => !g.done).map(g => `  - 지금 목표 ${g.n}: ${g.t}\n`).join('') + all.filter(g => g.done).slice(-5).map(g => `  - 이룬 목표 ${g.n}: ${g.t} (${ymd(g.done)})\n`).join('');
}
const goalTag = (kid, x) => goalsOf(kid).map((g, i) => x.goal?.includes(g.id) ? `[목표 ${i + 1}]` : '').join('');
const GOALRULE = `목표를 쓰는 법
- 활동과 자료를 부탁받으면 지금 목표 가운데 하나에 맞추고, 어느 목표에 맞췄는지 채팅 말에서 한 문장으로 알립니다. 부탁이 목표와 상관없으면 억지로 잇지 않습니다.
- 교사에게 말할 때는 번호 대신 목표의 내용을 짧게 말합니다.
- 목표를 이루었는지는 교사가 정합니다. 기록에서 본 것만 말하고 결론짓지 않습니다.
- 교사가 부탁하지 않으면 목표를 학생용 자료, 가정 안내, 기억 노트, 수첩에 옮기지 않습니다.`;
function askFor(sid, kid, text) {
  const t = 's/' + (staffOf(sid).gone ? team()[0]?.id : sid); ctxOf(t).kids = kid === 'all' ? [] : [kid]; local.set('ctx', S.ctx); closeDlg(); S.drafts[t] = text; openTalk(t);
}

/* ---------- 기록 창에서 잇기 ---------- */
// 같은 활동이나 같은 자료를 쓴 지난 기록과 같은 목표를 골라 둔다
function guessGoal(kid, topic, notes) {
  const now = goalsNow(kid); if (!now.length) return []; const was = logsOf(kid).find(x => x.goal?.length && (norm(x.topic) === norm(topic) || box.logs.get(x.id).notes?.some(n => notes.includes(n))));
  return was ? now.filter(g => was.goal.includes(g.id)).map(g => g.id) : [];
}
const goalPick = (kid, r) => {
  const l = goalsOf(kid).filter(g => !g.done || r.goal?.includes(g.id)); if (!l.length || !(r.how || r.memo?.trim())) return '';
  return `<span class="small">어느 목표${r.same ? ' (지난번과 같게 골라 두었습니다)' : ''}</span>${l.map(g => `<button type="button" class="chip long" data-gl="${esc(g.id)}" aria-pressed="${!!r.goal?.includes(g.id)}">${esc(g.t)}</button>`).join('')}`;
};

/* ---------- 학생 카드에서 보기 ---------- */
const goalLines = kid => { const l = goalsNow(kid); return l.length ? `<div class="lsum"><span class="small">지금 목표</span>${l.map(g => `<div class="gline"><span>${esc(g.t)}</span>${trendOf(logsFor(kid, g.id), 5) || `<span class="small">기록 ${logsFor(kid, g.id).length}개</span>`}</div>`).join('')}</div>` : ''; };
const goalBtn = kid => `<button type="button" class="line" data-goal="${esc(kid)}">${goalsOf(kid).length ? '목표' : '목표 세우기'}</button>`;

/* ---------- 목표 창 ---------- */
function goalDlg(kid, ed = '') {
  const c = box.students.get(kid); if (!c || !ready()) return;
  const all = goalsOf(kid), now = goalsNow(kid), past = all.filter(g => g.done).sort((a, b) => b.done - a.done), was = now.find(g => g.id === ed), logs = logsOf(kid), full = now.length >= MAXGOAL && !was;
  const f = openDlg(`<h2>${esc(c.alias)} 목표</h2><p class="sub">수업 기록을 쓸 때 어느 목표였는지 고르면 여기에 모입니다. 이 학생을 골라 부탁하면 목표도 Claude에게 함께 보냅니다.</p>
    ${now.map(g => { const l = logsFor(kid, g.id), h = goalHint(l); return `<section class="goal"><div class="row"><h3>${esc(g.t)}</h3>${trendOf(l, 8)}</div><p class="small">${g.a ? `${esc(g.a)}. ` : ''}${day(g.at)}에 시작. ${l.length ? `기록 ${l.length}개${howMany(l) ? `: ${howMany(l, true)}` : ''}` : '아직 이어진 기록이 없습니다.'}</p>${h ? `<p class="box">${h}</p>` : ''}
      ${was ? '' : `<div class="row"><button type="button" class="line" data-ask="${esc(g.id)}">활동 부탁하기</button>${logs.length ? `<button type="button" class="line" data-tie="${esc(g.id)}">지난 기록 잇기</button>` : ''}<button type="button" class="line" data-done="${esc(g.id)}">이루었어요</button><button type="button" class="line" data-fix="${esc(g.id)}">고치기</button></div>`}</section>`; }).join('')}
    ${full ? `<p class="sub">지금 목표는 ${MAXGOAL}개까지 둘 수 있습니다. 이룬 목표를 표시하면 새 목표를 더할 수 있습니다.</p>` : `<label class="f" for="gT">${was ? '목표 고치기' : '새 목표'}<textarea id="gT" rows="2" maxlength="120" placeholder="예: 원하는 것을 그림 카드로 스스로 요청하기">${esc(was?.t)}</textarea></label><p class="small">수업에서 볼 수 있는 행동 하나로 적으면 기록과 잇기 쉽습니다.</p><div class="warn" id="gR" role="alert" hidden></div>`}
    <div class="row">${full ? '' : `<button class="main">${was ? '고쳐서 저장' : '목표 더하기'}</button>`}${was ? '<button type="button" class="line" data-g="stop">고치지 않기</button><button type="button" class="line" data-g="del">이 목표 지우기</button>' : `${full ? '' : '<button type="button" class="line" data-g="idea">목표 제안받기</button>'}${logs.length ? '<button type="button" class="line" data-g="logs">기록 보기</button>' : ''}${now.length ? '<button type="button" class="line" data-g="area">교과 고르기</button>' : ''}`}${CLOSE}</div>
    ${past.length ? `<section class="lgroup"><h3>이룬 목표</h3>${past.map(g => `<div class="lent"><span class="small">${day(g.done)}</span><div>${esc(g.t)}<br><span class="small">기록 ${logsFor(kid, g.id).length}개</span></div><button type="button" class="line" data-redo="${esc(g.id)}">다시 하기</button></div>`).join('')}</section>` : ''}`, 'wide');
  f.dataset.goals = kid; const here = () => dlg.open && dlg.firstChild?.dataset?.goals === kid; // 되돌릴 때 이 창이 그대로 열려 있는지
  if (!was && $('gT') && goalT.has(kid)) $('gT').value = goalT.get(kid); goalT.delete(kid);
  keepText(f, () => goalDlg(kid, ed)); if (was) $('gT').focus();
  const hold = () => { const t = $('gT')?.value.trim(); if (t && !was) goalT.set(kid, t); }, again = (id = '') => { hold(); goalDlg(kid, id); };
  const change = (id, x) => setGoals(kid, goalsOf(kid).map(g => g.id === id ? { ...g, ...x } : g));
  f.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const { ask, tie, done, fix, redo, g } = b.dataset, t = id => all.find(x => x.id === id).t;
    if (ask) { hold(); return askFor('plan', kid, `이 학생의 목표 ‘${t(ask)}’에 맞춰 10분쯤 하는 활동 하나를 설계해 주세요. 수업 기록이 있으면 도움이 된 방법을 살려 주세요.`); }
    if (tie) { hold(); return tieDlg(kid, tie); }
    if (done && change(done, { done: Date.now() })) { again(); return toast('이룬 목표로 옮겼습니다.', '되돌리기', () => { change(done, { done: 0 }); if (here()) again(); }); }
    if (redo) { if (goalsNow(kid).length >= MAXGOAL) return toast(`지금 목표는 ${MAXGOAL}개까지 둘 수 있습니다.`); if (change(redo, { done: 0 })) again(); return; }
    if (fix) return again(fix); if (g === 'stop') return goalDlg(kid);
    if (g === 'del') { const old = goalsOf(kid), n = logsFor(kid, ed).length; if (setGoals(kid, old.filter(x => x.id !== ed))) { goalDlg(kid); toast(`목표를 지웠습니다.${n ? ` 이어져 있던 기록 ${n}개는 그대로 있습니다.` : ''}`, '되돌리기', () => { const l = goalsOf(kid); setGoals(kid, [...l, old.find(x => x.id === ed)].sort((a, b) => a.at - b.at)); if (here()) again(); }); } return; }
    if (g === 'idea') { hold(); return askFor('support', kid, '이 학생의 카드와 수업 기록을 보고, 한 달쯤 해 볼 목표 두 가지를 제안해 주세요. 수업에서 볼 수 있는 행동 하나씩으로 짧게 적고, 왜 그 목표인지도 한 문장씩 알려 주세요.'); }
    if (g === 'area') { hold(); return teAreaDlg(now.map(x => [kid, x]), () => goalDlg(kid)); }
    if (g === 'logs') { hold(); kidTab = '1'; kidDlg(kid); }
  };
  f.onsubmit = e => {
    e.preventDefault(); const t = $('gT')?.value.trim().replace(/\s+/g, ' '); if (!$('gT')) return; if (!t) { toast('목표를 적어 주세요.'); return $('gT').focus(); }
    guard($('gR'), t, '이대로 저장', v => {
      v = v.slice(0, 140); if (goalsOf(kid).some(g => g.id !== ed && !g.done && norm(g.t) === norm(v))) return toast('이미 있는 목표입니다.');
      if (was ? !change(ed, { t: v }) : !setGoals(kid, [...goalsOf(kid), { id: nid('g'), t: v, at: Date.now() }])) return;
      goalDlg(kid); toast(was ? '목표를 고쳤습니다.' : '목표를 더했습니다.');
    });
  };
}

/* ---------- 지난 기록을 활동별로 잇기 ---------- */
const byTopic = list => { const m = new Map(); for (const x of list) { const k = norm(x.topic); m.has(k) ? m.get(k).push(x) : m.set(k, [x]); } return [...m.values()]; };
function tieDlg(kid, id) {
  const goal = goalsOf(kid).find(g => g.id === id); if (!goal) return; const groups = byTopic(logsOf(kid)), set = new Map(), has = x => !!x.goal?.includes(id);
  const f = openDlg(`<h2>지난 기록 잇기</h2><p class="box"><b>${esc(goal.t)}</b></p><p class="sub">이 목표로 한 활동을 고르세요. 기록 하나만 따로 바꾸려면 기록 보기에서 고칩니다.</p>
    <div class="row">${groups.map((l, i) => { const n = l.filter(has).length; return `<button type="button" class="chip long" data-t="${i}" aria-pressed="${n === l.length ? true : n ? 'mixed' : false}">${esc(l[0].topic)} <span class="small">기록 ${l.length}개${n && n < l.length ? ` 가운데 ${n}개 이음` : ''}</span></button>`; }).join('')}</div>
    <div class="row"><button class="main">저장</button><button type="button" class="line" data-back>목표로 돌아가기</button></div>`);
  f.onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('back' in b.dataset) return goalDlg(kid); if (b.dataset.t) { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); set.set(+b.dataset.t, on); } };
  f.onsubmit = async e => {
    e.preventDefault(); const go = new Map([...set].flatMap(([i, on]) => groups[i].filter(x => has(x) !== on).map(x => [x.id, on]))); if (!go.size) return goalDlg(kid);
    const save = back => eachLog([...go.keys()], (d, i) => { if (!d?.rows?.[kid]) return d; const { goal: g = [], ...r } = d.rows[kid], rest = g.filter(x => x !== id), l = go.get(i) !== back ? [...rest, id] : rest; return { ...d, rows: { ...d.rows, [kid]: { ...r, ...(l.length && { goal: l }) } } }; });
    f.querySelector('.main').disabled = true; f.querySelector('.main').textContent = '잇는 중입니다'; const ok = await save(false); if (f.isConnected) goalDlg(kid);
    if (ok) toast(`기록 ${go.size}개를 바꾸었습니다.`, '되돌리기', async () => { await save(true); if (dlg.open && dlg.firstChild?.dataset?.goals === kid) goalDlg(kid); });
  };
}

/* ---------- 목표별 표 ---------- */
function goalTable(kid) {
  const all = goalsOf(kid), none = logsOf(kid).filter(x => !goalNames(kid, x).length), part = g => { const l = logsFor(kid, g.id); return `## ${g.done ? '이룬 목표' : '목표'}: ${g.t}\n\n${ymd(g.at)}에 시작${g.done ? `, ${ymd(g.done)}에 이룸` : ''}. ${l.length ? `기록 ${l.length}개${howMany(l) ? `: ${howMany(l)}` : ''}\n\n${logRows(l)}` : '이어진 기록 없음'}`; };
  return [...all.filter(g => !g.done).map(part), ...all.filter(g => g.done).map(part), none.length ? `## 목표와 잇지 않은 기록\n\n${logRows(none)}` : ''].filter(Boolean).join('\n\n');
}
