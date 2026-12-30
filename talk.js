// 대화: 직원과 1:1('s/직원'), 단톡방('r/방')
const S = { view: 'office', talk: 's/lead', note: null, edit: null, ctx: {}, drafts: {}, show: { staff: true, kid: true, tag: true } };
const runs = new Map(), errs = new Map(), unread = new Set(local.get('unread', []));
const sampleP = use('sample').then(s => s && masked(s));

const isRoom = k => k[0] === 'r';
const talkDoc = k => box[isRoom(k) ? 'rooms' : 'chats'].get(k.slice(2));
const msgs = k => talkDoc(k)?.msgs || [];
const ctxOf = k => S.ctx[k] ||= { kids: [], att: [], say: null };
const crew = k => isRoom(k) ? (talkDoc(k)?.staff || []).filter(i => !staffOf(i).gone) : [k.slice(2)];
const speakers = k => { const c = crew(k), say = ctxOf(k).say; return isRoom(k) && say ? c.filter(i => say.includes(i)) : c; };
const kidsOf = k => ctxOf(k).kids.filter(i => box.students.has(i));
const attOf = k => ctxOf(k).att.filter(i => box.saved.has(i));
const phone = () => innerWidth < 900;
const seeing = k => S.talk === k && !document.hidden && (!phone() || document.body.classList.contains('talking'));

function push(k, m) {
  if (isRoom(k) && !talkDoc(k)) return;
  const d = { ...(talkDoc(k) || {}), msgs: [...msgs(k), m], up: Date.now() };
  // 한 문서는 256KB까지라 오래된 말부터 줄인다
  while (d.msgs.length > 2 && (d.msgs.length > 120 || new TextEncoder().encode(JSON.stringify(d)).length > 200000)) d.msgs = d.msgs.slice(2);
  put(isRoom(k) ? 'rooms' : 'chats', d, k.slice(2));
}

