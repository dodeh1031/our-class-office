// 수업 화면: 학생이 직접 누르는 큰 화면. 선생님 대화와 노트는 보이지 않고, 끝내기는 길게 눌러야 한다
const cls = () => ({ ids: [], voice: 'claude', tale: false, day: false, first: false, stick: false, look: false, guess: false, check: false, pal: false, ox: false, ask: ['feel', 'did', 'best'], names: true, faces: true, gap: '0.5', ...box.prefs.get('class') });
const setCls = x => put('prefs', { ...cls(), ...x }, 'class');
const picFor = (n, x) => n.id && photoOf(x.pic || x.say, n.id) || n.pics?.[picKey(x)] || '';
const img = (svg, alt = '') => svg ? `<img src="${esc(picSrc(svg))}" alt="${esc(alt)}">` : '';
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };

/* ---------- 목소리 ---------- */
let sayNo = 0, muted = false;
// 컴퓨터 목소리에도 글을 인터넷으로 보내 읽는 것이 있다. here면 이 컴퓨터 안에서만 읽는 목소리를 고른다
const koVoice = here => { try { const l = speechSynthesis.getVoices().filter(v => /^ko/i.test(v.lang)); return l.find(v => v.localService) || (here ? null : l[0]) || null; } catch { return null; } };
function pcSay(t, here) {
  const v = koVoice(here); if (!v) return Promise.resolve(false);
  return new Promise(r => { const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = 'ko-KR'; u.rate = 0.9; u.onend = () => r(true); u.onerror = () => r(false); speechSynthesis.cancel(); speechSynthesis.speak(u); });
}
function hush() { sayNo++; try { speechSynthesis.cancel(); } catch {} tts?.stop()?.catch?.(() => {}); }
// Claude 목소리는 짧은 시간에 여러 번 쓰면 막히므로, 그때는 컴퓨터 목소리로 말한다. 사용자가 소리를 끈 것이면 아무 소리도 내지 않는다
async function sayIt(t, how = nowView().voice, own = false) { // own: 학생 이름이 든 말. 이 컴퓨터 밖으로 보내지 않는다
  const me = ++sayNo; t = String(t || '').slice(0, 1000); if (!t || how === 'off' || muted) return false;
  own ||= hide(t).n > 0;
  if (how === 'claude' && tts && !own) {
    try { speechSynthesis.cancel(); } catch {}
    try { await tts.speak(t, { language: 'ko', rate: 0.9 }); return true; } catch (e) { if (e?.code === 'not_granted') muted = true; if (me !== sayNo || muted || e?.code === 'stopped' || e?.code === 'no_gesture') return false; }
  }
  return pcSay(t, own);
}
// 수업 화면에 보이는 글과 말. 저장된 글은 별칭 그대로다
const seen = t => cls().names ? unveil(t) : String(t ?? '');
const tell = t => { const r = seen(t); return sayIt(r, nowView().voice, r !== String(t ?? '')); };

