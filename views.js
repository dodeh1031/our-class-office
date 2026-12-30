// 학생별 맞춤 화면. 학생 카드 문서에 view로 넣는다: { pick, pace, gap, cells, size, voice, face }. 반 전체와 같은 것은 넣지 않는다
// Claude에게는 보내지 않는다 (부탁글은 CARD에 적힌 칸만 쓴다)
const VIEW = {
  pick: [['', '손으로 누르기'], ['scan', '차례로 켜지면 누르기 (스위치)']],
  pace: [['1.5', '1.5초'], ['', '2.5초'], ['4', '4초'], ['6', '6초']],
  gap: [['', '반 전체와 같게'], ['0.5', '보통 (0.5초)'], ['1', '길게 (1초)'], ['2', '아주 길게 (2초)']],
  cells: [['', '모두'], ['6', '6칸씩'], ['4', '4칸씩'], ['2', '2칸씩']],
  size: [['', '보통'], ['big', '크게'], ['huge', '아주 크게']],
  many: [['2', '2개'], ['', '3개'], ['4', '4개']],
  voice: [['', '반 전체와 같게'], ['claude', 'Claude 목소리'], ['pc', '컴퓨터 목소리'], ['off', '소리 끄기']]
};
const FACES = ['고양이', '공룡', '로봇', '토끼', 'ball', 'cup', 'clock', 'palette', 'bell', 'book', 'pencil', 'bubble'], MAXWHO = 8;
const faceHtml = f => Object.hasOwn(BASE, f) ? img(BASE[f]) : pic(f), turnFace = id => cls().faces && facePhoto(id) ? img(facePhoto(id)) : faceHtml(faceOf(id)); // 사진이 있으면 사진이 먼저다
// 저장된 값 가운데 아는 것만 쓴다
const viewRaw = id => { const v = box.students.get(id)?.view || {}, o = {}; for (const k in VIEW) o[k] = VIEW[k].some(([x]) => x === v[k]) ? v[k] : ''; o.face = FACES.includes(v.face) ? v.face : ''; return o; };
const viewOf = id => { const c = cls(), v = viewRaw(id); return { scan: v.pick === 'scan', pace: +v.pace || 2.5, gap: Math.min(2, +(v.gap || c.gap) || 0.5), cells: +v.cells || 0, many: +v.many || 3, size: v.size, voice: v.voice || c.voice }; };
const nowView = () => viewOf(S.live?.kid);
// 그림을 고르지 않은 학생에게는 다른 학생과 겹치지 않는 그림을 차례로 준다
function faceOf(id) {
  const kids = rows('students').reverse().map(s => s.id), used = new Set(kids.map(i => viewRaw(i).face)), own = viewRaw(id).face; if (own) return own;
  const free = FACES.filter(f => !used.has(f)), n = kids.filter(i => !viewRaw(i).face).indexOf(id); return (free.length ? free : FACES)[Math.max(0, n) % (free.length || FACES.length)];
}
function viewLine(id) {
  const v = viewRaw(id), t = k => VIEW[k].find(([x]) => x === v[k])[1];
  return [v.pick && `차례로 켜지면 누르기 (${t('pace')})`, v.cells && t('cells'), v.many && `놀이에서 ${t('many')} 중에 고르기`, v.size && `글씨 ${t('size')}`, v.gap && `쉬는 시간 ${v.gap}초`, v.voice && t('voice')].filter(Boolean).join(', ');
}