/* ---------- Claude에게 보낼 글 ---------- */
const CARD = [['like', '좋아하는 것', '예: 공룡, 기차 소리, 물놀이'], ['good', '잘하는 것', '예: 그림 짝 맞추기, 순서 기억하기'], ['get', '이해하는 방식', '예: 그림과 두 낱말 문장을 이해함'], ['say', '표현하는 방식', '예: 그림 카드와 몸짓으로 말함'], ['help', '도움이 되는 것', '예: 차례 그림표, 5초 기다려 주기']];
function brief(s, k, q) {
  const memo = rows('notes').filter(n => n.staff === s.id || n.staff === 'all').slice(0, 30).reverse();
  const kids = kidsOf(k).map(i => ({ ...box.students.get(i), id: i })), att = attOf(k), all = rows('saved');
  const near = related(q, 3, att), tags = [...new Set(all.flatMap(n => n.tags || []))].slice(0, 40);
  const others = team().filter(x => x.id !== s.id), map = toc(120);
  const text = [RULES,
    `당신은 ${s.name} 직원입니다. ${s.job}\n${s.prompt || ''}`,
    `오늘은 ${new Date().toLocaleDateString('ko-KR', { dateStyle: 'full' })}입니다.`,
    !isRoom(k) && others.length ? '다른 직원 (부탁이 그 직원의 일에 더 맞으면 한 문장으로 알려 줍니다)\n' + others.map(x => `- ${x.name}: ${x.job}`).join('\n') : '',
    memo.length ? '업무 수첩 (교사가 적어 둔 약속. 이번 말과 다르면 이번 말을 따릅니다)\n' + memo.map(n => '- ' + n.text).join('\n') : '',
    kids.length ? '자료를 쓸 학생\n' + kids.map(c => `- ${c.alias}\n` + CARD.map(([f, n]) => c[f] ? `  - ${n}: ${c[f]}\n` : '').join('') + goalBrief(c.id)).join('') + (kids.some(c => goalsOf(c.id).length) ? GOALRULE : '') : '자료를 쓸 대상: 따로 말이 없으면 반 전체 (이해 수준이 다양한 초등 특수학급)',
    logBrief(kidsOf(k)),
    ...att.map(i => { const n = box.saved.get(i); return `교사가 붙인 노트 [[${cleanTitle(n.title)}]]\n<노트>\n${n.text.slice(0, 9000)}\n</노트>${useBrief(i)}`; }),
    ...near.map(n => `이어질 만한 노트 [[${cleanTitle(n.title)}]]\n<노트>\n${n.text.slice(0, 1500)}\n</노트>`),
    map ? '지식그물 목차 (이 교무실이 기억하는 노트입니다. 부탁을 들으면 여기부터 보고, 꼭 필요한데 위에 글이 없는 노트는 read_notes로 펼쳐 읽습니다. 기억 노트에 적힌 기준은 따로 말이 없어도 지킵니다)\n' + map : '지식그물 목차: 아직 노트가 없음',
    tags.length ? '이미 쓰는 태그: ' + tags.map(t => '#' + t).join(' ') : ''
  ].filter(Boolean).join('\n\n');
  return { text, ref: near.map(n => n.title) };
}
// 오래된 자료는 제목만 남긴다
function thin(list) {
  let full = 3;
  return [...list].reverse().map(m => ({ ...m, t: m.r === 'a' && m.t.includes('<자료') && full-- <= 0 ? m.t.replace(/<자료[\s\S]*?(<\/자료>|$)/g, x => `(앞서 만든 자료: ${parse(x).parts[0]?.title || '자료'})`) : m.t })).reverse();
}
// 교무부장이 나눈 일
const planIn = t => parse(t).parts.find(p => p.plan)?.plan || [];
const planIds = (plan, among) => [...new Set(plan.map(x => team().find(s => norm(s.name) === norm(x.name))?.id).filter(i => i && i !== 'lead' && (!among || among.includes(i))))].slice(0, 4);
const DUTY = {
  split: '- 지금은 일을 나눌 차례입니다. 함께 있는 직원 가운데 꼭 필요한 직원만 골라 <배정>을 씁니다. 배정한 직원만 이어서 답합니다. 부탁이 분명하지 않으면 배정하지 않고 하나만 묻습니다.',
  check: '- 지금은 점검할 차례입니다. 배정하지 않습니다. 이 방에서 나온 자료를 역할 노트의 점검 순서대로 살펴 고칠 점만 말합니다.'
};
function turns(k, sid, duty) {
  const s = staffOf(sid), list = thin(msgs(k).slice(-SPAN)), q = [...list].reverse().find(m => m.r === 'u')?.t || '';
  const b = brief(s, k, q);
  if (isRoom(k)) {
    const log = list.map(m => `[${m.r === 'u' ? '선생님' : staffOf(m.s).name + ' 직원'}]\n${m.t}`).join('\n\n');
    const job = sid !== 'lead' && planIn([...list].reverse().find(m => m.s === 'lead' && planIn(m.t).length)?.t || '').find(x => norm(x.name) === norm(s.name))?.task;
    return { ref: b.ref, input: `${b.text}\n\n지금은 단톡방 "${talkDoc(k).title}"입니다. 함께 있는 직원: ${crew(k).map(i => `${staffOf(i).name}(${staffOf(i).job})`).join(', ')}\n- 앞 직원이 한 말과 만든 자료를 이어받아 당신이 맡은 부분을 만듭니다. 앞에 나온 내용을 되풀이하지 않습니다.\n- 앞 직원의 자료와 이어지면 "관련:" 줄에 그 자료 제목을 [[ ]]로 적습니다. 이 방에서 나온 제목은 노트 목록에 없어도 쓸 수 있습니다.\n- 앞 자료에서 고칠 점이 보이면 한 문장으로 말합니다. 보탤 것이 없으면 한 문장만 말하고 마칩니다.${duty ? '\n' + DUTY[duty] : ''}${job ? `\n- 교무부장이 당신에게 맡긴 일: ${job}` : ''}\n\n지금까지의 대화\n\n${log}\n\n이제 ${s.name} 직원의 차례입니다. 이름표 없이 할 말만 씁니다.` };
  }
  const out = [];
  for (const m of list) { const role = m.r === 'u' ? 'user' : 'assistant'; if (out.at(-1)?.role === role) out.at(-1).content += '\n\n' + m.t; else out.push({ role, content: m.t }); }
  while (out[0]?.role === 'assistant') out.shift();
  if (out.at(-1)?.role !== 'user') out.push({ role: 'user', content: '방금 답이 중간에 끊겼습니다. 처음부터 다시 써 주세요.' });
  out[0] = { role: 'user', content: b.text + '\n\n----\n여기부터 교사와 나누는 대화입니다.\n\n' + out[0].content };
  return { ref: b.ref, input: out };
}