/* ---------- 선생님이 고르는 곳 ---------- */
const usable = () => rows('saved').map(n => [n, useKind(n)]).filter(x => x[1]);
const thumbs = (n, k) => k === 'board' ? board(n.text).cells.filter(Boolean).map(c => symOf(c.w)) : pages(n.text, n.title).list.map(x => picFor(n, x));
const clsIds = (c = cls()) => [...['day', 'first', 'stick'].filter(k => c[k] && itemKind(k)), ...c.ids.filter(itemKind), ...['tale', 'pal', 'guess', 'check', 'ox', 'look'].filter(k => c[k])]; // 오늘 수업에 넣은 활동을 나오는 차례대로
function paintClass() {
  if (S.view !== 'class') return; paintTodo(); paintSets(); paintWho();
  const c = cls(), list = usable(), on = c.ids.filter(itemKind), count = clsIds(c).length, ko = koVoice();
  $('clsGo').textContent = count ? `수업 시작 (${count}개)` : '수업 시작'; $('clsGo').disabled = !count;
  if (!$('clsSet').contains(document.activeElement)) $('clsSet').innerHTML = `<h3>반 전체 설정</h3><label class="f" for="clsV">읽어 주는 목소리<select id="clsV">${[['claude', tts ? 'Claude 목소리, 자연스럽게' : 'Claude 목소리 (이 창에서는 컴퓨터 목소리로 읽음)'], ['pc', '컴퓨터 목소리, 누르면 바로'], ['off', '소리 끄기']].map(([k, t]) => `<option value="${k}"${k === c.voice ? ' selected' : ''}>${t}</option>`).join('')}</select></label><button type="button" class="line" id="clsT">들어 보기</button><p class="small" id="clsM">${c.voice === 'off' ? '' : ko ? '의사소통판은 빨리 여러 번 누르므로 컴퓨터 목소리가 더 잘 맞을 수 있습니다.' : '이 컴퓨터에서 한국어 목소리를 찾지 못했습니다. 윈도우 설정의 음성에서 한국어를 더할 수 있습니다.'}</p><label class="f" for="clsP">한 번 누른 뒤 쉬는 시간<select id="clsP">${[['0.5', '보통 (0.5초)'], ['1', '길게 (1초)'], ['2', '아주 길게 (2초)']].map(([k, t]) => `<option value="${k}"${k === c.gap ? ' selected' : ''}>${t}</option>`).join('')}</select></label><p class="small" id="clsQ">쉬는 동안 누른 것은 세지 않습니다. 손이 떨리거나 여러 번 두드리는 학생이면 길게 해 주세요.</p><div class="row" id="clsNm">${hasNames() ? `<button type="button" class="chip" id="clsN" aria-pressed="${c.names}">${c.names ? '학생 이름 보이기: 켜짐' : '학생 이름 보이기: 꺼짐'}</button><span class="small">${!c.names ? '수업 화면에 별칭이 그대로 나옵니다.' : koVoice(true) || c.voice === 'off' ? '별칭 대신 부르는 이름이 나옵니다. 이름이 든 말은 이 컴퓨터 안의 목소리로만 읽습니다.' : '별칭 대신 부르는 이름이 나옵니다. 이 컴퓨터 안에서만 읽는 한국어 목소리가 없어 이름이 든 말은 소리 없이 글로만 보입니다.'}</span>` : `<button type="button" class="line" id="clsR">학생 이름 등록하기</button><span class="small">${box.prefs.get('names')?.on ? '이 기기에는 등록된 이름이 없어 별칭으로 나옵니다.' : '이름을 등록하면 수업 화면에 별칭 대신 이름이 나옵니다.'}</span>`}</div>${[...shots.values()].some(x => x.kid) ? `<div class="row"><button type="button" class="chip" id="clsF" aria-pressed="${c.faces}">${c.faces ? '학생 사진 보이기: 켜짐' : '학생 사진 보이기: 꺼짐'}</button><span class="small">${c.faces ? '차례 화면에 학생 사진이 나옵니다. 공개수업처럼 다른 사람이 보는 날에는 꺼 두세요.' : '차례 화면에 사진 대신 그림이 나옵니다.'}</span></div>` : ''}`;
  $('clsList').innerHTML = ttCard(c) + `<article class="card"><span class="tab">함께 만들기</span><h3>학생이 고르는 이야기</h3><div class="ths">${['고양이', '공룡', '바다', '우주'].map(w => img(BASE[w])).join('')}</div><p class="sub">학생이 주인공과 다음 장면을 고르면 AI가 그 그림을 그립니다. 그리기는 선생님이 누르며, 장면마다 Claude 사용량을 씁니다.</p><div class="row"><button type="button" class="chip" data-tale aria-pressed="${c.tale}">${c.tale ? '오늘 수업에 넣음' : '오늘 수업에 넣기'}</button></div></article>` + plCard(c) + gsCard(c) + ckCard(c) + oxCard(c) + acCard() + firstCard(c) + skCard(c) + calmCard() + lookCard(c) + albumCard(c, on) + clCards(on) +
    list.map(([n, k]) => { const t = thumbs(n, k), have = t.filter(Boolean), y = on.includes(n.id); return `<article class="card"><span class="tab">${USE[k][0]}</span><h3>${esc(n.title)}</h3>${have.length ? `<div class="ths">${have.slice(0, 4).map(s => img(s)).join('')}</div>` : ''}<p class="sub">${have.length === t.length ? `그림 ${t.length}장이 모두 준비되었습니다.` : `그림 ${t.length}장 가운데 ${have.length}장이 준비되었습니다.`}</p><div class="row"><button type="button" class="chip" data-pick="${esc(n.id)}" aria-pressed="${y}">${y ? '오늘 수업에 넣음' : '오늘 수업에 넣기'}</button><button type="button" class="line" data-prep="${esc(n.id)}">그림 준비</button>${k === 'act' ? `<button type="button" class="line" data-actedit="${esc(n.id)}">말 고치기</button>` : ''}</div>${gameChips(n, on)}</article>`; }).join('');
  $('clsNone').hidden = mode === 'load' || list.length > 0;
}
$('clsList').onclick = e => {
  const d = e.target.closest('button')?.dataset; if (!d || !ready()) return; const c = cls();
  if ('tale' in d) setCls({ tale: !c.tale }); if ('day' in d) setCls({ day: !c.day }); if ('ttnow' in d) return ttNowDlg(todays().length === 1 ? todays()[0] : 'all'); if ('ttweek' in d) return ttDlg(todays().length === 1 && ttHas(todays()[0]) ? todays()[0] : 'all'); if ('first' in d) setCls({ first: !c.first }); if ('stick' in d) setCls({ stick: !c.stick }); if ('stickset' in d) return skDlg(todays().length === 1 && skOwn(todays()[0]) ? todays()[0] : 'all'); if ('look' in d) setCls({ look: !c.look }); if ('guess' in d) setCls({ guess: !c.guess }); if ('guessset' in d) return gsDlg(); if ('check' in d) setCls({ check: !c.check }); if ('checkset' in d) return ckDlg(); if ('pal' in d) setCls({ pal: !c.pal }); if ('palset' in d) return plDlg(); if ('palall' in d) return plsDlg(); if ('ox' in d) setCls({ ox: !c.ox }); if ('oxset' in d) return oxDlg(); if ('actask' in d) return acWant(); if ('actnew' in d) return acDlg(); if ('acttry' in d) return acTry(); if (d.actedit) return acDlg(d.actedit); if ('lookq' in d) return lookDlg(); if ('calmon' in d) calmFlip(); if ('calmset' in d) return calmDlg(todays().length === 1 && calmOwn(todays()[0]) ? todays()[0] : 'all'); if ('lookall' in d) return ownsDlg(); if ('album' in d) return albumDlg(); if ('clipadd' in d) return clAddDlg(); if (d.clipin) return clAddDlg(d.clipin); if (d.clipset) return clDlg(d.clipset); if (d.clipout) return clDrop(d.clipout); if ('plan' in d) return planDlg(todays().length === 1 ? todays()[0] : 'all');
  if (d.pick) { const ids = c.ids.filter(itemKind); if (!ids.includes(d.pick) && ids.length >= 6) return toast('한 수업에 여섯 가지까지 넣을 수 있습니다.'); setCls({ ids: ids.includes(d.pick) ? ids.filter(i => i !== d.pick) : [...ids, d.pick] }); }
  if (d.prep) openKind(d.prep);
};
$('clsSet').onchange = e => { const { id, value } = e.target; if (id !== 'clsV' && id !== 'clsP') return; e.target.blur(); setCls(id === 'clsV' ? { voice: value } : { gap: value }); paintClass(); $(id)?.focus(); };
$('clsSet').onclick = async e => {
  if (e.target.id === 'clsR') return namesDlg();
  if (e.target.id === 'clsF') { if (!ready()) return; e.target.blur(); setCls({ faces: !cls().faces }); return $('clsF')?.focus(); }
  if (e.target.id === 'clsN') { if (!ready()) return; e.target.blur(); setCls({ names: !cls().names }); return $('clsN')?.focus(); }
  if (e.target.id !== 'clsT') return; const ok = await sayIt('안녕하세요. 오늘도 함께해요.'); if (!ok && $('clsM')) $('clsM').textContent = cls().voice === 'off' ? '소리를 꺼 두었습니다.' : '소리를 내지 못했습니다. 다른 목소리를 골라 보세요.'; };