/* ---------- 함께 쓰는 학생 ---------- */
const todays = () => (cls().who || []).filter(i => box.students.has(i)).slice(0, MAXWHO);
function paintWho() {
  const kids = rows('students').reverse(), on = todays(), el = $('clsWho'), had = el.contains(document.activeElement) && JSON.stringify(document.activeElement.dataset); // 다시 그려도 누르던 단추에 머문다
  el.hidden = mode === 'load'; if (el.hidden) return;
  // 수업을 막 끝낸 큰 화면은 학생들도 본다. 누가 어떤 지원을 받는지 보이지 않게 접어 둔다
  if (S.whoShut && kids.length) { el.innerHTML = `<div class="row"><h3>함께 쓰는 학생${on.length ? ` ${on.length}명` : ''}</h3><button type="button" class="line" data-unfold>펼치기</button></div>`; return; }
  el.innerHTML = '<h3>함께 쓰는 학생</h3>' + (!kids.length ? '<p class="sub">학생 카드를 만들면 학생마다 누르는 방법, 칸 수, 글씨 크기를 맞출 수 있습니다.</p><div class="row"><button type="button" class="line" data-newkid>학생 카드 만들기</button></div>' :
    `<p class="sub">${!on.length ? '학생을 고르면 그 학생에게 맞춘 화면으로 엽니다. 고르지 않으면 반 전체 설정으로 엽니다.' : on.length === 1 ? '이 학생에게 맞춘 화면으로 엽니다.' : '수업 화면에서 누구 차례인지 누르면 그 학생에게 맞춘 화면으로 바뀝니다.'}</p><div class="row">${kids.map(s => `<button type="button" class="chip" data-who="${esc(s.id)}" aria-pressed="${on.includes(s.id)}">${esc(s.alias)}</button>`).join('')}</div>${on.map(i => `<div class="item"><span><b>${esc(box.students.get(i).alias)}</b><br><span class="small">${esc(viewLine(i) || '반 전체 설정과 같습니다.')}</span></span>${facePhoto(i) ? img(facePhoto(i)) : ''}<button type="button" class="line" data-shot="${esc(i)}">${facePhoto(i) ? '차례 사진 바꾸기' : '차례 사진 넣기'}</button><button type="button" class="line" data-fit="${esc(i)}">화면 맞추기</button></div>`).join('')}`);
  if (had) [...el.querySelectorAll('button')].find(b => JSON.stringify(b.dataset) === had)?.focus({ preventScroll: true });
}
$('clsWho').onclick = e => {
  const { who, fit: f, shot, newkid, unfold } = e.target.dataset; if (shot) return shotDlg({ kid: shot, name: box.students.get(shot)?.alias || '' }, closeDlg); if (unfold != null) { S.whoShut = false; paintWho(); return $('clsWho').querySelector('button')?.focus(); } if (f) return viewDlg(f); if (newkid != null) { go('students'); return cardDlg(); } if (!who || !ready()) return;
  const on = todays(), has = on.includes(who); if (!has && on.length >= MAXWHO) return toast(`한 수업에 ${MAXWHO}명까지 고를 수 있습니다.`);
  setCls({ who: has ? on.filter(i => i !== who) : [...on, who] });
};

/* ---------- 맞추기 창 ---------- */
let demoT = 0;
function viewDlg(id, kept) {
  const kid = box.students.get(id); if (!kid || !ready()) return;
  const d = kept || viewRaw(id), first = JSON.stringify(viewRaw(id)), face = facePhoto(id), sel = (k, label) => `<label class="f" for="v-${k}">${label}<select id="v-${k}">${VIEW[k].map(([x, t]) => `<option value="${x}"${x === d[k] ? ' selected' : ''}>${t}${k === 'gap' && !x ? ` (${+cls().gap || 0.5}초)` : ''}</option>`).join('')}</select></label>`;
  const demo = usable().sort((a, b) => (b[1] === 'board') - (a[1] === 'board'))[0]?.[0].id;
  const f = openDlg(`<h2>${esc(kid.alias)} 화면 맞추기</h2><p class="sub">이 학생 차례일 때만 이렇게 바뀝니다. 이 설정은 Claude에게 보내지 않습니다.</p>
    <div><p class="small">미리 보기</p><div id="vPre" aria-hidden="true"></div></div>
    <div class="vgrid">${sel('pick', '고르는 방법')}${sel('pace', '한 칸이 켜져 있는 시간')}${sel('gap', '한 번 누른 뒤 쉬는 시간')}${sel('cells', '의사소통판과 일과표에서 한 화면에 보이는 칸')}${sel('many', '놀이와 돌아보기에서 고르는 그림 수')}${sel('size', '글씨')}${sel('voice', '목소리')}</div>
    <p class="small" id="vHint"></p>
    <div class="f stack" style="gap:6px"><b>차례를 고를 때 나오는 그림</b><div class="row">${face ? `<span class="facep">${img(face)}</span>` : ''}<button type="button" class="line" data-shot>${face ? '차례 사진 바꾸기' : '차례 사진 넣기'}</button></div>${face ? '<p class="small">사진이 먼저 나옵니다. 사진을 빼거나 다른 기기에서 열면 아래에서 고른 그림이 나옵니다.</p>' : ''}<div class="arts">${FACES.map((x, i) => `<button type="button" data-face="${x}" aria-pressed="${x === (d.face || faceOf(id))}" aria-label="${i + 1}번 그림">${faceHtml(x)}</button>`).join('')}</div></div>
    <div class="row"><button class="main">저장</button>${demo ? '<button type="button" class="line" data-try>저장하고 수업 화면에서 해 보기</button>' : ''}${CLOSE}</div>`, 'wide');
  let at = 0;
  const draw = () => {
    const n = Math.min(+d.cells || 6, 6), words = ['더', '그만', '도와줘', '물', '네', '아니'].slice(0, n); f.querySelector('label[for=v-pace]').hidden = d.pick !== 'scan';
    $('vPre').dataset.size = d.size; $('vPre').innerHTML = `<div class="board" style="--c:${n === 6 ? 3 : 2}">${words.map((w, i) => `<span class="sym${d.pick === 'scan' && i === at % n ? ' lit' : ''}">${symCell({ w })}</span>`).join('')}</div>`;
    $('vHint').textContent = d.pick === 'scan' ? '칸이 하나씩 켜질 때 화면 아무 데나 누르거나 스위치를 누르면 그 칸이 골라집니다. 스위치가 스페이스, Enter, 마우스 누르기 가운데 하나로 연결되어 있으면 됩니다. 칸이 많으면 오래 기다리므로 4칸씩을 권합니다.' : d.cells ? '나머지 칸은 ‘다른 그림 보기’를 누르면 나옵니다. 칸의 자리는 늘 같습니다.' : '';
  };
  const run = () => { clearTimeout(demoT); demoT = setTimeout(() => { if (!f.isConnected) return; at++; if (d.pick === 'scan') draw(); run(); }, (+d.pace || 2.5) * 1000); };
  const save = () => { const view = Object.fromEntries(Object.entries(d).filter(([, x]) => x)), { view: _, ...rest } = box.students.get(id) || kid; return put('students', { ...rest, ...(Object.keys(view).length && { view }) }, id); };
  f.onchange = e => { const k = e.target.id.slice(2); if (!(k in VIEW)) return; d[k] = e.target.value; at = 0; draw(); run(); };
  f.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.face) { d.face = b.dataset.face; for (const x of f.querySelectorAll('[data-face]')) x.setAttribute('aria-pressed', x === b); }
    if ('shot' in b.dataset) return shotDlg({ kid: id, name: kid.alias, dirty: () => JSON.stringify(d) !== first }, () => viewDlg(id, d));
    if ('try' in b.dataset && save()) { closeDlg(); openShow([demo], [id], true); }
  };
  f.onsubmit = e => { e.preventDefault(); if (save()) { closeDlg(); toast(`${kid.alias} 화면을 저장했습니다.`); } };
  keepText(f, () => viewDlg(id, d), () => JSON.stringify(d) !== first); draw(); run();
}

