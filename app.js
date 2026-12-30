// 화면: 교무실, 단톡방, 지식그물, 학생 카드, 설정, 그리고 창(dialog)
const VIEWS = ['office', 'rooms', 'net', 'students', 'class', 'set'];
function paintNav() {
  for (const b of $('nav').children) { const v = b.dataset.v; b.setAttribute('aria-pressed', v === S.view); b.classList.toggle('dot', [...unread].some(k => v === (isRoom(k) ? 'rooms' : 'office'))); }
}
// 좁은 화면에서 고른 메뉴가 옆으로 가려지지 않게 한다
function navSee() { const n = $('nav'), b = n.querySelector('[aria-pressed=true]'); if (b) n.scrollLeft = b.offsetLeft - n.offsetLeft - (n.clientWidth - b.offsetWidth) / 2; }
function go(v) {
  S.view = v; for (const x of VIEWS) $('v-' + x).hidden = x !== v;
  document.body.classList.remove('talking'); $('stage').scrollTop = 0; paintNav(); navSee();
  if (v === 'net') paintNet(); if (v === 'set') { paintSet(); paintBackup(); } if (v === 'class') paintClass();
}
$('nav').onclick = e => { const v = e.target.dataset.v; if (v) { S.whoShut = false; go(v); } };
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) go(g.dataset.go); });

/* ---------- 교무실 ---------- */
const table = n => `<svg class="tb" viewBox="0 0 200 92" aria-hidden="true"><path d="M20 30h14v62H20zM166 30h14v62h-14z" fill="var(--wood2)"/><path d="M12 30h176v44H12z" fill="var(--wood)"/><path d="M2 16h196l-6 16H8z" fill="var(--top)"/>${Array.from({ length: Math.min(6, n) }, (_, i) => `<path d="M${142 + (i % 2) * 3} ${17 - i * 4}h36v4h-36z" fill="${i % 2 ? '#e8e4d8' : '#fff'}"/>`).join('')}<path d="M18 13h20v6H18z" fill="#fff"/><path d="M22 4h12v11H22z" fill="#e2452f"/></svg>`;
function paintDesks() {
  const made = {}; for (const n of box.saved.values()) made[n.staff] = (made[n.staff] || 0) + 1;
  const busy = new Set([...runs.values()].map(r => r.sid));
  $('desks').innerHTML = team().map(s => {
    const k = 's/' + s.id, w = busy.has(s.id), d = unread.has(k);
    return `<button type="button" class="desk${w ? ' busy' : ''}" data-k="${esc(k)}" data-art="${esc(s.art)}" aria-pressed="${S.talk === k}" title="${esc(s.job)}">${w ? '<i>일하는 중</i>' : d ? '<i class="wait">답이 왔어요</i>' : ''}${pic(s.art, 'class="who"')}${table(made[s.id] || 0)}<b>${esc(s.name)}</b></button>`;
  }).join('') + '<button type="button" class="desk hire" id="hire"><span aria-hidden="true">+</span>새 직원 채용</button>';
}
function paintWall() {
  const n = box.students.size, m = box.saved.size;
  $('today').textContent = new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' }) + '. 부탁할 직원을 눌러 말을 걸어 보세요.';
  const pins = ['#e2452f', '#2151c4', '#14a3a3', '#7a4fc9', '#ef7d22', '#d9437f'];
  $('wCards').innerHTML = `<svg viewBox="0 0 160 104" aria-hidden="true"><path d="M2 2h156v100H2z" fill="var(--wood)"/><path d="M10 10h140v84H10z" fill="#e9c79c"/>${Array.from({ length: Math.min(6, n) }, (_, i) => `<g transform="translate(${20 + (i % 3) * 43} ${17 + (i > 2) * 39})"><path d="M0 0h34v31H0z" fill="#fff"/><path d="M6 13h22M6 20h16" stroke="#b9b6ac" stroke-width="3"/><circle cx="17" cy="4" r="4" fill="${pins[i]}"/></g>`).join('')}</svg>학생 카드 ${n}장`;
  const books = rows('saved').slice(0, 24).reverse();
  $('wShelf').innerHTML = `<svg viewBox="0 0 160 124" aria-hidden="true"><path d="M2 2h156v122H2z" fill="var(--wood2)"/><path d="M10 10h140v48H10zM10 66h140v50H10z" fill="#5d3516"/>${books.map((b, i) => { const h = 34 + (i * 7) % 11, y = i < 12 ? 58 : 116; return `<path d="M${12 + (i % 12) * 11.5} ${y - h}h10v${h}h-10z" fill="${INK[staffOf(b.staff).art] || INK.pencil}"/><path d="M${12 + (i % 12) * 11.5} ${y - h + 7}h10v3h-10z" fill="#fff"/>`; }).join('')}</svg>지식그물 노트 ${m}개`;
  $('wDoor').innerHTML = `<svg viewBox="0 0 112 164" aria-hidden="true"><path d="M2 2h108v162H2z" fill="var(--wood2)"/><path d="M11 11h90v153H11z" fill="#fff"/><path d="M25 46h62v44H25z" fill="#bfe3f2"/><path d="M56 46v44M25 68h62" stroke="#fff" stroke-width="4"/><circle cx="88" cy="106" r="5" fill="#1d1b16"/><path d="M21 17h70v21H21z" fill="#2151c4"/><text x="56" y="33" text-anchor="middle" font-family="Jua,sans-serif" font-size="16" fill="#fff">단톡방</text></svg>`;
  $('wDoor').setAttribute('aria-label', '단톡방으로 가기');
}
$('desks').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'hire') hireDlg(); else openTalk(b.dataset.k); };