$('clsGo').onclick = () => { const name = lsTitle(); openShow(clsIds()); if (S.live) S.live.set = name; };
$('clsNone').onclick = e => { const t = e.target.dataset.want; if (t) { const [sid, ...x] = t.split('|'), k = 's/' + (staffOf(sid).gone ? team()[0]?.id : sid); S.drafts[k] = x.join('|'); openTalk(k); } if ('sample' in e.target.dataset) $('demo').click(); };

/* ---------- 학생 화면 ---------- */
const shown = () => calmNow() ? 'rest' : skIs() ? 'stick' : S.live?.item ? itemKind(S.live.item) : '';
let taleCtl = null, autoNo = 0;
function openShow(ids, who = todays(), trial = false) { // who: 차례를 바꾸어 가며 쓸 학생, trial: 맞춘 화면을 해 보기만 할 때
  if (!ids.length) return; if (dlg.open) closeDlg(); tap = { t: performance.now(), k: '', top: null };
  S.live = { t1: ids[0] === 'day' ? 0 : Date.now(), ids, item: ids.length === 1 ? ids[0] : null, i: 0, done: [], strip: [], page: 0, who, kid: who.length === 1 ? who[0] : null, turn: who.length > 1, from: trial ? S.view : '', tale: null, seen: ids.length === 1 ? [...ids] : [] };
  document.documentElement.requestFullscreen?.().catch(() => {}); showOn(true);
}
function showOn(read) {
  $('show').hidden = false; for (const x of ['bar', 'note', 'app']) $(x).inert = true; document.body.classList.add('inclass'); clearInterval(beatT); beatT = setInterval(keepLive, BEAT); stayOn(); paintShow(read);
}
// 이 수업에서 한 것과 고른 답. 수업 뒤 '기록할 수업'으로 간다
function liveOut() {
  const L = S.live, looks = lookOut(L), rests = calmOut(L), says = wdOut(L), quiz = [...gsOut(L), ...plOut(L), ...ckOut(L), ...oxOut(L), ...acOut(L), ...skOut(L)], items = [...new Set((L?.seen || []).filter(i => i !== 'look' && i !== 'day' && i !== 'stick').map(i => i === 'tale' ? L.tale?.note || i : i))].map(i => ({ id: noteAt(i)?.text ? gameIn(i)?.id || i : '', title: itemTitle(i) }));
  if (looks.length) { for (const w of didToday()) items.push({ id: '', title: w }); } if (!items.length && (looks.length || rests.length || says.length || quiz.length)) items.push({ id: '', title: '오늘 활동' }); return { items, res: L?.res || [], looks, rests, says, quiz, name: L?.set || '' };
}
// 끝내기를 누르기 전에 창이 닫히거나 컴퓨터가 꺼져도 남게 이 컴퓨터에 적어 둔다. at이 멈추어 있으면 닫힌 수업이다
const liveSpot = () => 'live/' + owner, BEAT = 5000; let beatT = 0, awake = null;
function keepLive() { if (!S.live || S.live.from || mode !== 'db') return; const x = liveOut(); if (x.items.length) local.set(liveSpot(), { at: Date.now(), ...x }); }
function takeLive() {
  if (S.live || mode !== 'db') return; const x = local.get(liveSpot(), null), age = Date.now() - (x?.at || 0); if (!x) return;
  if (age >= 0 && age < BEAT * 2.4) return void setTimeout(takeLive, BEAT * 2.4 - age + 50); try { localStorage.removeItem(liveSpot()); } catch {}
  if (age > 7 * 864e5 || !Array.isArray(x.items) || !x.items.length) return; addTodo(x.items, x.res, x.looks, x.at, x.rests, x.says, x.quiz, x.name); toast('끝내기를 누르지 않고 닫은 수업을 ‘기록할 수업’에 옮겨 두었습니다.', '보기', () => go('class'));
}
// 수업하는 동안 화면이 저절로 꺼지지 않게 한다. 막아 둔 컴퓨터에서는 그대로 둔다
const stayOn = async () => { if (!S.live || awake || document.hidden) return; try { const a = await navigator.wakeLock.request('screen'); if (!S.live || awake) return void a.release(); awake = a; a.onrelease = () => { if (awake === a) awake = null; }; } catch {} };
document.addEventListener('visibilitychange', stayOn); addEventListener('pagehide', keepLive);
function endShow() {
  const t = S.live?.tale, { items, res, looks, rests, says, quiz, name } = liveOut(), from = S.live?.from; clearInterval(beatT); awake?.release().catch(() => {}); awake = null; if (!from) try { localStorage.removeItem(liveSpot()); } catch {} autoNo++; hush(); taleCtl?.abort(); gsHalt(); plHalt(); ckHalt(); clHalt(); S.live = null; clearTimeout(timeT); scanOff();
  $('show').hidden = true; $('show').innerHTML = ''; for (const x of ['bar', 'note', 'app']) $(x).inert = false; document.body.classList.remove('inclass');
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (!from) addTodo(items, res, looks, Date.now(), rests, says, quiz, name);
  S.whoShut = true; go(from || 'class'); if (t?.note) { const n = box.saved.get(t.note); if (n) { fileNote({ ...n, id: t.note }); toast('학생이 고른 이야기를 지식그물에 저장했습니다.', '열어 보기', () => openNote(t.note)); } }
}
const goItem = (item, read = true) => { autoNo++; hush(); clHalt(); if (item) S.live.seen = [...(S.live.seen || []), item]; Object.assign(S.live, { t1: item === 'day' ? 0 : Date.now(), item, i: 0, done: [], strip: [], page: 0, game: null, model: false, skOn: false, skPick: '', skPage: 0 }); paintShow(read); };