/* ---------- 차례 고르기 ---------- */
const turnView = () => `<div class="tiles">${(S.live.turn === 'rest' ? calmKids() : S.live.who.filter(i => box.students.has(i))).map(i => `<button type="button" class="tile" data-kid="${esc(i)}">${turnFace(i)}<b>${esc(seen(box.students.get(i).alias))}${lookDone(i) ? ' <i class="ok" aria-label="돌아보기 마침">✓</i>' : oxDone(i) || acDone(i) ? ' <i class="ok" aria-label="답함">✓</i>' : ''}${calmTag(i)}</b></button>`).join('')}</div>`;
const turnBtn = () => (S.live.who?.length > 1 && box.students.has(S.live.kid)) ? `<button type="button" class="line turn" data-s="turn">${turnFace(S.live.kid)}<span>${esc(seen(box.students.get(S.live.kid).alias))} 차례</span></button>` : '';
function takeTurn(id) { const L = S.live, rest = L.turn === 'rest'; stopAuto(); hush(); Object.assign(L, { kid: id, turn: false, strip: [], page: 0, model: false }); L.skPick = ''; const k = L.item ? itemKind(L.item) : '', g = k === 'game' && L.game; if (g && !g.right) deal(g); if (k === 'ox') oxTurn(id); if (k === 'check') ckTurn(); if (k === 'act') acTurn(); if (rest && !calmNow()) return calmStart(); paintShow(false); tell(`${box.students.get(id)?.alias || ''} 차례예요${calmNow() ? `. ${calmSay(calmNow())}` : skIs() ? `. ${skSay()}` : g && !g.right ? `. ${askText(g)}` : shown() === 'first' ? `. ${planSay()}` : shown() === 'look' ? `. ${lookSay()}` : shown() === 'day' ? `. ${ttSay()}` : shown() === 'guess' ? `. ${gsSay()}` : shown() === 'check' ? `. ${ckSay()}` : shown() === 'pal' ? `. ${plSay()}` : shown() === 'ox' ? `. ${oxSay()}` : shown() === 'act' ? `. ${acSay()}` : shown() === 'clip' ? `. ${clSay()}` : ''}`); } // 문제를 풀던 가운데 바뀌면 새로 섞어 낸다