/* ---------- 창 ---------- */
const dlg = $('dlg');
// 저장하지 않고 닫은 글은 '이어서 쓰기'로 되살린다. changed가 없으면 처음 값과 달라진 칸을 찾는다
let kept = null, lost = null;
const keepText = (f, open, changed) => { kept = { f, open, changed }; };
function leaving() {
  const r = kept; kept = lost = null; if (!r || r.f !== dlg.firstChild) return;
  const v = r.changed ? [] : [...r.f.querySelectorAll('input[id],textarea[id],select[id]')].filter(x => x.options ? !x.options[x.selectedIndex]?.defaultSelected : x.value !== x.defaultValue).map(x => [x.id, x.value]);
  if (r.changed ? r.changed() : v.length) lost = () => { r.open(); for (const [i, t] of v) if ($(i)) $(i).value = t; };
}
function openDlg(html, cls = '') { kept = lost = null; document.body.append($('toast')); dlg.innerHTML = `<form class="stack ${cls}" novalidate>${html}</form>`; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; return dlg.firstChild; }
const closeDlg = () => { document.body.append($('toast')); tts?.stop(); dlg.close(); };
dlg.addEventListener('close', () => { if (dlg.open) return; document.body.append($('toast')); dlg.innerHTML = ''; const back = lost; lost = null; if (back) toast('저장하지 않은 내용이 있습니다.', '이어서 쓰기', back); });
dlg.addEventListener('cancel', e => { if (e.target === dlg) leaving(); }); // 닫자마자 다른 창을 열었으면 그대로 둔다
dlg.addEventListener('click', e => { if ('close' in e.target.dataset) { leaving(); closeDlg(); } });
const CLOSE = '<button type="button" class="line" data-close>닫기</button>';

function bigDoc(p, m, k) {
  const { text } = splitTags(p.text), f = openDlg(`<h2>${esc(p.title)}</h2><div class="row">${savedAs(p) ? '' : '<button type="button" class="main" data-a="save">지식그물에 저장</button>'}<button type="button" class="line" data-a="copy">복사</button><button type="button" class="line" data-a="print">인쇄</button>${tts ? '<button type="button" class="line" data-a="read">소리로 듣기</button>' : ''}${CLOSE}</div>`);
  f.append(md(text));
  f.onclick = e => { const a = e.target.dataset.a; if (a === 'save') { closeDlg(); keepNote(p, m, k); } if (a === 'copy') copyDoc(text); if (a === 'print') printOut(p.title, text); if (a === 'read') readOut(text, e.target); };
}
function attachDlg() {
  const k = S.talk, f = openDlg(`<h2>노트 붙이기</h2><p class="sub">붙인 노트는 직원이 끝까지 읽고 답합니다.</p><input type="search" id="aFind" aria-label="노트 찾기" placeholder="노트 찾기"><div id="aList" class="stack" style="gap:6px"></div><div class="row">${CLOSE}</div>`);
  const draw = () => { const q = norm($('aFind').value); $('aList').innerHTML = rows('saved').filter(n => hits(n, q)).slice(0, 40).map(n => `<button type="button" class="chip pickS" data-n="${esc(n.id)}" aria-pressed="${attOf(k).includes(n.id)}">${pic(staffOf(n.staff).art)}${esc(n.title)}</button>`).join('') || '<p class="sub">찾는 노트가 없습니다.</p>'; };
  draw(); $('aFind').oninput = draw; f.onsubmit = e => e.preventDefault();
  $('aList').onclick = e => { const i = e.target.closest('[data-n]')?.dataset.n; if (!i) return; const c = ctxOf(k); c.att = attOf(k).includes(i) ? c.att.filter(x => x !== i) : [...attOf(k), i].slice(-4); local.set('ctx', S.ctx); draw(); paintCtx(); };
}

/* 직원 채용과 설정 */
const artPick = now => `<div class="f stack" style="gap:6px"><b>모습</b><div class="arts">${Object.keys(ART).map(a => `<button type="button" data-art="${a}" aria-pressed="${a === now}" aria-label="${a}">${pic(a)}</button>`).join('')}</div></div>`;
const roleForm = s => `<label class="f" for="rName">이름<input id="rName" maxlength="12" value="${esc(s.name)}"></label><label class="f" for="rJob">하는 일 한 줄<input id="rJob" maxlength="80" value="${esc(s.job)}"></label>${artPick(s.art)}<label class="f" for="rBrain">일하는 모델<select id="rBrain">${Object.entries(BRAIN).map(([k, b]) => `<option value="${k}"${k === brainOf(s) ? ' selected' : ''}>${b.label}</option>`).join('')}</select></label><p class="small">깊이 생각할수록 오래 걸리고 Claude 사용량을 더 씁니다.</p><label class="f" for="rPrompt">역할 노트<textarea id="rPrompt" rows="8" maxlength="4000">${esc(s.prompt)}</textarea></label><p class="small">역할 노트는 이 직원이 일할 때마다 읽는 지침입니다. 원하는 형식이나 꼭 지킬 점을 적어 보세요.</p><label class="f" for="rAuto">스스로 적기<select id="rAuto">${Object.entries(PERMIT).map(([k, t]) => `<option value="${k}"${k === permitOf(s) ? ' selected' : ''}>${t}</option>`).join('')}</select></label><p class="small">스스로 적은 노트도 언제든 고치거나 되돌릴 수 있습니다. 개인정보로 보이는 내용이 있으면 적지 않고 묻습니다.</p><div class="warn" id="rW" role="alert" hidden></div>`;
function arts(f, s) { f.querySelector('.arts').onclick = e => { const b = e.target.closest('[data-art]'); if (!b) return; s.art = b.dataset.art; for (const x of f.querySelectorAll('[data-art]')) x.setAttribute('aria-pressed', x === b); }; }
const readRole = s => ({ name: $('rName').value.trim(), job: $('rJob').value.trim(), prompt: $('rPrompt').value.trim(), art: s.art, brain: $('rBrain').value, auto: $('rAuto').value });