/* ---------- 보내고 받기 ---------- */
const WHY = {
  tools_unavailable: '노트를 펼쳐 읽지 못했습니다. 다시 부탁해 주세요.',
  none: '이 화면에서는 Claude를 부를 수 없습니다. claude.ai에 로그인했는지 확인해 주세요.',
  not_granted: 'Claude 사용을 허락해야 직원이 답할 수 있습니다. 앱을 새로 열고 허락해 주세요.', sampling_disabled: '이 계정에서는 Claude를 쓸 수 없습니다.', capability_disabled: '이 계정에서는 Claude를 쓸 수 없습니다.',
  rate_limited: '지금은 사용량이 많습니다. 조금 뒤에 다시 부탁해 주세요.', session_expired: '로그인이 끝났습니다. Claude에 다시 로그인해 주세요.',
  refused: 'Claude가 이 부탁에는 답하지 않았습니다. 내용을 바꾸어 말해 주세요.', prompt_too_large: '글이 너무 깁니다. 나누어 보내거나 붙인 노트를 줄여 주세요.', empty_completion: '빈 답이 왔습니다. 조금 바꾸어 다시 말해 주세요.'
};
async function ask(k, list, check) {
  if (runs.has(k) || !list.length) return;
  let queue = [...list];
  errs.delete(k);
  const run = { sid: queue[0], text: '', ctl: new AbortController(), stop: false };
  runs.set(k, run); paintTalk(k);
  const sample = await Promise.race([sampleP, new Promise(r => run.ctl.signal.addEventListener('abort', () => r(null)))]);
  const canRead = box.saved.size && !!(await sample?.limits?.().catch(() => null))?.tools;
  for (let i = 0; i < queue.length && !run.stop; i++) {
    if (staffOf(queue[i]).gone) continue;
    Object.assign(run, { sid: queue[i], text: '', look: '', ctl: new AbortController() }); paintTalk(k);
    let text = '', x = '', ref = [], low = false; const b = BRAIN[brainOf(staffOf(queue[i]))];
    try {
      if (!sample) throw { code: 'none' };
      const duty = !isRoom(k) || queue[i] !== 'lead' ? '' : check ? 'check' : i === 0 && queue.length > 1 ? 'split' : '';
      const t = turns(k, queue[i], duty), seen = new Set(t.ref.map(cleanTitle)); ref = t.ref;
      const tools = canRead && { tools: [reader(seen, l => { run.look = l.join(', '); live(k); })] };
      const r = await sample(t.input, { ...b.opt, ...tools, cache: false, signal: run.ctl.signal, onText: u => { run.text = u.text; run.look = ''; live(k); } });
      ref = [...seen]; text = r.text; low = b.opt.modelTier === 'complex' && !!r.modelTierApplied && r.modelTierApplied !== 'complex'; if (r.truncated) x = '글이 길어 끝까지 쓰지 못했습니다. "이어서 써 주세요"라고 말해 보세요.';
    } catch (e) {
      if (e?.code !== 'refused') text = e?.text || '';
      if (e?.code === 'cancelled') x = '중간에 멈춘 답입니다.';
      else { x = '중간에 끊긴 답입니다.'; errs.set(k, { t: WHY[e?.code] || '연결이 고르지 않습니다. 다시 부탁해 주세요.', rest: queue.slice(i), check }); }
    }
    if (text.trim()) {
      const m = { r: 'a', s: queue[i], t: text.trim(), at: Date.now(), ...(x && { x }), ...(low && { low }), ...(ref.length && { ref }) };
      push(k, m); await autoKeep(k, m).catch(() => {});
    }
    if (errs.has(k)) break;
    // 교무부장이 일을 나누면 배정한 직원만 이어서 답한다. 되물었으면 교사의 답을 기다린다
    if (isRoom(k) && queue[i] === 'lead' && !check && i === 0 && queue.length > 1) queue = ['lead', ...planIds(planIn(text), queue)];
  }
  runs.delete(k);
  if (!seeing(k)) { unread.add(k); local.set('unread', [...unread]); }
  paintTalk(k);
}
function send() {
  const k = S.talk, t = $('msg').value.trim();
  if (!t || runs.has(k)) return;
  if (!ready()) return;
  const q = speakers(k);
  if (!q.length) return toast('답할 직원을 한 명 이상 골라 주세요.');
  guard($('risk'), t, '이대로 보내기', t => { $('msg').value = ''; S.drafts[k] = ''; grow(); push(k, { r: 'u', t, at: Date.now() }); ask(k, q); });
}
const grow = () => { const m = $('msg'); m.style.height = 'auto'; m.style.height = Math.min(180, m.scrollHeight + 4) + 'px'; paintSwap(); };