function paintShow(read) {
  const L = S.live, el = $('show'); if (!L) return; el.dataset.size = nowView().size;
  const END = '<button type="button" class="hold" id="endB"><span>선생님: 길게 누르면 끝나요</span></button>';
  if (mode === 'load' || !shotsIn || !clipsIn) { L.wait = true; el.innerHTML = `<div class="top"><h1>불러오고 있어요</h1>${END}</div>`; return; } L.wait = false; // 앱이 새 판으로 바뀐 직후
  if (L.turn && !L.who.some(i => box.students.has(i))) L.turn = false;
  if (L.turn) { el.innerHTML = `<div class="top"><h1>${L.turn === 'rest' ? '누가 쉬고 싶어요?' : '누구 차례인가요?'}</h1>${calmBtn()}${END}</div><div class="body v-home">${turnView()}</div>`; if (read) el.querySelector('.tile')?.focus({ preventScroll: true }); timeRun(); return scanSet(); }
  if (calmNow()) { el.innerHTML = `<div class="top"><h1>쉬는 시간</h1>${turnBtn()}${END}</div><div class="body v-rest">${calmView()}</div>`; if (read) tell(calmSay(calmNow())); timeRun(); return scanSet(); }
  if (skIs()) { el.innerHTML = `<div class="top">${L.item === 'stick' && L.ids.length > 1 && !skRun() ? '<button type="button" class="line" data-s="home">처음으로</button>' : ''}<h1>스티커판</h1>${turnBtn()}${calmBtn()}${END}</div><div class="body v-stick">${skView()}</div>`; if (read) { tell(skSay()); if (!scanning()) ($('askP') || el.querySelector('.body button:not(.hold)'))?.focus({ preventScroll: true }); } timeRun(); return scanSet(); }
  const kind = shown(), n = kind && kind !== 'tale' ? noteAt(L.item) : null;
  if (L.item && !kind) { if (L.ids.length < 2) return endShow(); L.item = null; }
  const title = !L.item ? '무엇을 할까요?' : kind === 'day' ? ttTitle() : kind === 'first' ? '먼저, 나중에' : kind === 'look' ? '돌아보기' : kind === 'guess' ? 'AI 맞히기 놀이' : kind === 'check' ? 'AI 말 확인하기' : kind === 'pal' ? 'AI 친구 만들기' : kind === 'ox' ? '○× 답하기' : kind === 'game' ? GAMES[gameIn(L.item).type] : kind === 'clip' ? seen(clipOf(L.item).name) : n ? seen(n.title) : '이야기 만들기';
  const body = !L.item ? homeView() : kind === 'board' ? boardView(n) : kind === 'tale' ? taleView() : kind === 'game' ? gameView() : kind === 'first' ? firstView() : kind === 'day' ? ttView() : kind === 'look' ? lookView() : kind === 'guess' ? gsView() : kind === 'check' ? ckView() : kind === 'pal' ? plView() : kind === 'ox' ? oxView() : kind === 'act' ? acView(n) : kind === 'clip' ? clView() : pageView(n, kind);
  el.innerHTML = `<div class="top">${L.item && L.ids.length > 1 ? '<button type="button" class="line" data-s="home">처음으로</button>' : ''}<h1>${esc(title)}</h1>${timeTag()}${skTag()}${turnBtn()}${calmBtn()}${kind === 'board' ? modelBtn() : ''}${END}</div><div class="body v-${L.item ? (kind === 'board' || kind === 'tale' || kind === 'game' || kind === 'first' || kind === 'look' || kind === 'day' || kind === 'guess' || kind === 'check' || kind === 'pal' || kind === 'ox' || kind === 'act' || kind === 'clip' ? kind : 'page') : 'home'}">${body}</div>`; if (kind === 'clip') clMount();
  if (read) { const p = kind === 'steps' || kind === 'story' || kind === 'film' ? pages(n.text, n.title).list[L.i] : null; if (p) tell(p.say); if (kind === 'game') tell(askText(L.game)); if (kind === 'first') tell(planSay()); if (kind === 'day') { ttShow(); tell(ttSay()); } if (kind === 'look') tell(lookSay()); if (kind === 'guess') tell(gsSay()); if (kind === 'check') tell(ckSay()); if (kind === 'pal') tell(plSay()); if (kind === 'ox') tell(oxSay()); if (kind === 'act') tell(acSay()); if (kind === 'clip') tell(clSay()); if (!scanning()) ($('askP') || el.querySelector('.body .main:not(:disabled)') || el.querySelector('.body button'))?.focus({ preventScroll: true }); }
  scanSet(); timeRun();
}
const tilePic = i => { const n = noteAt(i), k = itemKind(i); return k === 'tale' ? BASE.고양이 : k === 'day' ? ttTile() : k === 'look' ? LOOK.feel.opts.good[1] : k === 'guess' ? BASE.로봇 : k === 'check' ? CKART : k === 'pal' ? plArt(PLDEMO[0]) : k === 'ox' ? OXP.both : k === 'first' ? symOf(planNow()?.a || '') || BASE.그림그리기 : k === 'stick' ? skPic(skOf(lookKey()).pic) : k === 'game' ? gameItems(n, gameIn(i).type).find(x => x.svg)?.svg : k === 'clip' ? clPic(clipIn(i)) : k ? thumbs(n, k).find(Boolean) : ''; };
function homeView() {
  return `<div class="tiles">${S.live.ids.map(i => { const n = noteAt(i), k = itemKind(i); if (!k) return ''; const p = tilePic(i); return `<button type="button" class="tile" data-item="${esc(i)}">${p ? img(p) : pic(staffOf(n.staff).art)}<b>${k === 'tale' ? '이야기 만들기' : k === 'day' ? '오늘 일과' : k === 'first' ? '먼저, 나중에' : k === 'stick' ? '스티커판' : k === 'look' ? '돌아보기' : k === 'guess' ? 'AI 맞히기' : k === 'check' ? 'AI 말 확인' : k === 'pal' ? 'AI 친구' : k === 'ox' ? '○× 답하기' : k === 'game' ? `${GAMES[gameIn(i).type]}</b><b class="sub2">${esc(seen(n.title))}` : esc(seen(k === 'clip' ? clipOf(i).name : n.title))}</b></button>`; }).join('')}</div>`;
}
const stripHtml = b => S.live.strip.map(i => b.cells[i]).filter(Boolean).map(c => `<span class="sym">${symCell(c, seen(c.w))}</span>`).join('') || `<span class="hint">${S.live.model ? '선생님이 먼저 눌러 볼게요.' : '그림을 누르면 여기에 모여요.'}</span>`;
function boardView(n) {
  const b = board(n.text), mask = n.mask || [], off = c => !c || mask.includes(symWord(c.w)), v = nowView(), pg = cellPages(b, off, v.cells), at = pg ? S.live.page % pg.length : 0;
  const list = pg ? pg[at] : b.cells.map((_, i) => i), cols = pg ? (v.cells === 6 ? 3 : 2) : b.cols, r = Math.ceil(list.length / cols);
  return `<div class="strip${S.live.model ? ' model' : ''}"><div class="said" id="said" aria-live="off">${stripHtml(b)}</div><button type="button" class="main" data-s="say">말하기</button><button type="button" class="line" data-s="back">하나 지우기</button><button type="button" class="line" data-s="clear">모두 지우기</button></div>
    <div class="board" style="--c:${cols};--r:${r}">${list.map(i => [b.cells[i], i]).map(([c, i]) => !off(c) ? `<button type="button" class="sym" data-w="${i}">${symCell(c, seen(c.w))}</button>` : '<span></span>').join('')}</div>${pg?.length > 1 ? `<div class="acts"><button type="button" class="line" data-s="more">다른 그림 보기 (${at + 1}/${pg.length})</button></div>` : ''}`;
}
function pageView(n, kind) {
  const L = S.live, { list } = pages(n.text, n.title), step = kind === 'steps', end = L.i >= list.length;
  if (end) return `<p class="big">${step ? '모두 했어요!' : '끝까지 봤어요!'}</p><div class="tiles small2">${list.map(x => `<div class="tile">${img(picFor(n, x))}<b>${step ? '<i class="ok" aria-label="했어요">✓</i> ' : ''}${esc(seen(x.say))}</b></div>`).join('')}</div><div class="acts"><button type="button" class="line" data-s="again">처음부터 다시</button>${L.ids.length > 1 ? '<button type="button" class="main" data-s="home">다른 것 하기</button>' : ''}</div>`;
  const x = list[L.i], p = picFor(n, x);
  return `<ol class="trail" aria-label="${list.length}개 가운데 ${L.i + 1}번째">${list.map((_, i) => `<li class="${i === L.i ? 'now' : ''}${step && L.done[i] ? ' done' : ''}">${step && L.done[i] ? '✓' : i + 1}</li>`).join('')}</ol>
    <div class="page${p ? '' : ' plain'}">${img(p, seen(x.pic))}<p class="big">${esc(seen(x.say))}</p></div>
    <div class="acts"><button type="button" class="line" data-s="prev"${L.i ? '' : ' disabled'}>이전</button><button type="button" class="line" data-s="hear">다시 듣기</button>${kind === 'film' ? `<button type="button" class="line" data-s="auto">${L.auto ? '멈추기' : '이어 보기'}</button>` : ''}<button type="button" class="main" data-s="next">${step ? '다 했어요' : '다음'}</button></div>`;
}
async function autoPlay(n) {
  const me = ++autoNo, { list } = pages(n.text, n.title); S.live.auto = true;
  while (S.live && me === autoNo && S.live.i < list.length) { paintShow(false); const s = list[S.live.i]; await Promise.all([new Promise(r => setTimeout(r, s.sec * 1000)), tell(s.say)]); if (!S.live || me !== autoNo) return; S.live.i++; }
  if (S.live && me === autoNo) { S.live.auto = false; paintShow(false); }
}
const stopAuto = () => { autoNo++; if (S.live) S.live.auto = false; clHold(); };