function hireDlg() {
  if (!ready()) return;
  const rest = [...STAFF.map(s => ({ ...s, ...box.staff.get(s.id), id: s.id })), ...rows('staff').filter(s => !STAFF.some(b => b.id === s.id))].filter(s => s.off);
  const eg = ['음악 활동과 노래 가사를 쉽게 바꿔 주는 직원', '통합학급 선생님께 보낼 협력 자료를 만드는 직원', '생활 기능(돈, 시계, 교통)을 가르칠 자료를 만드는 직원'];
  const f = openDlg(`<h2>새 직원 채용</h2><label class="f" for="hWant">어떤 일을 맡기고 싶으세요?<textarea id="hWant" rows="3" maxlength="1000" placeholder="예: ${eg[0]}"></textarea></label><div class="row">${eg.map(t => `<button type="button" class="chip" data-eg="${t}">${t}</button>`).join('')}</div><div class="warn" id="hW" role="alert" hidden></div><p id="hMsg" class="sub" role="status"></p><div class="row"><button class="main" id="hGo">역할 노트 만들기</button><button type="button" class="line" data-self>직접 쓰기</button>${CLOSE}</div>${rest.length ? `<h3>쉬고 있는 직원</h3><div class="row">${rest.map(s => `<button type="button" class="chip pickS" data-back="${esc(s.id)}">${pic(s.art)}${esc(s.name)} 다시 부르기</button>`).join('')}</div>` : ''}`);
  let ctl = null; keepText(f, hireDlg);
  const next = s => {
    const g = openDlg(`<h2>이렇게 채용할까요?</h2>${roleForm(s)}<div class="row"><button class="main">채용하기</button>${CLOSE}</div>`); arts(g, s); keepText(g, () => next(s));
    g.onsubmit = e => { e.preventDefault(); const r = readRole(s); if (!r.name || !r.job) return toast('이름과 하는 일을 적어 주세요.'); guard($('rW'), { name: r.name, job: r.job, prompt: r.prompt }, '이대로 채용하기', v => { Object.assign(r, v); const id = put('staff', { ...r, hi: s.hi || `안녕하세요, ${r.name} 직원입니다. 무엇을 도와드릴까요?`, ask: s.ask || [], at: Date.now() }, nid('h')); if (!id) return; closeDlg(); go('office'); openTalk('s/' + id); toast(`${r.name} 직원이 출근했습니다.`); }, { soft: true }); };
  };
  const free = () => Object.keys(ART).find(a => !team().some(s => s.art === a)) || 'cup';
  f.onclick = e => {
    const d = e.target.closest('button')?.dataset; if (!d) return;
    if (d.eg) { $('hWant').value = d.eg; $('hWant').focus(); }
    if ('self' in d) next({ name: '', job: '', prompt: '맡은 일: \n- ', art: free() });
    if (d.back) { const { off, ...x } = box.staff.get(d.back); put('staff', x, d.back); closeDlg(); openTalk('s/' + d.back); }
  };
  dlg.addEventListener('close', () => ctl?.abort(), { once: true });
  f.onsubmit = e => { e.preventDefault(); const want = $('hWant').value.trim(); if (!want) return $('hWant').focus(); if (!ctl) guard($('hW'), want, '이대로 만들기', make, { soft: true }); };
  const make = async want => {
    if (ctl) return;
    ctl = new AbortController(); $('hGo').disabled = true; $('hMsg').textContent = '역할을 정리하는 중입니다. 1분쯤 걸릴 수 있습니다.';
    try {
      const sample = await sampleP; if (!sample) throw { code: 'none' };
      const r = await sample(`한국 초등학교 특수교사가 쓰는 AI 교무실 앱에 새 직원을 더하려고 합니다. 교사가 원하는 직원: ${want}\n\n이미 있는 직원: ${team().map(s => `${s.name}(${s.job})`).join(', ')}\n\n기존 직원의 역할 노트 예시:\n${STAFF.find(s => s.id === 'plan').prompt}\n\n새 직원의 역할을 JSON 하나로만 답하세요. 다른 글은 쓰지 않습니다.\n{"name":"직원 이름, 하는 일을 나타내는 2~6글자","job":"하는 일 한 문장, 40자 안팎","hi":"교사에게 건네는 첫인사 한두 문장, 필요한 정보를 묻기","ask":["교사가 이 직원에게 할 만한 부탁 예시 3개"],"prompt":"역할 노트. '맡은 일: ...'로 시작하고 '- '로 시작하는 줄 5~7개. 자료의 순서와 형식, 특수교육에서 지킬 점, 하지 않을 일을 구체적으로","brain":"swift, even, careful, deep 중 하나. swift는 짧고 정해진 글, even은 보통 글쓰기, careful은 수와 정답이 맞아야 하는 자료, deep은 여러 조건을 따져 판단하는 일"}\n\n학생을 존중하고, 장애를 추측하거나 치료를 권하는 역할은 넣지 않습니다. 이모지를 쓰지 않습니다.`, { ...BRAIN.careful.opt, cache: false, signal: ctl.signal });
      const j = JSON.parse(r.text.slice(r.text.indexOf('{'), r.text.lastIndexOf('}') + 1)), str = (x, n) => String(x || '').slice(0, n);
      next({ name: str(j.name, 12), job: str(j.job, 80), hi: str(j.hi, 300), ask: (Array.isArray(j.ask) ? j.ask : []).slice(0, 3).map(x => str(x, 80)), prompt: str(j.prompt, 4000), brain: brainOf(j), art: free() });
    } catch (x) { if (x?.code === 'cancelled') return; ctl = null; if ($('hMsg')) { $('hMsg').textContent = x instanceof SyntaxError ? '역할을 정리하지 못했습니다. 조금 더 자세히 적어 다시 해 주세요.' : WHY[x?.code] || '연결이 고르지 않습니다. 다시 해 주세요.'; $('hGo').disabled = false; } }
  };
}
const noteRows = id => rows('notes').filter(n => n.staff === id).map(n => `<div class="item"><span>${esc(n.text)}</span><button type="button" class="line" data-rm="${esc(n.id)}">지우기</button></div>`).join('') || '<p class="sub">아직 적힌 것이 없습니다.</p>';
const noteAdd = id => `<div class="send"><input id="${id}" maxlength="300" aria-label="수첩에 적을 말" placeholder="예: 빈칸 문제는 한 장에 4개까지"><button type="button" class="line" data-add>적기</button></div>`;
function noteBook(el, id, input) {
  const add = () => { const t = $(input).value.trim(); if (!t) return $(input).focus(); if (risks(t).length) return toast(`${risks(t).join(', ')}(으)로 보이는 내용은 빼고 적어 주세요.`); guard(el.querySelector('.warn'), t, '이대로 적기', t => { if (put('notes', { staff: id, text: t, at: Date.now() })) { $(input).value = ''; el.querySelector('.nl').innerHTML = noteRows(id); } }); };
  el.innerHTML = noteAdd(input) + `<div class="warn" role="alert" hidden></div><div class="nl">${noteRows(id)}</div>`;
  el.onclick = e => { if ('add' in e.target.dataset) add(); if (e.target.dataset.rm) { drop('notes', e.target.dataset.rm, '수첩에서 지웠습니다.'); el.querySelector('.nl').innerHTML = noteRows(id); } };
  el.onkeydown = e => { if (e.key === 'Enter' && e.target.id === input && !e.isComposing) { e.preventDefault(); add(); } };
}
function staffDlg(id) {
  const s = { ...staffOf(id) }, f = openDlg(`<h2>${esc(s.name)} 직원 설정</h2><h3>이 직원의 수첩</h3><div id="sBook"></div><h3>역할과 권한</h3>${roleForm(s)}<div class="row"><button class="main">저장</button>${CLOSE}</div><div class="row"><button type="button" class="line" data-x="clear">대화 비우기</button>${s.base && box.staff.has(id) ? '<button type="button" class="line" data-x="reset">처음 역할로</button>' : ''}<button type="button" class="line" data-x="off">쉬게 하기</button></div>`);
  noteBook($('sBook'), id, 'sNote'); arts(f, s); keepText(f, () => staffDlg(id));
  f.onsubmit = e => { e.preventDefault(); const r = readRole(s); if (!r.name) return toast('이름을 적어 주세요.'); guard($('rW'), { name: r.name, job: r.job, prompt: r.prompt }, '이대로 저장', v => { if (put('staff', { ...(box.staff.get(id) || { at: Date.now() }), ...r, ...v }, id)) { closeDlg(); toast('역할을 저장했습니다. 다음 말부터 새 역할로 일합니다.'); } }, { soft: true }); };
  f.addEventListener('click', e => {
    const x = e.target.dataset.x; if (!x) return;
    if (runs.has('s/' + id) && x !== 'reset') return toast('일이 끝난 뒤에 해 주세요.');
    closeDlg();
    if (x === 'clear') drop('chats', id, '대화를 비웠습니다. 저장한 노트는 그대로 있습니다.');
    if (x === 'reset') drop('staff', id, '처음 역할로 돌렸습니다.');
    if (x === 'off') { const was = box.staff.get(id); if (put('staff', { ...(was || { at: Date.now() }), off: true }, id)) { const n = team()[0]; if (n) openTalk('s/' + n.id, false); toast(`${s.name} 직원이 쉽니다. 채용 창에서 다시 부를 수 있습니다.`, '되돌리기', () => { if (was) put('staff', was, id); else drop('staff', id); openTalk('s/' + id, false); }); } }
  });
}