/* ---------- 대화 화면 ---------- */
function planCard(p, m, i) {
  const el = document.createElement('div'), ids = planIds(p.plan, isRoom(S.talk) ? crew(S.talk) : null); el.className = 'doc plan';
  el.innerHTML = '<h3>일 나누기</h3>' + p.plan.map(x => { const s = team().find(t => norm(t.name) === norm(x.name)); return `<div class="who2">${s ? pic(s.art) : '<i></i>'}<p><b>${esc(x.name)}</b> ${esc(x.task)}</p></div>`; }).join('');
  const now = isRoom(S.talk) ? i === msgs(S.talk).length - 1 && !runs.has(S.talk) : true;
  if (i != null && ids.length && now) el.insertAdjacentHTML('beforeend', `<div class="row" data-i="${i}" data-j="0"><button type="button" class="main" data-act="start">${isRoom(S.talk) ? '이대로 시작하기' : '단톡방을 만들어 시작하기'}</button><span class="small">직원 ${ids.length}명이 차례로 답합니다.</span></div>`);
  return el;
}
// 답장이나 알림장은 카톡에 바로 붙여 넣을 수 있게 한 덩어리씩 복사한다
function pieces(p) {
  const out = []; let now = null;
  for (const l of splitTags(p.text).text.replace(/^\s*관련\s*:.*$/gm, '').split('\n')) { const h = /^#{1,6}\s+(.*)/.exec(l.trim()); if (h) out.push(now = { t: h[1].replace(/\*/g, '').trim(), b: [] }); else now?.b.push(l); }
  return out.filter(x => /답장|알림장|문자|메시지/.test(x.t) && x.b.join('').trim()).slice(0, 3).map(x => ({ t: x.t.slice(0, 16), text: plainText(x.b.join('\n')).replace(/\n{3,}/g, '\n\n').trim() }));
}
function docCard(p, m, i, j) {
  const el = document.createElement('div'); el.className = 'doc' + (p.mem ? ' mem' : '');
  el.innerHTML = `${p.mem ? '<span class="tab">기억 노트</span>' : ''}<h3></h3>`; el.querySelector('h3').textContent = p.title; el.append(md(splitTags(p.text).text));
  if (i == null) return el;
  const b = savedAs(p) ? ['open', p.mem ? '적어 둠, 열기' : '저장됨, 열기', 'line'] : canSwap(p, m.s) ? ['save', p.mem ? '기억 노트 고치기' : '저장된 노트를 이 내용으로 바꾸기', 'main'] : ['save', p.mem ? '기억해 두기' : '지식그물에 저장', 'main'];
  const use1 = useKind(p), film = use1 ? `<button type="button" class="line" data-act="film">${USE[use1][1]}</button>` : '', say = p.mem ? [] : pieces(p);
  el.insertAdjacentHTML('beforeend', `<div class="row" data-i="${i}" data-j="${j}"><button type="button" class="${b[2]}" data-act="${b[0]}">${b[1]}</button>${film}${say.map((x, n) => `<button type="button" class="line" data-act="say" data-n="${n}">${esc(x.t)} 복사</button>`).join('')}<button type="button" class="line" data-act="big">크게 보기</button>${say.length || p.mem ? '' : '<button type="button" class="line" data-act="copy">복사</button>'}</div>${say.length ? '<p class="small tip">읽어 보고 고친 뒤 직접 보내 주세요. 교무실은 메시지를 대신 보내지 않습니다.</p>' : ''}`);
  return el;
}
function bubble(m, i, look) {
  const el = document.createElement('div');
  if (m.r === 'u') { el.className = 'me'; el.textContent = m.t; return el; }
  const s = staffOf(m.s), { parts, memo } = parse(m.t, i == null);
  el.className = 'st'; el.innerHTML = pic(s.art) + `<span class="nm">${esc(s.name)}</span>`;
  parts.forEach((p, j) => el.append(p.say != null ? md(p.say) : p.plan ? planCard(p, m, i) : docCard(p, m, i, j)));
  if (i == null) { el.insertAdjacentHTML('beforeend', `<span class="small"><span class="dots" aria-hidden="true"><u></u><u></u><u></u></span> ${look ? `노트를 펼쳐 읽는 중입니다: ${esc(look)}` : m.t ? '쓰는 중입니다' : BRAIN[brainOf(s)].wait}</span>`); return el; }
  if (m.x) el.insertAdjacentHTML('beforeend', `<span class="small">${esc(m.x)}</span>`);
  if (m.low) el.insertAdjacentHTML('beforeend', '<span class="small">지금 쓰는 요금제에 맞춰 다른 모델이 답했습니다.</span>');
  if (m.ref?.length) { const r = md('참고한 노트: ' + m.ref.map(t => `[[${t}]]`).join(' ')); r.className = 'small'; el.append(r); }
  if (memo && !rows('notes').some(n => n.text === memo)) el.insertAdjacentHTML('beforeend', `<div class="row" data-i="${i}"><span class="small">수첩에 적어 둘까요? “${esc(memo)}”</span><button type="button" class="line" data-act="memo">수첩에 적기</button></div>`);
  return el;
}
let logKey = '';
function paintLog() {
  const k = S.talk, log = $('log'), list = msgs(k), run = runs.get(k), err = errs.get(k);
  const stick = logKey !== k || log.scrollHeight - log.scrollTop - log.clientHeight < 120;
  logKey = k;
  const out = [];
  if (!list.length) {
    const box1 = document.createElement('div'); box1.className = 'starts';
    if (isRoom(k)) {
      out.push(Object.assign(document.createElement('p'), { className: 'sub', textContent: crew(k)[0] === 'lead' ? '함께 준비할 일을 말해 주세요. 교무부장이 먼저 일을 나누고, 맡은 직원만 차례로 답합니다. 답하는 직원 수만큼 Claude 사용량을 씁니다.' : '함께 준비할 일을 말해 주세요. 아래에서 고른 직원이 차례로 답하고, 뒤 직원은 앞 직원의 자료를 이어받습니다. 답하는 직원 수만큼 Claude 사용량을 씁니다.' }));
      box1.innerHTML = ['과일 샌드위치 만들기 40분 수업을 함께 준비해 주세요', '다음 주 과학관 현장학습을 준비해 주세요'].map(t => `<button type="button" class="line" data-fill="${t}">${t}</button>`).join('');
    } else {
      const s = staffOf(k.slice(2));
      out.push(bubble({ r: 'a', s: s.id, t: s.hi || '안녕하세요. 무엇을 도와드릴까요?' }, -1));
      box1.innerHTML = (s.ask || []).map(t => `<button type="button" class="line" data-fill="${esc(t)}">${esc(t)}</button>`).join('');
    }
    if (mode !== 'load') out.push(box1);
  }
  out.push(...list.map((m, i) => bubble(m, i)));
  if (!run && !err && isRoom(k) && crew(k).includes('lead') && list.at(-1)?.r === 'a' && list.at(-1).s !== 'lead') out.push(Object.assign(document.createElement('div'), { className: 'row', innerHTML: '<button type="button" class="line" data-act="check">교무부장에게 점검 맡기기</button><span class="small">사실, 수, 표현을 한 번 더 살핍니다.</span>' }));
  if (run) { const b = bubble({ r: 'a', s: run.sid, t: run.text }, null, run.look); b.id = 'live'; out.push(b); }
  if (err) { const e = document.createElement('div'); e.className = 'warn'; e.innerHTML = `<p>${esc(err.t)}</p><div class="row"><button type="button" class="line" data-act="retry">다시 부탁하기</button></div>`; out.push(e); }
  // 답을 기다리다 앱을 닫았거나 멈춘 부탁
  if (!run && !err && mode !== 'load' && list.at(-1)?.r === 'u') out.push(Object.assign(document.createElement('div'), { className: 'warn', innerHTML: '<p>이 부탁에는 아직 답이 없습니다.</p><div class="row"><button type="button" class="line" data-act="retry">다시 부탁하기</button></div>' }));
  log.replaceChildren(...out);
  if (stick) log.scrollTop = log.scrollHeight;
}
let raf = 0;
function live(k) {
  if (S.talk !== k || raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0; const run = runs.get(S.talk), el = $('live'), log = $('log'); if (!run || !el) return;
    const stick = log.scrollHeight - log.scrollTop - log.clientHeight < 120, b = bubble({ r: 'a', s: run.sid, t: run.text }, null, run.look);
    b.id = 'live'; el.replaceWith(b); if (stick) log.scrollTop = log.scrollHeight;
  });
}
function paintHead() {
  const k = S.talk, back = '<button type="button" class="line" id="cBack">뒤로</button>';
  if (isRoom(k)) { const r = talkDoc(k); $('cHead').innerHTML = `${back}<div><h2>${esc(r?.title || '단톡방')}</h2><p class="small">${esc(crew(k).map(i => staffOf(i).name).join(', '))}</p></div><button type="button" class="line" data-set>방 설정</button>`; }
  else { const s = staffOf(k.slice(2)); $('cHead').innerHTML = `${back}${pic(s.art)}<div><h2>${esc(s.name)}</h2><p class="small">${esc(s.job)}</p><p class="small brain">${BRAIN[brainOf(s)].label}</p></div><button type="button" class="line" data-set>직원 설정</button>`; }
}
// 직원이 한 번에 기억하는 대화의 길이
function paintSpan() {
  const k = S.talk, n = msgs(k).length, f = Math.min(1, fill(k)), el = $('span'); el.hidden = n < 4; if (el.hidden) return;
  el.classList.toggle('full', f >= 0.75);
  el.innerHTML = `<span class="bar2" role="img" aria-label="직원이 기억하는 대화가 ${Math.round(f * 100)}% 찼습니다"><i style="width:${Math.round(f * 100)}%"></i></span><span class="small">${f >= 1 ? '앞에서 나눈 말은 직원이 잊기 시작했습니다.' : f >= 0.75 ? '곧 앞에서 나눈 말을 잊습니다.' : '직원이 기억하는 대화'}</span><button type="button" class="line" id="tidyB">노트로 정리하기</button>`;
}
function paintCtx() {
  const k = S.talk, kids = rows('students').reverse(), pickK = kidsOf(k), say = speakers(k);
  $('ctx').innerHTML = (isRoom(k) ? '<span class="small">답할 직원</span>' + crew(k).map(i => `<button type="button" class="chip" data-say="${esc(i)}" aria-pressed="${say.includes(i)}">${esc(staffOf(i).name)}</button>`).join('') : '') +
    (kids.length ? '<span class="small">학생</span>' + kids.map(c => `<button type="button" class="chip" data-kid="${esc(c.id)}" aria-pressed="${pickK.includes(c.id)}">${esc(c.alias)}</button>`).join('') : '') +
    (t => t ? `<span class="small">${t}도 함께 봅니다</span>` : '')([[pickK.reduce((n, i) => n + goalsNow(i).length, 0), '목표'], [sharing() ? pickK.reduce((n, i) => n + logsOf(i).length, 0) : 0, '수업 기록']].filter(x => x[0]).map(([n, t]) => `${t} ${n}개`).join(', ')) +
    attOf(k).map(i => `<button type="button" class="chip" data-off="${esc(i)}" aria-label="${esc(box.saved.get(i).title)} 노트 떼기">노트: ${esc(box.saved.get(i).title)} ×</button>`).join('') +
    (box.saved.size ? '<button type="button" class="chip" data-attach>노트 붙이기</button>' : '');
  $('ctx').hidden = !$('ctx').innerHTML;
}
function paintTalk(k) {
  if (k === S.talk) {
    paintLog(); paintSpan(); const run = runs.get(k); $('sendB').hidden = !!run; $('stopB').hidden = !run;
    if (seeing(k) && unread.delete(k)) local.set('unread', [...unread]);
  }
  paintDesks(); paintNav(); if (isRoom(k)) paintRooms();
}
function openTalk(k, focus = true) {
  S.talk = k; local.set('talk', k); $('risk').hidden = true;
  if (focus) document.body.classList.add('talking');
  $('msg').value = S.drafts[k] || ''; paintHead(); paintCtx(); paintTalk(k); grow();
  if (focus && !phone()) $('msg').focus();
}