/* ---------- 학생이 고르는 이야기 ---------- */
const WHO = ['고양이', '공룡', '로봇', '토끼'], WHERE = ['바다', '숲', '우주', '놀이터'], MAXTALE = 6;
const newTale = () => ({ who: '', where: '', scenes: [], pics: {}, next: [], pick: null, busy: null, err: '', note: '' });
function taleView() {
  const t = S.live.tale ||= newTale();
  const choose = (list, svg) => `<div class="tiles">${list.map((w, i) => `<button type="button" class="tile" data-c="${i}" aria-pressed="${t.pick === i}">${img(svg(w, i))}<b>${esc(w)}</b></button>`).join('')}</div>`, okB = `<div class="acts"><button type="button" class="main" data-s="ok"${t.pick == null ? ' disabled' : ''}>이걸로 할래요</button></div>`;
  if (!t.who) return `<p class="big">누가 나올까요?</p>${choose(WHO, w => BASE[w])}${okB}`;
  if (!t.where) return `<p class="big">어디로 갈까요?</p>${choose(WHERE, w => BASE[w])}${okB}`;
  const warn = t.err ? `<p class="warn" role="alert">${esc(t.err)}</p>` : '', drawB = `<button type="button" class="main" data-s="draw"${t.scenes.length && t.pick == null ? ' disabled' : ''}>선생님이 눌러 주세요: ${t.scenes.length ? '다음 장면' : '첫 장면'} 그리기</button>`;
  if (t.busy) return `<div class="page${t.busy.svg ? '' : ' wait'}" id="tBusy">${t.busy.svg ? img(t.busy.svg) : pic('palette')}<p class="big">${esc(t.busy.say || '그림을 그리고 있어요')}</p></div><p class="hint" role="status">${t.busy.svg ? '다음에 고를 것을 준비하고 있어요.' : '그림을 그리는 중이에요. 조금만 기다려 주세요.'}</p><div class="acts"><button type="button" class="line" data-s="stop">그만 그리기</button></div>`;
  if (!t.scenes.length) return `<p class="big">${esc(josa(t.who, '과', '와'))} ${esc(josa(t.where, '을', '를'))} 골랐어요.</p><div class="tiles two"><div class="tile">${img(BASE[t.who])}<b>${esc(t.who)}</b></div><div class="tile">${img(BASE[t.where])}<b>${esc(t.where)}</b></div></div>${warn}<div class="acts"><button type="button" class="line" data-s="reset">다시 고르기</button>${drawB}</div>`;
  const s = t.scenes.at(-1), more = t.scenes.length < MAXTALE && t.next.length;
  return `<div class="talebox"><div class="page">${img(t.pics[picKey(s)], s.pic)}<p class="big">${esc(s.say)}</p></div>${more ? `<div class="nextc"><p class="big2">다음에는 어떻게 될까요?</p>${t.next.map((c, i) => `<button type="button" class="tile row2" data-c="${i}" aria-pressed="${t.pick === i}">${img(c.svg)}<b>${esc(c.say)}</b></button>`).join('')}</div>` : ''}</div>${warn}<div class="acts"><button type="button" class="line" data-s="hear">다시 듣기</button>${t.scenes.length > 1 ? `<button type="button" class="${more ? 'line' : 'main'}" data-s="fin">처음부터 보기</button>` : ''}${more ? drawB : ''}</div>`;
}
function talePrompt(t, last) {
  const s = t.scenes.at(-1);
  return `한국 초등학교 특수학급에서, 학생이 고른 대로 이어 가는 그림 이야기의 장면 하나를 만듭니다. 학생이 화면 앞에서 기다리고 있으므로 짧게 답합니다.

주인공: ${t.who}
가는 곳: ${t.where}
${t.scenes.length ? `지금까지의 이야기\n${t.scenes.map((x, i) => `${i + 1}. ${x.say} (그림: ${x.pic})`).join('\n')}\n학생이 고른 다음 일: ${t.next[t.pick]?.say}` : '첫 장면입니다. 주인공이 그곳에 막 도착합니다.'}
${last ? '이번이 마지막 장면입니다. 뿌듯하고 편안하게 마칩니다. <고르기>는 쓰지 않습니다.' : ''}

주인공의 모습입니다. 색과 생김새를 똑같이 그립니다.
${BASE[t.who]}
${s && t.pics[picKey(s)] ? `바로 앞 장면의 그림입니다. 그림체를 맞춥니다.\n${t.pics[picKey(s)].slice(0, 9000)}` : ''}

아래 순서와 형식으로만 답합니다.
<말>화면에 크게 나오고 소리로 읽을 한 문장. 20자 안팎의 쉬운 해요체</말>
<그림설명>그림에 무엇이 보이는지 한 문장</그림설명>
<그림><svg viewBox="0 0 640 360">…</svg></그림>${last ? '' : `
<고르기>
<하나 말="다음에 일어날 일 한 가지, 15자 안쪽"><svg viewBox="0 0 200 200">…</svg></하나>
(서로 뚜렷이 다른 세 가지)
</고르기>`}

지키는 점
- 초등학생에게 알맞은 밝고 안전한 이야기입니다. 무섭거나 다치거나 놀리는 내용은 넣지 않습니다. 어떤 것을 골라도 좋은 이야기가 됩니다.
- 그림에는 한 가지 행동만 크게, 굵은 윤곽선과 넓은 색면으로 그립니다. 글자는 넣지 않습니다. 장면 그림은 3,000자, 고르기 그림은 하나에 700자 안으로 씁니다.
- 실제 사람이나 널리 알려진 캐릭터를 따라 그리지 않습니다.
- path, rect, circle, ellipse, line, polygon, g만 씁니다. style, script, image, foreignObject, 외부 주소, 애니메이션은 쓰지 않습니다.`;
}
async function taleDraw() {
  const L = S.live, t = L?.tale; if (!t || t.busy) return; const last = t.scenes.length === MAXTALE - 1, here = () => S.live === L && L.item === 'tale' && !L.turn && !calmNow() && !skIs();
  hush(); t.err = ''; t.busy = { say: '', svg: '', pic: '' }; taleCtl = new AbortController(); paintShow(); const one = (x, tag) => (new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`).exec(x)?.[1] || '').replace(/\*\*|<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  const take = x => {
    if (!t.busy) return; const say = one(x, '말').slice(0, 60), svg = t.busy.svg || (/<그림>([\s\S]*?)<\/그림>/.test(x) ? cleanSvg(/<그림>([\s\S]*?)<\/그림>/.exec(x)[1]) || '' : ''); t.busy.pic = one(x, '그림설명').slice(0, 160);
    if (say === t.busy.say && svg === t.busy.svg) return; const first = say && !t.busy.say; Object.assign(t.busy, { say, svg }); if (here()) { paintShow(); if (first) sayIt(say); }
  };
  try {
    const sample = await sampleP; if (!sample) throw { code: 'none' };
    const { text } = await sample(talePrompt(t, last), { ...BRAIN.even.opt, cache: false, signal: taleCtl.signal, onText: u => take(u.text) }); take(text);
    const { say, svg, pic: what } = t.busy; if (!say || !svg) throw { code: 'empty_completion' };
    // 그림 설명이 같아도 앞 장면의 그림을 덮지 않게 한다
    const s = { say, pic: what || say, sec: 5 }; if (t.pics[picKey(s)]) s.pic += ` (${t.scenes.length + 1}번째 장면)`; t.scenes.push(s); t.pics[picKey(s)] = svg; t.pick = null;
    t.next = last ? [] : [...text.matchAll(/<하나\s+말\s*=\s*["“]([^"”\n]{1,40})["”]\s*>([\s\S]*?)<\/하나>/g)].slice(0, 3).map(m => ({ say: m[1].trim(), svg: cleanSvg(m[2], 200, 200) || '' })); t.busy = null; saveTale(t);
  } catch (e) { t.busy = null; if (e?.code !== 'cancelled') t.err = e?.code === 'empty_completion' ? '그림을 받지 못했습니다. 다시 눌러 주세요.' : WHY[e?.code] || '연결이 고르지 않습니다. 다시 눌러 주세요.'; }
  if (here()) paintShow();
}
// 장면마다 노트에 넣어 둔다. 창이 닫혀도 그린 데까지 남는다
function saveTale(t) {
  if (mode === 'load') return; const old = t.note && box.saved.get(t.note), now = Date.now(), text = `### 나오는 사람\n- ${t.who}: 학생이 고른 주인공\n\n` + t.scenes.map((s, i) => `### 장면 ${i + 1}\n그림: ${s.pic}\n말: ${s.say}\n시간: 5초`).join('\n\n');
  const n = { ...(old || { staff: 'film', kind: 'doc', title: uniq(`${t.who}의 ${t.where} 이야기`), tags: ['이야기', '함께만들기'], kids: [], at: now }), sum: `학생이 ${josa(t.who, '과', '와')} ${josa(t.where, '을', '를')} 골라 함께 만든 이야기`, text, pics: { ...t.pics }, up: now };
  for (const s of t.scenes) if (bytes(JSON.stringify(n)) > 235000) delete n.pics[picKey(s)];
  t.note = put('saved', n, t.note || undefined) || ''; if (t.note && !old) fileUnder('학생과 만든 이야기', n);
}

/* ---------- 누르기 ---------- */
// 손이 떨리거나 여러 번 두드려도 한 번 누른 것으로 본다. 화면이 막 바뀐 뒤의 누름도 세지 않는다
// 쉬는 시간이 짧으면 의사소통판의 서로 다른 칸은 잇달아 누를 수 있고, 길게 고르면 어떤 단추든 쉰다
let GAP = null, tap = { t: -1e9, k: '', top: null };
function tooSoon(b) {
  const gap = GAP ?? nowView().gap * 1000, t = performance.now(), k = JSON.stringify(b.dataset), top = $('show').firstChild;
  if (t - tap.t < gap && (gap > 500 || k === tap.k || top !== tap.top)) return true;
  tap = { t, k, top }; return false;
}
$('show').addEventListener('keydown', e => { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); }); // 키나 스위치를 누르고 있어도 한 번
$('show').onclick = e => {
  const b = e.target.closest('button'), L = S.live; if (!b || !L || b.classList.contains('hold') || !scanBy && tooSoon(b)) return; if (b.dataset.kid) return takeTurn(b.dataset.kid); if (b.dataset.s === 'turn') { stopAuto(); hush(); L.turn = true; return paintShow(); } if (b.dataset.s === 'rest' || b.dataset.s === 'norest') return calmAsk(b.dataset.s); if (calmNow()) return calmClick(b.dataset); const { s, item: it, w, c } = b.dataset, kind = shown(), n = box.saved.get(L.item), t = L.tale;
  if (s === 'next' && (kind === 'first' || kind === 'day')) L.t1 = Date.now(); if (it) return goItem(it); if (s === 'home') { taleCtl?.abort(); gsHalt(); plHalt(); ckHalt(); return goItem(null, false); } if (s === 'skopen') return skOpen(); if (kind === 'stick') return skClick(b.dataset);
  if (kind === 'game') return gameClick(b.dataset); if (kind === 'first') return planClick(b.dataset); if (kind === 'day') return ttClick(b.dataset); if (kind === 'look') return lookClick(b.dataset); if (kind === 'guess') return gsClick(b.dataset); if (kind === 'check') return ckClick(b.dataset); if (kind === 'pal') return plClick(b.dataset); if (kind === 'ox') return oxClick(b.dataset); if (kind === 'act') return acClick(b.dataset); if (kind === 'clip') return clClick(b.dataset);
  if (kind === 'board') {
    const bd = board(n.text), strip = () => { $('said').innerHTML = stripHtml(bd); $('said').scrollLeft = 1e6; };
    if (w != null) { L.strip = [...L.strip, +w].slice(-8); wdHit(bd.cells[w].w); strip(); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); return void tell(bd.cells[w].w); }
    if (s === 'say') { const p = L.strip.map(i => bd.cells[i]?.w).filter(Boolean); wdSent(p); return void tell(p.join(' ')); } if (s === 'model') return modelFlip();
    if (s === 'more') { L.page = (L.page || 0) + 1; hush(); paintShow(); if (!scanning()) $('show').querySelector('[data-s=more]')?.focus({ preventScroll: true }); return; }
    if (s === 'back') { wdUndo(bd.cells[L.strip.at(-1)]?.w); L.strip = L.strip.slice(0, -1); } if (s === 'clear') { L.strip = []; hush(); } return strip();
  }
  if (kind === 'tale') {
    if (c != null) { t.pick = +c; const word = !t.who ? WHO[c] : !t.where ? WHERE[c] : t.next[c].say; for (const x of $('show').querySelectorAll('[data-c]')) x.setAttribute('aria-pressed', x === b); for (const x of $('show').querySelectorAll('[data-s=ok],[data-s=draw]')) x.disabled = false; return void sayIt(word); }
    if (s === 'ok' && t.pick != null) { if (!t.who) t.who = WHO[t.pick]; else t.where = WHERE[t.pick]; t.pick = null; paintShow(); return void sayIt(t.where ? `${josa(t.who, '과', '와')} ${josa(t.where, '을', '를')} 골랐어요.` : '어디로 갈까요?'); }
    if (s === 'reset') { L.tale = newTale(); return paintShow(); } if (s === 'draw') return void taleDraw(); if (s === 'stop') return taleCtl?.abort();
    if (s === 'hear') return void sayIt(t.scenes.at(-1).say); if (s === 'fin' && t.note) { if (!L.ids.includes(t.note)) L.ids = [...L.ids, t.note]; return goItem(t.note); } return;
  }
  if (!n) return; const { list } = pages(n.text, n.title);
  if (s === 'auto') { if (L.auto) { stopAuto(); hush(); return paintShow(); } return void autoPlay(n); }
  if (s === 'hear') return void tell(list[L.i].say); stopAuto(); hush();
  if (s === 'again') { L.i = 0; L.done = []; } if (s === 'prev') { L.i = Math.max(0, L.i - 1); L.done[L.i] = false; } if (s === 'next') { L.done[L.i] = true; L.i++; if (L.i >= list.length) { paintShow(); return void sayIt(kind === 'steps' ? '모두 했어요!' : '끝까지 봤어요!'); } }
  paintShow(true);
};
// 끝내기와 스티커 주기는 1.2초 동안 눌러야 한다. 키보드에서는 Enter나 스페이스를 누르고 있으면 된다
let holdT = 0;
const holdOff = () => { clearTimeout(holdT); holdT = 0; for (const b of $('show').querySelectorAll('.hold.on')) b.classList.remove('on'); }, holdOn = b => { if (holdT) return; const end = b.id === 'endB'; b.classList.add('on'); holdT = setTimeout(() => { holdOff(); end ? endShow() : skGive(); }, 1200); };
$('show').addEventListener('pointerdown', e => { const b = e.target.closest('.hold'); if (b) holdOn(b); });
for (const x of ['pointerup', 'pointercancel', 'pointerleave']) $('show').addEventListener(x, holdOff);
$('show').addEventListener('pointermove', e => { if (holdT && !document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.hold')) holdOff(); });
$('show').addEventListener('keydown', e => { if (e.target.classList?.contains('hold') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (!e.repeat) holdOn(e.target); } });
$('show').addEventListener('keyup', holdOff); $('show').addEventListener('contextmenu', e => e.preventDefault());
try { speechSynthesis.addEventListener('voiceschanged', () => paintClass()); } catch {}