/* ---------- 단톡방 ---------- */
const SETS = [['수업 한 차시 준비', ['lead', 'plan', 'sheet', 'aac', 'home']], ['현장학습 준비', ['lead', 'story', 'aac', 'home']], ['짧은 영상 만들기', ['lead', 'story', 'film']], ['어려운 모습 함께 살피기', ['support', 'story', 'plan']]];
function paintRooms() {
  $('rooms').innerHTML = rows('rooms').map(r => { const k = 'r/' + r.id, l = r.msgs?.at(-1); return `<article class="card"><h3>${esc(r.title)}</h3><div class="faces" aria-hidden="true">${crew(k).map(i => pic(staffOf(i).art)).join('')}</div><p class="small">${esc(crew(k).map(i => staffOf(i).name).join(', '))}</p><p class="sub">${runs.has(k) ? '직원들이 이야기하는 중입니다.' : unread.has(k) ? '새 답이 왔습니다.' : l ? day(l.at) + '에 마지막으로 이야기했습니다.' : '아직 나눈 이야기가 없습니다.'}</p><div class="row"><button type="button" class="line" data-r="${esc(k)}">들어가기</button></div></article>`; }).join('') || `<p class="sub">${mode === 'load' ? '불러오는 중입니다.' : '아직 단톡방이 없습니다. 교무부장과 활동 설계, 자료 제작 직원을 모으면 일을 나누어 수업 하나를 이어서 준비합니다.'}</p>`;
}
$('rooms').onclick = e => e.target.dataset.r && openTalk(e.target.dataset.r);
$('roomNew').onclick = () => roomDlg();
function roomDlg(id) {
  if (!ready()) return;
  const r = box.rooms.get(id); let on = r ? crew('r/' + id) : ['lead', 'plan', 'sheet', 'home'].filter(i => !staffOf(i).gone);
  const f = openDlg(`<h2>${r ? '방 설정' : '새 단톡방'}</h2><label class="f" for="rTitle">방 이름<input id="rTitle" maxlength="40" value="${esc(r?.title || '')}" placeholder="예: 3월 요리 수업"></label>${r ? '' : `<div class="row">${SETS.map(([t], i) => `<button type="button" class="chip" data-p="${i}">${t}</button>`).join('')}</div>`}<h3>함께할 직원</h3><p class="sub">누른 순서대로 답합니다. 교무부장을 맨 앞에 두면 일을 먼저 나누고, 맡은 직원만 답합니다. 다섯 명까지 고를 수 있습니다.</p><div class="row" id="rPick"></div><div class="row"><button class="main">${r ? '저장' : '방 만들기'}</button>${CLOSE}${r ? '<button type="button" class="line" data-x="del">방 지우기</button>' : ''}</div>`);
  const draw = () => { $('rPick').innerHTML = team().map(s => `<button type="button" class="chip pickS" data-s="${esc(s.id)}" aria-pressed="${on.includes(s.id)}">${pic(s.art)}${on.includes(s.id) ? on.indexOf(s.id) + 1 + '. ' : ''}${esc(s.name)}</button>`).join(''); };
  draw();
  f.onclick = e => {
    const d = e.target.closest('button')?.dataset; if (!d) return;
    if (d.p) { $('rTitle').value = SETS[d.p][0]; on = SETS[d.p][1].filter(i => !staffOf(i).gone); draw(); }
    if (d.s) { if (on.includes(d.s)) on = on.filter(x => x !== d.s); else if (on.length < 5) on = d.s === 'lead' ? ['lead', ...on] : [...on, d.s]; else toast('다섯 명까지 고를 수 있습니다.'); draw(); }
    if (d.x === 'del') { if (runs.has('r/' + id)) return toast('일이 끝난 뒤에 지워 주세요.'); closeDlg(); go('rooms'); openTalk('s/' + team()[0]?.id, false); drop('rooms', id, '단톡방을 지웠습니다. 저장한 노트는 그대로 있습니다.'); }
  };
  f.onsubmit = e => {
    e.preventDefault(); if (on.length < 2) return toast('직원을 두 명 이상 골라 주세요.');
    const n = put('rooms', { ...(r ? box.rooms.get(id) : { at: Date.now(), msgs: [] }), title: veil($('rTitle').value.trim()) || on.map(i => staffOf(i).name).join(', '), staff: on, up: Date.now() }, id); if (!n) return;
    if (r) ctxOf('r/' + n).say = null;
    closeDlg(); openTalk('r/' + n);
  };
}