/* ---------- 단추 ---------- */
// 배정한 직원들로 단톡방을 만들어 바로 시작한다
function startPlan(k, i) {
  if (!ready() || runs.has(k)) return;
  const list = msgs(k), m = list[i], ids = planIds(planIn(m.t), isRoom(k) ? crew(k) : null); if (!ids.length) return;
  if (isRoom(k)) return ask(k, ids);
  let from = i; while (from > 0 && !planIn(list[from - 1].t).length) from--;
  const want = list.slice(from, i).filter(x => x.r === 'u').map(x => x.t).join('\n').slice(-6000), now = Date.now();
  const id = put('rooms', { title: cleanTitle(want.split('\n')[0]).slice(0, 24) || '함께 준비하기', staff: ['lead', ...ids], msgs: [{ r: 'u', t: want, at: now }, { r: 'a', s: 'lead', t: m.t, at: now }], at: now, up: now }); if (!id) return;
  S.ctx['r/' + id] = { kids: [...kidsOf(k)], att: [...attOf(k)], say: null }; local.set('ctx', S.ctx);
  openTalk('r/' + id); ask('r/' + id, ids);
}
// 별칭 그대로 보내지 않도록, 이름을 아는 학생이 있으면 이름을 넣은 글로도 복사할 수 있게 한다
const copied = (t, how, again) => unveil(t) !== t ? toast(`‘학생 A’ 같은 별칭 그대로 복사했습니다. ${how}`, '이름 넣어 복사', () => again(unveil(t))) : toast(`복사했습니다. ${how}`);
async function copyText(t) { try { await navigator.clipboard.writeText(t); copied(t, '읽어 보고 직접 붙여 넣어 주세요.', copyText); } catch { toast('복사하지 못했습니다. 글을 끌어서 선택해 주세요.'); } }
async function copyDoc(text) {
  try { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([cleanHtml(text)], { type: 'text/html' }), 'text/plain': new Blob([plainText(text)], { type: 'text/plain' }) })]); }
  catch { try { await navigator.clipboard.writeText(plainText(text)); } catch { return toast('복사하지 못했습니다. 글을 끌어서 선택해 주세요.'); } }
  copied(text, '한글이나 워드에 붙여 넣으세요.', copyDoc);
}
$('log').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const k = S.talk;
  if (b.dataset.fill) { $('msg').value = S.drafts[k] = b.dataset.fill; grow(); return $('msg').focus(); }
  const act = b.dataset.act; if (!act) return;
  if (act === 'retry') { const x = errs.get(k); return ask(k, x?.rest || speakers(k), x?.check); }
  if (act === 'check') return ask(k, ['lead'], true);
  const { i, j } = b.closest('[data-i]').dataset, m = msgs(k)[i], out = m && parse(m.t), p = out?.parts[j];
  if (act === 'memo') { if (risks(out.memo).length) return toast(`${risks(out.memo).join(', ')}(으)로 보이는 내용이 있어 적지 않았습니다.`); if (put('notes', { staff: m.s, text: out.memo, at: Date.now() })) toast('수첩에 적었습니다. 다음부터 기억합니다.'); return; }
  if (act === 'start') return startPlan(k, +i);
  if (!p) return;
  if (act === 'film') return playDoc(p, m, k);
  if (act === 'say') return copyText(pieces(p)[b.dataset.n].text);
  if (act === 'save') keepNote(p, m, k);
  if (act === 'open') openNote(savedAs(p).id);
  if (act === 'copy') copyDoc(splitTags(p.text).text);
  if (act === 'big') bigDoc(p, m, k);
};
$('say').onsubmit = e => { e.preventDefault(); send(); };
$('stopB').onclick = () => { const r = runs.get(S.talk); if (r) { r.stop = true; r.ctl.abort(); } };
$('msg').maxLength = 20000;
$('msg').oninput = () => { S.drafts[S.talk] = $('msg').value; grow(); };
$('msg').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !matchMedia('(pointer:coarse)').matches) { e.preventDefault(); send(); } };
$('ctx').onclick = e => {
  const d = e.target.closest('button')?.dataset; if (!d) return;
  const c = ctxOf(S.talk), flip = (a, v) => a.includes(v) ? a.filter(x => x !== v) : [...a, v];
  if (d.kid) c.kids = flip(c.kids, d.kid);
  if (d.say) c.say = flip(speakers(S.talk), d.say);
  if (d.off) c.att = c.att.filter(x => x !== d.off);
  if ('attach' in d) return attachDlg();
  local.set('ctx', S.ctx); paintCtx();
};
$('span').onclick = e => { if (e.target.id === 'tidyB') tidyTalk(S.talk); };
$('cHead').onclick = e => {
  if (e.target.id === 'cBack') { document.body.classList.remove('talking'); paintDesks(); }
  if ('set' in e.target.dataset) isRoom(S.talk) ? roomDlg(S.talk.slice(2)) : staffDlg(S.talk.slice(2));
};