/* ---------- 의사소통판을 나누어 보이기 ---------- */
// 칸을 n개씩 나눈다. 가린 칸도 자리를 차지하게 두어 다시 보일 때 자리가 바뀌지 않는다
function cellPages(b, off, n) {
  const all = b.cells.map((c, i) => c ? i : -1).filter(i => i >= 0); if (!n || all.length <= n) return null;
  const out = []; for (let i = 0; i < all.length; i += n) { const p = all.slice(i, i + n); if (p.some(j => !off(b.cells[j]))) out.push([...p, ...Array(n - p.length).fill(-1)]); } return out.length ? out : null;
}

/* ---------- 차례로 켜지면 누르기 ---------- */
let scanT = 0, scanAt = -1, scanLap = 0, scanBy = false;
const LAPS = 3, scanning = () => !!S.live && !S.live.turn && !S.live.model && !$('show').hidden && nowView().scan;
// 켜질 것들. 선생님이 누르는 단추는 뺀다
function scanList() {
  const q = s => [...$('show').querySelectorAll(s)].filter(b => !b.disabled && b.offsetWidth && !b.classList.contains('hold') && !/^(draw|plain|real|stop|reset|turn|time-.*)$/.test(b.dataset.s || '')), home = [...q('.top [data-s=home]'), ...q('.top [data-s=rest]')]; // 쉬고 싶어요는 늘 맨 끝에 켜진다
  if (shown() === 'board' && !S.live.turn) return [...q('.board button'), ...q('[data-s=more]'), ...(S.live.strip.length ? q('.strip button') : []), ...home];
  const b = q('.body button'); if (shown() === 'first') return [...b, ...home]; return [...b.filter(x => x.classList.contains('main')), ...b.filter(x => !x.classList.contains('main')), ...home];
}
const scanOff = () => { clearTimeout(scanT); scanAt = -1; for (const b of $('show').querySelectorAll('.lit')) b.classList.remove('lit'); $('scanRest')?.remove(); };
// 화면이 바뀌거나 하나를 고른 뒤에는 잠깐 쉬고 처음부터 다시 켠다
function scanSet() {
  scanOff(); scanLap = 0; const on = scanning(); $('show').classList.toggle('scan', on); if (!on) return;
  if ($('show').contains(document.activeElement) && !document.activeElement.classList.contains('hold')) document.activeElement.blur(); scanT = setTimeout(scanNext, Math.max(700, nowView().gap * 1000));
}
function scanNext() {
  if (!scanning() || clBusy(S.live)) return scanOff(); const l = scanList(), i = scanAt + 1; scanOff(); if (!l.length) return void (scanT = setTimeout(scanNext, 1000));
  if (i >= l.length && ++scanLap >= LAPS) { $('show').insertAdjacentHTML('beforeend', '<p id="scanRest" role="status">누르면 다시 시작해요</p>'); return; }
  scanAt = i % l.length; l[scanAt].classList.add('lit'); l[scanAt].scrollIntoView({ block: 'nearest', inline: 'nearest' }); scanT = setTimeout(scanNext, nowView().pace * 1000 * (scanAt ? 1 : 1.3)); // 첫 칸은 조금 더 오래 켠다
}
function scanPress() {
  const t = performance.now(); if (t - tap.t < (GAP ?? nowView().gap * 1000)) return; if (clBusy(S.live)) { tap = { t, k: '', top: null }; return clHold(); } const b = $('show').querySelector('.lit'), rest = $('scanRest');
  if (!b && !rest) return; tap = { t, k: '', top: null }; if (rest) return scanSet();
  scanOff(); scanBy = true; try { b.click(); } finally { scanBy = false; } if (S.live) scanSet();
}
// 화면 어디를 눌러도 고른 것으로 본다. 끝내기, 스티커 주기와 스티커판 열기, 차례 바꾸기, 선생님이 보여 주기, 그리기 단추만 바로 누를 수 있다
const direct = e => !!e.target.closest?.('.hold,[data-s=turn],[data-s=skopen],[data-s=model],[data-s=draw],[data-s=plain],[data-s=stop],[data-s^=time-]');
$('show').addEventListener('pointerdown', e => { if (scanning() && !direct(e) && e.isPrimary && e.button === 0) scanPress(); });
$('show').addEventListener('click', e => { if (scanning() && !scanBy && !direct(e)) { e.stopPropagation(); e.preventDefault(); } }, true);
for (const type of ['keydown', 'keyup']) document.addEventListener(type, e => { if ((e.key !== 'Enter' && e.key !== ' ') || !scanning() || direct(e)) return; e.preventDefault(); e.stopPropagation(); if (type === 'keydown' && !e.repeat) scanPress(); }, true);