/* ---------- 지식그물 ---------- */
// 등록한 실제 이름으로 찾으면 그 학생을 고른 노트와 별칭이 든 노트를 보여 준다
function hits(n, q) {
  if (!q) return true; if (q[0] === '#') return (n.tags || []).some(t => norm(t) === q.slice(1));
  const all = norm([n.title, n.text, ...(n.tags || []), ...(n.kids || []).map(i => box.students.get(i)?.alias)].join(' ')); if (all.includes(q)) return true; if (q.length < 2) return false;
  return Object.entries(reg).some(([i, x]) => { const a = norm(box.students.get(i)?.alias); if (!a || ![x.n, ...x.c].some(c => norm(c).startsWith(q) || q === norm(c) + '이')) return false; if (n.kids?.includes(i)) return true; for (let at = all.indexOf(a); at >= 0; at = all.indexOf(a, at + 1)) if (!/[a-z\d]/.test(all[at + a.length] || '')) return true; return false; });
}
function found() { const q = norm($('find').value); return rows('saved').filter(n => hits(n, q)); }
function paintNet() {
  if (S.view !== 'net') return;
  const list = found(); if (!$('find').value.trim()) list.sort((a, b) => isHub(b) - isHub(a));
  $('list').innerHTML = list.map(n => `<button type="button" data-n="${esc(n.id)}" aria-current="${S.note === n.id}">${esc(n.title)}<small>${isHub(n) ? '목차' : `${n.kind === 'mem' ? '기억, ' : ''}${esc(staffOf(n.staff).name)}, ${day(n.up || n.at)}`}</small></button>`).join('') || `<p class="sub">${mode === 'load' ? '불러오는 중입니다.' : box.saved.size ? '찾는 노트가 없습니다.' : '아직 노트가 없습니다.'}</p>`;
  if (rows('saved').some(n => n.demo)) $('list').insertAdjacentHTML('beforeend', '<button type="button" class="wl" data-undemo style="min-height:44px">예시 자료 지우기</button>');
  for (const b of $('webTop').children) b.setAttribute('aria-pressed', S.show[b.dataset.t]);
  $('webNone').hidden = mode === 'load' || box.saved.size > 0;
  const read = S.note || S.edit; $('web').hidden = !!read; $('reader').hidden = !read;
  Net.build(); Net.filter($('find').value.trim() ? list.map(n => n.id) : null);
  if (!S.edit) paintReader();
}
$('find').oninput = () => { if (!S.edit) S.note = null; paintNet(); };
$('list').onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('undemo' in b.dataset) { const d = rows('saved').filter(n => n.demo); d.forEach(n => drop('saved', n.id)); S.note = null; paintNet(); return toast('예시 자료를 지웠습니다.'); } openNote(b.dataset.n); };
$('webTop').onclick = e => { const t = e.target.dataset.t; if (t) { S.show[t] = !S.show[t]; paintNet(); } };
$('webZoom').onclick = e => { const z = e.target.dataset.z; if (z) +z ? Net.zoom(+z) : Net.fit(); };
$('demo').onclick = () => {
  if (!ready()) return; const now = Date.now();
  SAMPLES.forEach(({ pics, ...s }, i) => put('saved', { ...s, ...(pics && { pics: Object.fromEntries(pages(s.text, s.title).list.map((x, n) => [picKey(x), pics[n]])) }), kids: [], at: now - i, up: now - i, demo: true }));
  setTimeout(Net.fit, 60); toast(`예시 자료 ${SAMPLES.length}개를 넣었습니다. 점을 눌러 열어 보세요.`);
};
const editing = () => S.edit && (S.edit.title || S.edit.text) && S.edit.dirty;
function openNote(id) {
  if (editing() && id !== S.edit.id) return toast('고치던 노트가 있습니다. 먼저 저장하거나 취소해 주세요.');
  S.edit = null; S.note = id; if (dlg.open) closeDlg(); go('net'); $('reader').scrollTop = 0;
}
function paintReader() {
  const n = S.note && box.saved.get(S.note), el = $('reader'); if (!n) { if (S.note && mode !== 'load') { S.note = null; $('web').hidden = false; el.hidden = true; } return; }
  const s = staffOf(n.staff), me = norm(cleanTitle(n.title)), out = linksIn(n.text).map(norm);
  const back = rows('saved').filter(x => x.id !== S.note && linksIn(x.text).some(t => norm(cleanTitle(t)) === me));
  const near = related(n.title + ' ' + (n.tags || []).join(' ') + ' ' + n.text.slice(0, 400), 4, [S.note, ...back.map(x => x.id), ...rows('saved').filter(x => out.includes(norm(cleanTitle(x.title)))).map(x => x.id)]);
  el.innerHTML = `<div class="row"><button type="button" class="line" data-a="web">그물로 돌아가기</button></div><h2>${esc(n.title)}</h2><div class="row small"><span class="tab">${KIND[n.kind] || '자료'}</span>${esc(s.name)} 직원, ${day(n.at)}${(n.kids || []).map(i => box.students.get(i)).filter(Boolean).map(c => ', ' + esc(c.alias)).join('')} ${(n.tags || []).map(t => `<button type="button" class="wl" data-tag="${esc(t)}">#${esc(t)}</button>`).join('')}</div>
    ${n.sum ? `<p class="sub">${esc(n.sum)}</p>` : ''}<div class="row">${useKind(n) ? `<button type="button" class="main" data-a="show">수업 화면으로 열기</button><button type="button" class="line" data-a="film">${USE[useKind(n)][1]}</button>` : ''}<button type="button" class="line" data-a="edit">고치기</button><button type="button" class="line" data-a="copy">복사</button><button type="button" class="line" data-a="print">인쇄</button>${tts ? '<button type="button" class="line" data-a="read">소리로 듣기</button>' : ''}<button type="button" class="line" data-a="del">지우기</button></div><div id="rBody"></div>${n.prev ? `<details><summary>${day(n.prev.up)}에 쓴 바뀌기 전 글</summary><div id="rPrev"></div><div class="row"><button type="button" class="line" data-a="back">이 글로 되돌리기</button></div></details>` : ''}
    <label class="f" for="rTo" style="max-width:420px">이 노트로 이어서 부탁하기<select id="rTo"><option value="">직원을 고르세요</option>${team().map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select></label>
    ${useHtml({ ...n, id: S.note })}${back.length ? `<div><h3>이 노트를 가리키는 노트</h3>${back.map(x => `<div class="item"><button type="button" class="wl" data-n="${esc(x.id)}">${esc(x.title)}</button></div>`).join('')}</div>` : ''}${near.length ? `<div><h3>비슷한 노트</h3>${near.map(x => `<div class="item"><span><button type="button" class="wl" data-n="${esc(x.id)}">${esc(x.title)}</button></span><button type="button" class="line" data-tie="${esc(x.id)}">선으로 잇기</button></div>`).join('')}</div>` : ''}`;
  $('rBody').append(md(isHub(n) ? n.text.split('\n').filter(l => !/^\s*- \[\[/.test(l) || linksIn(l).every(byTitle)).join('\n') : n.text)); if (n.prev) $('rPrev').append(md(n.prev.text));
  $('rTo').onchange = e => { const i = e.target.value; if (!i) return; const c = ctxOf('s/' + i); if (!c.att.includes(S.note)) c.att = [...attOf('s/' + i), S.note].slice(-4); local.set('ctx', S.ctx); openTalk('s/' + i); toast(`${staffOf(i).name} 직원에게 노트를 붙였습니다. 부탁할 말을 적어 주세요.`); };
}
$('reader').onclick = e => {
  const d = e.target.closest('button')?.dataset; if (!d) return; const n = S.note && box.saved.get(S.note);
  if (d.n) return openNote(d.n);
  if (d.tag) { S.note = null; $('find').value = '#' + d.tag; return paintNet(); }
  if (d.tie) { const x = { ...n, text: addLinks(n.text, [box.saved.get(d.tie).title]), up: Date.now() }; put('saved', x, S.note); fileNote({ ...x, id: S.note }); return toast('두 노트를 이었습니다.'); }
  if (d.a === 'film') return openKind(S.note); if (d.a === 'show') return openShow([S.note]);
  if (d.elog) return editLog(d.elog); if (d.a === 'log') return logDlg({ topic: n.title, notes: [S.note] });
  if (d.a === 'back') { const x = withPrev({ ...n, text: n.prev.text, h: '', up: Date.now() }, n); put('saved', x, S.note); fileNote({ ...x, id: S.note }); return toast('바뀌기 전 글로 되돌렸습니다.'); }
  if (d.a === 'web') { S.note = null; paintNet(); }
  if (d.a === 'edit') editNote({ id: S.note, title: n.title, text: n.text, tags: (n.tags || []).join(' '), kids: n.kids || [], sum: n.sum || '', hub: (hubOf(n)?.title || '').replace(/ 목차$/, ''), kind: n.kind || 'doc' });
  if (d.a === 'copy') copyDoc(n.text); if (d.a === 'print') printOut(n.title, n.text); if (d.a === 'read') readOut(n.text, e.target);
  if (d.a === 'del') { const id = S.note; S.note = null; drop('saved', id, pref().on && desk ? '노트를 지웠습니다. 폴더의 파일은 그대로 있습니다.' : '노트를 지웠습니다.'); }
};
$('imp').onclick = importDlg;
$('noteNew').onclick = () => { if (editing()) return toast('고치던 노트가 있습니다. 먼저 저장하거나 취소해 주세요.'); editNote({ title: '', text: '', tags: '', kids: [] }); };
function editNote(d, again) {
  if (!again && !ready()) return;
  S.edit = d; go('net'); const kids = rows('students').reverse();
  $('reader').innerHTML = `<form class="stack" id="eForm"><label class="f" for="eT">제목<input id="eT" class="tl" maxlength="70" value="${esc(d.title)}"></label><label class="f" for="eB">내용<textarea id="eB" rows="16" maxlength="60000">${esc(d.text)}</textarea></label><p class="small">[[노트 제목]]이라고 쓰면 그 노트와 선으로 이어집니다. ### 뒤에 쓰면 작은 제목, **굵게**라고 쓰면 굵은 글씨가 됩니다.</p><label class="f" for="eG">태그<input id="eG" value="${esc(d.tags)}" placeholder="예: 과학 물"></label>${d.kind === 'hub' ? '' : `<label class="f" for="eH">목차에 넣을 주제<input id="eH" maxlength="30" list="eHs" value="${esc(d.hub || '')}" placeholder="예: 과학 수업"></label><datalist id="eHs">${rows('saved').filter(isHub).map(h => `<option value="${esc(h.title.replace(/ 목차$/, ''))}">`).join('')}</datalist><label class="f" for="eS">요약 한 문장<input id="eS" maxlength="120" value="${esc(d.sum || '')}" placeholder="직원은 목차에서 이 문장을 보고 노트를 고릅니다"></label>`}${kids.length ? `<div class="row" id="eK"><span class="small">학생</span>${kids.map(c => `<button type="button" class="chip" data-k="${esc(c.id)}" aria-pressed="${d.kids.includes(c.id)}">${esc(c.alias)}</button>`).join('')}</div>` : ''}<div class="warn" id="eR" role="alert" hidden></div><div class="row"><button class="main">저장</button><button type="button" class="line" id="eX">취소</button></div></form>`;
  const f = $('eForm'); f.oninput = () => Object.assign(S.edit, { title: $('eT').value, text: $('eB').value, tags: $('eG').value, sum: $('eS')?.value, hub: $('eH')?.value, dirty: true });
  if ($('eK')) $('eK').onclick = e => { const i = e.target.dataset.k; if (!i) return; const on = !d.kids.includes(i); d.kids = on ? [...d.kids, i] : d.kids.filter(x => x !== i); d.dirty = true; e.target.setAttribute('aria-pressed', on); };
  $('eX').onclick = () => { S.edit = null; paintNet(); };
  f.onsubmit = e => { e.preventDefault(); if (!$('eT').value.trim()) { toast('제목을 적어 주세요.'); return $('eT').focus(); } guard($('eR'), Object.fromEntries(['eT', 'eB', 'eG', 'eS', 'eH'].filter($).map(i => [i, $(i).value])), '이대로 저장', v => { for (const i in v) $(i).value = v[i]; saveEdit(); }); };
  (d.title ? $('eB') : $('eT')).focus();
}
async function saveEdit() {
  const d = S.edit, now = Date.now(), was = d.id && box.saved.get(d.id), title = uniq($('eT').value, d.id);
  let n = { ...(was || { staff: S.talk.startsWith('s/') ? S.talk.slice(2) : 'plan', at: now }), title, text: $('eB').value.trim(), tags: cleanTags($('eG').value.split(/[\s,]+/)), kids: d.kids, up: now }; delete n.demo;
  const topic = $('eH')?.value.trim() || ''; if ($('eS')) n.sum = $('eS').value.trim(); n = withPrev(n, was);
  S.edit = null; const id = put('saved', n, d.id); if (!id) return; S.note = id; paintNet();
  // 제목이 바뀌면 이 노트를 가리키던 링크도 함께 바꾼다
  if (was && was.title !== title) for (const x of rows('saved')) if (x.id !== id && linksIn(x.text).some(t => norm(t) === norm(was.title))) { const { id: xi, ...y } = x; y.text = x.text.replace(/\[\[([^\]|#]+)([^\]]*)\]\]/g, (m, t, r) => norm(t) === norm(was.title) ? `[[${title}${r}]]` : m); put('saved', y, xi); if (!y.demo) fileNote({ ...y, id: xi }); }
  if (!isHub(n)) { const h = hubOf(n), now2 = h?.title.replace(/ 목차$/, ''); if (h && topic !== now2) { const { id: hi, demo, ...y } = h; y.text = y.text.split('\n').filter(l => !(/^\s*-/.test(l) && linksIn(l).some(t => norm(t) === norm(title)))).join('\n'); put('saved', y, hi); fileNote({ ...y, id: hi }); } fileUnder(topic, n); }
  const filed = await fileNote({ ...n, id }, was?.title); toast('노트를 저장했습니다.' + (filed ? ' 폴더에도 넣었습니다.' : ''));
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-wl]')?.dataset.wl; if (!t) return; const n = byTitle(t);
  if (n) openNote(n.id); else toast('아직 없는 노트입니다.', '새로 쓰기', () => { if (dlg.open) closeDlg(); if (editing()) return toast('고치던 노트가 있습니다. 먼저 저장하거나 취소해 주세요.'); editNote({ title: cleanTitle(t), text: '', tags: '', kids: [] }); });
});

$('wordsB').onclick = wordsDlg;

/* ---------- 학생 카드 ---------- */
function paintCards() {
  $('cards').innerHTML = rows('students').reverse().map(s => `<article class="card"><h3>${esc(s.alias)}</h3><p class="small">${reg[s.id] ? '이름 등록됨' : '등록한 이름 없음'}</p><dl>${CARD.map(([i, n]) => s[i] ? `<div><dt>${n}</dt><dd>${esc(s[i])}</dd></div>` : '').join('')}</dl>${goalLines(s.id)}${kidLogs(s.id)}${ownLine(s.id)}${viewLine(s.id) ? `<p class="small">수업 화면: ${esc(viewLine(s.id))}</p>` : ''}<div class="row">${goalBtn(s.id)}${logBtn(s.id)}${suBtn(s.id)}<button type="button" class="line" data-fit="${esc(s.id)}">화면 맞추기</button><button type="button" class="line" data-ed="${esc(s.id)}">고치기</button><button type="button" class="line" data-rm="${esc(s.id)}">지우기</button></div></article>`).join('') || `<p class="sub">${mode === 'load' ? '불러오는 중입니다.' : '아직 학생 카드가 없습니다. 자주 자료를 만드는 학생부터 한 장 만들어 보세요.'}</p>`;
  if (logsOf('all').length) $('cards').insertAdjacentHTML('beforeend', `<article class="card"><h3>반 전체</h3>${kidLogs('all')}<div class="row">${logBtn('all')}</div></article>`);
  paintLogSet();
}
$('cardNew').onclick = () => cardDlg();
$('cards').onclick = e => { const { ed, rm, log, fit: f, goal, sup } = e.target.dataset; if (goal) goalDlg(goal); if (sup) suEdit(sup); if (f) viewDlg(f); if (ed) cardDlg(ed); if (rm) dropKid(rm); if (log && ready()) kidDlg(log); };
function cardDlg(id) {
  if (!ready()) return;
  const k = box.students.get(id) || {}, name = freeAlias(rows('students').map(s => s.alias));
  const f = openDlg(`<h2>학생 카드</h2><label class="f" for="cAlias">별칭<input id="cAlias" maxlength="20" value="${esc(k.alias || name)}"></label><label class="f" for="cName">실제 이름 (이 컴퓨터에만 저장)<input id="cName" maxlength="40" autocomplete="off" spellcheck="false" value="${esc(reg[id]?.n)}" placeholder="적어 두면 글에 쓴 이름을 별칭으로 바꿉니다"></label>${CARD.map(([i, n, p]) => `<label class="f" for="c-${i}">${n}<input id="c-${i}" maxlength="200" value="${esc(k[i])}" placeholder="${p}"></label>`).join('')}<div class="warn" id="cRisk" role="alert" hidden></div><div class="row"><button class="main">저장</button>${CLOSE}</div>`); keepText(f, () => cardDlg(id));
  f.onsubmit = e => {
    e.preventDefault(); const me = id || nid('x'), real = nf($('cName').value).trim().replace(/\s+/g, ' '), was = reg[me]; if (real && keyOf(real).length < 2) { toast('이름은 두 글자 이상 적어 주세요.'); return $('cName').focus(); }
    const d = { alias: nf($('cAlias').value).trim() || name }; for (const [i] of CARD) d[i] = $('c-' + i).value.trim();
    // 지금 적은 이름도 함께 찾는다. 별칭에 이름이 들어 있으면 다른 별칭으로 바꾼다
    const { [me]: _, ...rest } = reg, mine = real && (was?.n === real ? was : { n: real, c: [givenOf(real)].filter(Boolean) }), next = real ? { ...rest, [me]: mine } : rest, over = Object.fromEntries(Object.entries(next).map(([i, x]) => [i, { ...x, a: i === me ? d.alias : box.students.get(i)?.alias }]));
    if (scan(d.alias, over).length) { d.alias = real && k.alias && !scan(nf(k.alias), over).length ? k.alias : freeAlias(rows('students').filter(s => s.id !== me).map(s => s.alias)); if (over[me]) over[me].a = d.alias; }
    guard($('cRisk'), d, '이대로 저장', v => {
      if (!put('students', { ...box.students.get(me), ...v, at: k.at || Date.now() }, me)) return; const kept = setReg(next); keepAlso(); closeDlg(); const left = JSON.stringify(was) !== JSON.stringify(next[me]) && oldOnes().length;
      toast(!kept ? NOSAVE : left ? '학생 카드를 저장했습니다. 전에 저장한 글에도 이 이름이 있습니다.' : '학생 카드를 저장했습니다. 대화할 때 골라 주세요.', kept && left ? '살펴보기' : '', namesDlg);
    }, { over });
  };
}

/* ---------- 목록이 바뀔 때 ---------- */
paint = k => {
  if (k === 'students') { shotBy = null; paintCards(); paintWall(); paintCtx(); paintNet(); paintClass(); }
  if (S.live?.wait && mode !== 'load') paintShow(false);
  if (k === 'saved') { paintWall(); paintDesks(); paintCtx(); paintLog(); paintNet(); paintClass(); }
  if (k === 'pics' || k === 'sets' || k === 'clips') paintClass();
  if (k === 'logs') { paintCards(); paintCtx(); paintNet(); }
  if (k === 'news') nwPaint(); if (k === 'terms' || k === 'logs') tePaint();
  tidyNames(); tidyFaces(); tidyClips(); nudge();
  if (logBack && mode !== 'load') { const x = logBack; logBack = null; logDlg(x); }
  if (k === 'staff') { if (!isRoom(S.talk) && staffOf(S.talk.slice(2)).gone && mode !== 'load') S.talk = 's/' + (team()[0]?.id || 'plan'); paintWall(); paintDesks(); paintHead(); paintCtx(); paintLog(); paintRooms(); paintNet(); }
  if (k === 'chats') paintTalk(S.talk);
  if (k === 'rooms') { if (isRoom(S.talk) && mode !== 'load' && !talkDoc(S.talk)) S.talk = 's/' + (team()[0]?.id || 'plan'); paintRooms(); paintHead(); paintCtx(); paintTalk(S.talk); }
  if (k === 'notes') { paintLog(); if (!$('allNotes').contains(document.activeElement)) noteBook($('allNotes'), 'all', 'allNote'); }
  if (k === 'prefs') { paintSet(); paintClass(); paintLogSet(); paintCtx(); paintBackup(); }
};
document.addEventListener('visibilitychange', () => { if (!document.hidden) paintTalk(S.talk); });
addEventListener('resize', () => { if (seeing(S.talk) && unread.has(S.talk)) paintTalk(S.talk); });

/* ---------- 시작 ---------- */
function start(d) {
  const draft = d?.S?.edit;
  if (d?.S) Object.assign(S, d.S, { edit: null });
  else { S.ctx = local.get('ctx', {}); const k = local.get('talk', ''); if (/^[sr]\/./.test(k)) S.talk = k; }
  go(S.view); for (const k in box) paint(k);
  if (draft) editNote(draft, true); // 앱이 새 판으로 바뀌어도 쓰던 노트를 이어서
  openTalk(S.talk, false); openStore(); openDesk(); loadShots(); loadClips();
  if (S.log?.dirty) logBack = S.log; S.log = null;
  if (S.live) { if (S.live.tale) S.live.tale.busy = null; for (const k of ['guess', 'check']) if (S.live[k]) S.live[k].busy = false; plHalt(); S.live.auto = false; if (S.live.clip?.st === 'play') S.live.clip.st = 'held'; showOn(false); } // 수업 가운데 앱이 새 판으로 바뀌어도 보던 화면으로
}
window.claude?.hot?.snapshot?.(() => ({ S: JSON.parse(JSON.stringify(S)) }));
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
