// AI 맞히기 놀이. 학생이 하나를 정하고 그림 힌트를 고르면 AI가 무엇인지 맞힌다. 틀리면 힌트를 더 준다
// Claude에게는 고른 힌트와 앞서 틀린 답만 보낸다. 학생이 정한 답, 학생 이름과 카드, 사진은 보내지 않는다. 묻는 단추는 선생님이 누른다
// 설정은 수업 화면 설정의 gset에 둔다: { how: 'pick' 그림에서 고르기 | 'mind' 마음속으로 정하기, first: 처음 묻기 전에 줄 힌트 수, kinds: [종류], words: [더 넣은 낱말] }
const GSMAX = 3, GSWORDS = 12, GSKINDS = Object.keys(GSQ.kind.opts);
function cleanGs(x) {
  const words = [...new Map((Array.isArray(x?.words) ? x.words : []).filter(w => typeof w === 'string').map(w => w.trim().replace(/\s+/g, ' ').slice(0, 12)).filter(w => symWord(w)).map(w => [symWord(w), w])).values()].slice(0, GSWORDS);
  const kinds = GSKINDS.filter(k => Array.isArray(x?.kinds) && x.kinds.includes(k)); return { how: x?.how === 'mind' ? 'mind' : 'pick', first: [2, 3, 4].includes(+x?.first) ? +x.first : 3, kinds: kinds.length || words.length > 1 && Array.isArray(x?.kinds) ? kinds : [...GSKINDS], words };
}
const gsSet = () => cleanGs(cls().gset);
const gsItem = w => { const k = symWord(w); return k && Object.hasOwn(GSW, k) ? GSW[k] : null; }, gsHas = (it, q, v) => !!it && (q === 'kind' ? it.k === v : (it[q] || '').split(' ').includes(v));
const gsPic = w => photoOf(w) || (Object.hasOwn(DR, symWord(w)) ? SQ(DR[symWord(w)]) : symOf(w));
const gsPool = (g = gsSet()) => [...new Map([...g.words, ...shuffle(Object.keys(GSW).filter(w => g.kinds.includes(GSW[w].k)))].map(w => [symWord(w), w])).values()];

/* ---------- 놀이의 흐름 ---------- */
// st: pick 정하기, clue 힌트 고르기, ask 묻기 전, say AI가 답함, end 끝
let gsCtl = null; // AI를 부르는 중이면 그것을 멈추는 손잡이. 답의 그림을 마저 받는 동안에도 남아 있다
const gsNew = () => ({ st: 'pick', pool: gsPool(), secret: '', sel: '', page: 0, clues: [], skip: [], hist: [], base: 0, deal: null, tries: [], busy: false, err: '', out: '', won: false }); // hist: 물은 차례, base: AI가 답하기 전에 물은 수. 그 앞으로는 되돌리지 않는다
const gsNow = () => S.live.guess ||= gsNew(), gsDrop = () => { gsCtl?.abort(); gsCtl = null; }, gsHalt = () => { if (S.live?.guess) S.live.guess.busy = false; gsDrop(); };
const gsAt = g => g.tries.at(-1), gsClue = c => GSQ[c.q].opts[c.v];
// 아직 묻지 않은 것. 앱에 있는 그림이면 그 그림에 맞는 힌트가 있는 물음만 한다
function gsLeft(g) {
  const it = gsItem(g.secret), kind = it ? it.k : g.clues.find(c => c.q === 'kind')?.v || ''; return ['kind', ...GSASK[kind]].filter(q => (q === 'kind' || !it || it[q]) && !g.clues.some(c => c.q === q) && !g.skip.includes(q));
}
const gsNeed = g => gsSet().first + g.tries.length, gsSlots = g => Math.max(g.clues.length, Math.min(gsNeed(g), g.clues.length + gsLeft(g).length));
// 힌트를 다 모았으면 묻기로, 아니면 다음 물음으로
function gsStep(g) {
  if (!g.clues.length && !gsLeft(g).length) g.skip = g.hist = []; // 모두 넘어갔으면 처음부터 다시 묻는다
  g.st = g.clues.length >= gsNeed(g) || !gsLeft(g).length ? 'ask' : 'clue'; g.page = 0; g.deal = null;
}
// 한 물음의 보기. 맞는 것이 첫 화면에 있게 하고 나머지는 섞는다. 같은 물음에서는 자리를 바꾸지 않는다
function gsDeal(g) {
  const q = gsLeft(g)[0], many = nowView().many, it = gsItem(g.secret); if (g.deal?.q === q && g.deal.many === many) return g.deal; const all = Object.keys(GSQ[q].opts), per = it ? many : { 2: 2, 3: 6, 4: 8 }[many]; g.page = 0;
  if (all.length <= per) return g.deal = { q, many, per, l: all }; if (!it) return g.deal = { q, many, per, l: all };
  const right = all.filter(v => gsHas(it, q, v)), one = shuffle(right)[0], rest = shuffle(all.filter(v => v !== one)); return g.deal = { q, many, per, l: [...shuffle([one, ...rest.slice(0, per - 1)]), ...rest.slice(per - 1)] };
}
const gsPage = (l, per, at) => { const n = Math.ceil(l.length / per) || 1, k = at % n; return { n, k, l: l.slice(k * per, k * per + per) }; };
const gsPickPer = () => ({ 2: 2, 3: 6, 4: 8 })[nowView().many], gsMoreB = p => p.n > 1 ? `<button type="button" class="line" data-s="more">다른 그림 보기 (${p.k + 1}/${p.n})</button>` : '';
const gsMark = g => g.won ? 'AI가 맞혔어요!' : 'AI가 맞히지 못했어요!';
const gsTold = g => g.won ? `힌트 ${g.clues.length}개를 보고 알아냈어요.` : `${g.secret ? `정답은 ${josa(g.secret, '이에요', '예요')}.` : '정답이 무엇인지 말해 볼까요?'} AI도 모를 때가 있어요.`;
function gsSay(g = gsNow()) {
  if (g.busy) return 'AI가 생각하고 있어요.'; if (g.st === 'pick') return gsSet().how === 'mind' ? '마음속으로 하나를 정해요. AI가 맞혀 볼 거예요.' : '하나를 골라요. AI가 맞혀 볼 거예요.';
  if (g.st === 'clue') return GSQ[gsDeal(g).q].ask; if (g.st === 'ask') return g.tries.length ? 'AI에게 다시 물어봐요.' : '힌트를 다 모았어요. AI에게 물어봐요.';
  if (g.st === 'say') { const t = gsAt(g); return `혹시 ${t.w}인가요? ${t.why}`.trim(); } return `${gsMark(g)} ${gsTold(g)}`;
}

/* ---------- 학생 화면 ---------- */
const gsChips = (g, slots) => `<ol class="gclues" aria-label="고른 힌트 ${g.clues.length}개">${g.clues.map(c => { const [t, s] = gsClue(c); return `<li>${img(s)}<span>${esc(t)}</span></li>`; }).join('')}${Array.from({ length: Math.max(0, (slots || 0) - g.clues.length) }, (_, i) => `<li class="none"><span>힌트 ${g.clues.length + i + 1}</span></li>`).join('')}</ol>`;
const gsMine = (g, open) => g.secret ? `<div class="gmine"><span class="small">내가 고른 것</span>${gsPic(g.secret) ? img(gsPic(g.secret)) : ''}<b>${esc(seen(g.secret))}</b>${open ? '' : '<span class="small">AI는 못 봐요</span>'}</div>` : '';
const gsTop = (g, slots) => `<div class="gtop${g.secret ? '' : ' solo'}">${gsMine(g)}${gsChips(g, slots)}</div>`;
const gsAskP = t => `<p class="big" id="askP" tabindex="-1">${esc(t)}</p>`, gsHear = '<button type="button" class="line" data-s="hear">다시 듣기</button>';
function gsView() {
  const L = S.live, g = gsNow(), back = g.hist.length > g.base || !g.base ? '<button type="button" class="line" data-s="prev">이전</button>' : '';
  if (g.st === 'pick' && gsSet().how === 'mind') return `<div class="page gmind">${img(BASE.로봇)}${gsAskP('마음속으로 하나를 정해요.')}<p class="hint">AI가 맞혀 볼 거예요. AI는 우리 마음을 알 수 없어서 힌트가 필요해요.</p></div><div class="acts">${gsHear}<button type="button" class="main" data-s="ok">정했어요</button></div>`;
  if (g.st === 'pick') { const p = gsPage(g.pool, gsPickPer(), g.page); return `${gsAskP('하나를 골라요. AI가 맞혀 볼 거예요.')}<div class="tiles opts gpick${p.l.length > 4 || p.n > 1 && gsPickPer() > 4 ? ' six' : ''}" style="--n:${Math.min(gsPickPer() / (gsPickPer() > 4 ? 2 : 1), Math.max(2, g.pool.length))}">${p.l.map(w => `<button type="button" class="tile opt" data-o="${esc(w)}" aria-pressed="${g.sel === w}">${img(gsPic(w))}<b>${esc(seen(w))}</b></button>`).join('')}</div><div class="acts">${gsMoreB(p)}<button type="button" class="main" data-s="ok"${g.sel ? '' : ' disabled'}>이걸로 할래요</button></div>`; }
  if (g.busy) return `${gsTop(g)}<div class="page gwait" id="gBusy">${img(BASE.로봇)}<p class="big" role="status">AI가 힌트를 보고 생각하고 있어요</p></div><div class="acts"><button type="button" class="line" data-s="stop">그만 묻기</button></div>`;
  if (g.st === 'clue') {
    const d = gsDeal(g), p = gsPage(d.l, d.per, g.page), n = p.l.length, all = d.per > 4 && d.l.length > 4;
    return `${gsTop(g, gsSlots(g))}<div class="ask">${gsAskP(GSQ[d.q].ask)}</div><div class="tiles opts${all ? ' six' : (p.n > 1 ? d.per : n) === 4 ? ' four' : ''}" style="--n:${all ? d.per / 2 : p.n > 1 ? d.per : n}">${p.l.map(v => { const [t, s] = GSQ[d.q].opts[v]; return `<button type="button" class="tile opt" data-o="${v}">${img(s)}<b>${esc(t)}</b></button>`; }).join('')}</div><div class="acts">${back}${gsHear}${gsMoreB(p)}<button type="button" class="line" data-s="skip">잘 모르겠어요</button></div>`;
  }
  if (g.st === 'ask') return `${gsTop(g)}<div class="page gwait">${img(BASE.로봇)}${gsAskP(g.tries.length ? 'AI에게 다시 물어볼까요?' : 'AI에게 이 힌트만 보내요')}${g.tries.length ? `<p class="hint">아니었던 답: ${esc(g.tries.map(t => t.w).join(', '))}</p>` : ''}</div>${g.err ? `<p class="warn" role="alert">${esc(g.err)}</p>` : ''}<div class="acts">${back}<button type="button" class="main" data-s="draw">선생님이 눌러 주세요: AI에게 물어보기</button></div>`;
  if (g.st === 'say') {
    const t = gsAt(g), yn = ['yes', 'no'].map(k => { const out = g.out === k, here = g.out && !out; return `<button type="button" class="tile opt row2${out ? ' out' : ''}${here ? ' here' : ''}" data-o="${k}"${out ? ' disabled' : ''}>${img(YESNO[k][1])}<b>${YESNO[k][0]}</b></button>`; }).join('');
    return `<div class="gsay${g.secret ? '' : ' solo'}"><div class="gans" id="gAns">${gsAnsPic(t)}<b>${esc(t.w)}</b><span class="small">AI의 답</span></div>${gsMine(g, true)}</div>${gsAskP(`혹시 ${t.w}인가요?`)}${t.why ? `<p class="hint gwhy">${esc(t.why)}</p>` : ''}<div class="tiles opts gyn" style="--n:2">${yn}</div><div class="acts">${gsHear}</div>`;
  }
  const many = L.who.filter(i => box.students.has(i)).length > 1;
  return `${gsAskP(gsMark(g))}<div class="gsay solo">${g.secret ? gsMine(g, true) : g.won && gsAt(g)?.w ? `<div class="gmine">${gsAnsPic(gsAt(g))}<b>${esc(gsAt(g).w)}</b></div>` : `<div class="gmine">${img(BASE.로봇)}</div>`}</div><p class="big2 gend">${esc(seen(gsTold(g)))}</p>${gsChips(g)}<p class="hint">AI가 한 말: ${g.tries.map((t, i) => `${esc(t.w)} ${g.won && i === g.tries.length - 1 ? '(맞아요)' : '(아니에요)'}`).join(', ')}</p><div class="acts"><button type="button" class="line" data-s="again">한 번 더 하기</button>${many ? '<button type="button" class="main" data-s="pass">다음 친구</button>' : ''}${L.ids.length > 1 ? `<button type="button" class="${many ? 'line' : 'main'}" data-s="home">다른 것 하기</button>` : ''}</div>`;
}
// 앱에 그림이 없는 답은 AI가 그려 보낸다. 그림이 오기 전에는 로봇이 자리를 지킨다
const gsAnsPic = t => gsPic(t.w) || t.svg ? img(gsPic(t.w) || t.svg) : `<span class="gnone">${img(BASE.로봇)}</span>`;

/* ---------- AI에게 묻기 ---------- */
const gsPrompt = g => `한국 초등학교 특수학급에서 학생들이 AI와 함께 하는 맞히기 놀이입니다. 학생이 하나를 정해 두고 그림 힌트를 골라 주었습니다. 힌트만 보고 무엇인지 하나만 맞힙니다. 학생들이 화면 앞에서 기다리고 있으므로 짧게 답합니다.

학생이 고른 힌트
${g.clues.map(c => `- ${GSQ[c.q].lab}: ${gsClue(c)[0]}`).join('\n')}
${g.tries.length ? `\n이미 말했는데 아니라고 한 답: ${g.tries.map(t => t.w).join(', ')}\n` : ''}
아래 순서와 형식으로만 답합니다.
<답>한 낱말</답>
<이유>어떤 힌트를 보고 그렇게 생각했는지 쉬운 해요체 한 문장</이유>
<그림><svg viewBox="0 0 200 200">…</svg></그림>

지키는 점
- 답은 한국 초등학생이 잘 아는 흔한 것의 이름 한 낱말로, 10자 안에서 씁니다. 상표나 캐릭터 이름, 실제 사람은 말하지 않습니다.
- 아니라고 한 답과 같은 것, 뜻이 같은 말은 다시 말하지 않습니다.
- 이유는 25자 안팎으로, 받은 힌트만 씁니다. 받지 않은 것을 아는 척하지 않습니다. 힌트가 서로 맞지 않아도 탓하지 않고 가장 가까운 것을 고릅니다.
- 그림은 답 하나만 크게, 굵은 윤곽선으로 그립니다. 받은 힌트의 색을 씁니다. 배경과 글자는 넣지 않습니다. 900자 안으로 씁니다.
- path, rect, circle, ellipse, line, polygon, g만 씁니다. style, script, image, foreignObject, 외부 주소, 애니메이션은 쓰지 않습니다.`;
const gsOne = (x, tag) => (new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`).exec(x)?.[1] || '').replace(/\*\*|<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
function gsRead(text) {
  const bare1 = t => t.replace(/^["'“‘(\s]+|["'”’).!?\s]+$/g, ''), w = bare1(bare1(gsOne(text, '답')).replace(/(?:입니다|이에요|예요|인가요|일까요)$/, '')).slice(0, 12), why = gsOne(text, '이유').slice(0, 60), raw = /<그림>([\s\S]*?)<\/그림>/.exec(text)?.[1]; return { w, why, svg: raw ? cleanSvg(raw, 200, 200) || '' : '' };
}
async function gsAsk() {
  const L = S.live, g = L?.guess; if (!g || g.busy || g.st !== 'ask' || !g.clues.length) return; gsDrop(); hush(); const ctl = gsCtl = new AbortController(), here = () => S.live === L && L.guess === g && L.item === 'guess' && !L.turn && !calmNow() && !skIs(); let t = null;
  Object.assign(g, { busy: true, err: '' }); paintShow();
  // 답과 이유가 오면 바로 보이고, 그림은 오는 대로 끼운다. 앱에 그림이 있으면 거기서 멈춘다
  const take = text => {
    if (ctl.signal.aborted || L.guess !== g) return; const x = gsRead(text);
    if (!t && x.w && /<\/이유>/.test(text)) { if (g.tries.some(y => symWord(y.w) === symWord(x.w))) throw { code: 'same' }; t = { w: x.w, why: x.why, svg: '' }; g.tries.push(t); Object.assign(g, { busy: false, st: 'say', out: '' }); if (here()) gsGo(); }
    if (t && !t.svg && x.svg) { t.svg = x.svg; if (here() && g.st === 'say' && gsAt(g) === t) { const el = $('gAns')?.firstElementChild; if (el) el.outerHTML = gsAnsPic(t); } }
    if (t && gsPic(t.w)) ctl.abort();
  };
  let bad = null; const safe = text => { try { take(text); } catch (e) { bad = e; ctl.abort(); } };
  try { const sample = await sampleP; if (!sample) throw { code: 'none' }; const { text } = await sample(gsPrompt(g), { ...BRAIN.swift.opt, cache: false, signal: ctl.signal, onText: u => safe(u.text) }); safe(text.includes('</이유>') ? text : text + '</이유>'); if (!t && !bad) throw { code: 'empty_completion' }; if (bad) throw bad; }
  catch (e) {
    const why = bad || e; if (!t && L.guess === g && gsCtl === ctl) { g.busy = false; if (why?.code !== 'cancelled') g.err = why?.code === 'same' ? 'AI가 앞에서 한 답을 또 말했습니다. 다시 눌러 주세요.' : why?.code === 'empty_completion' ? '답을 받지 못했습니다. 다시 눌러 주세요.' : WHY[why?.code] || '연결이 고르지 않습니다. 다시 눌러 주세요.'; if (here()) paintShow(); }
  }
  if (gsCtl === ctl) gsCtl = null;
}

/* ---------- 누르기 ---------- */
function gsGo(t = gsSay()) { paintShow(false); if (!scanning()) ($('askP') || $('show').querySelector('.body button'))?.focus({ preventScroll: true }); if (t) tell(t); }
// 학생의 대답이 그림과 뚜렷이 다르면 한 번 더 보게 한다. 확실하지 않으면 학생의 말을 따른다
function gsOff(g, k) {
  const a = symWord(g.secret), b = symWord(gsAt(g)?.w || ''), it = gsItem(g.secret); if (!a || !b) return false; const l = x => (x || '').split(' ').filter(Boolean), same = a === b || !!it && l(it.also).includes(b);
  if (k === 'no') return same; return !same && !!it && !l(it.near).includes(b) && !a.includes(b) && !b.includes(a) && Object.entries(GSW).some(([w, x]) => w !== a && (w === b || l(x.also).includes(b) || l(x.near).includes(b)));
}
function gsClick({ o, s }) {
  const L = S.live, g = gsNow(); if (s === 'hear') return void tell(gsSay(g));
  if (s === 'stop') { gsHalt(); return gsGo(''); } if (g.busy) return;
  if (s === 'again') { gsDrop(); hush(); L.guess = gsNew(); return gsGo(); } if (s === 'pass') { gsDrop(); hush(); L.guess = gsNew(); L.turn = true; return paintShow(); }
  if (s === 'more') { g.page++; hush(); paintShow(false); if (!scanning()) $('show').querySelector('[data-s=more]')?.focus({ preventScroll: true }); return; }
  if (g.st === 'pick') {
    if (o != null && g.pool.includes(o)) { g.sel = o; for (const x of $('show').querySelectorAll('[data-o]')) x.setAttribute('aria-pressed', x.dataset.o === o); const b = $('show').querySelector('[data-s=ok]'); if (b) b.disabled = false; return void tell(o); }
    if (s === 'ok' && (g.sel || gsSet().how === 'mind')) { hush(); g.secret = gsSet().how === 'mind' ? '' : g.sel; gsStep(g); return gsGo(`이제 힌트를 주세요. ${gsSay(g)}`); } return;
  }
  if (s === 'prev' && (g.st === 'clue' || g.st === 'ask')) {
    if (g.base && g.hist.length <= g.base) return; hush(); Object.assign(g, { err: '', page: 0, deal: null }); const q = g.hist.pop(); if (!q) { Object.assign(g, { st: 'pick', secret: '' }); return gsGo(); }
    g.clues = g.clues.filter(c => c.q !== q); g.skip = g.skip.filter(x => x !== q); g.st = 'clue'; return gsGo();
  }
  if (g.st === 'clue') {
    const { q } = gsDeal(g); if (s === 'skip') { hush(); g.skip = [...g.skip, q]; g.hist = [...g.hist, q]; gsStep(g); return gsGo(); }
    if (o != null && Object.hasOwn(GSQ[q].opts, o)) { g.clues.push({ q, v: o, k: lookKey() }); g.hist = [...g.hist, q]; gsStep(g); return gsGo(`${GSQ[q].opts[o][0]}. ${gsSay(g)}`); } return;
  }
  if (g.st === 'ask') { if (s === 'draw') gsAsk(); return; }
  if (g.st === 'say' && (o === 'yes' || o === 'no') && o !== g.out) {
    if (gsOff(g, o)) { g.out = o; return gsGo('두 그림이 같은지 다시 볼까요?'); } gsDrop(); hush(); g.out = '';
    if (o === 'yes') { Object.assign(g, { st: 'end', won: true }); gsKeep(g); return gsGo(); }
    g.base = g.hist.length; if (g.tries.length >= GSMAX || !gsLeft(g).length) { Object.assign(g, { st: 'end', won: false }); gsKeep(g); return gsGo(); }
    gsStep(g); return gsGo(`아니군요! AI도 틀릴 수 있어요. 힌트를 하나 더 주세요. ${gsSay(g)}`);
  }
}

/* ---------- 수업 기록으로 ---------- */
// 누가 무엇의 힌트로 무엇을 골랐는지 남긴다. 맞고 틀림은 매기지 않는다
const gsWhat = g => g.secret || (g.won && gsAt(g)?.w) || '마음속으로 정한 것';
function gsKeep(g) { const l = S.live.quiz ||= []; for (const k of new Set(g.clues.map(c => c.k))) l.push({ k, w: gsWhat(g), c: g.clues.filter(c => c.k === k).map(c => gsClue(c)[0]) }); S.live.quiz = l.slice(-40); }
const cleanQuiz = l => (Array.isArray(l) ? l : []).filter(isObj).map(x => x.g === 'ck' ? cleanCkOut(x) : x.g === 'stk' ? cleanSkOut(x) : x.g === 'ox' || x.g === 'act' ? { k: x.k, g: x.g, w: x.g === 'ox' ? '○× 답하기' : ACT, c: strs(Array.isArray(x.c) ? x.c : []).map(t => t.slice(0, x.g === 'ox' ? 160 : 240)).slice(0, 20) } : ({ k: x.k, w: String(x.w || '').slice(0, 20), c: (Array.isArray(x.c) ? x.c : []).filter(t => typeof t === 'string').map(t => t.slice(0, 40)).slice(0, 10), ...(x.g === 'pal' && { g: 'pal', q: (Array.isArray(x.q) ? x.q : []).filter(t => typeof t === 'string').map(t => t.slice(0, 20)).slice(0, 6) }) })).filter(x => (x.k === 'all' || box.students.has(x.k)) && x.w && (x.c.length || x.n)).slice(-40);
const gsOut = L => cleanQuiz(L?.quiz);
function gsRows(list, rows) {
  const by = {}, all = skJoin(ckJoin(cleanQuiz(list))); for (const x of all) if (!x.g) (by[x.k] ||= []).push(`${x.w}(${x.c.join(', ')})`);
  for (const [k, l] of Object.entries(by)) { const r = rows[k] ||= {}; r.memo = [r.memo, `AI 맞히기 놀이에서 고른 힌트: ${l.join(', ')}`].filter(Boolean).join('. ').slice(0, MEMO); }
  for (const x of all) if (x.g) { const r = rows[x.k] ||= {}; r.memo = [r.memo, x.g === 'ox' ? oxMemo(x, MEMO - (r.memo?.length || 0) - 2) : x.g === 'ck' ? ckMemo(x, MEMO - (r.memo?.length || 0) - 2) : x.g === 'act' ? acMemo(x, MEMO - (r.memo?.length || 0) - 2) : x.g === 'stk' ? skMemo(x, MEMO - (r.memo?.length || 0) - 2) : plMemo(x)].filter(Boolean).join('. ').slice(0, MEMO); } return rows;
}

/* ---------- 수업 화면에 넣기 ---------- */
const gsCard = c => { const g = gsSet(); return `<article class="card"><span class="tab">AI와 함께</span><h3>AI 맞히기 놀이</h3><div class="ths">${['코끼리', '사과', '버스', '우산'].map(w => img(gsPic(w))).join('')}</div><p class="sub">학생이 하나를 정하고 그림 힌트를 고르면 AI가 무엇인지 맞힙니다. Claude에게는 힌트와 틀린 답만 보냅니다. 묻기는 선생님이 누르며, 물을 때마다 Claude 사용량을 조금 씁니다.</p><p class="small">${g.how === 'mind' ? '마음속으로 정하기' : '그림에서 고르기'}, 힌트 ${g.first}개부터${g.words.length ? `, 더 넣은 낱말 ${g.words.length}개` : ''}</p><div class="row"><button type="button" class="chip" data-guess aria-pressed="${c.guess}">${c.guess ? '오늘 수업에 넣음' : '오늘 수업에 넣기'}</button><button type="button" class="line" data-guessset>놀이 설정</button></div></article>`; };

/* ---------- 놀이 설정 ---------- */
function gsDlg(kept) {
  if (!ready()) return; const d = kept || { ...gsSet(), text: gsSet().words.join(', ') }, was = JSON.stringify(gsSet()), words = () => cleanGs({ words: d.text.split(/[,\n，、]/) }).words, now = () => cleanGs({ ...d, words: words() }), moved = () => JSON.stringify(now()) !== was; let ctl = null, msg = '';
  const chips = (k, l) => l.map(([v, t]) => `<button type="button" class="chip" data-k="${k}" data-v="${v}">${t}</button>`).join('');
  const f = openDlg(`<h2>AI 맞히기 놀이 설정</h2><p class="sub">AI는 힌트만 보고 맞힙니다. 학생이 정한 답과 학생 이름은 Claude에게 보내지 않습니다.</p>
    <div class="f stack" style="gap:6px"><b>정하는 방법</b><div class="row" role="group" aria-label="정하는 방법">${chips('how', [['pick', '그림에서 고르기'], ['mind', '마음속으로 정하기']])}</div><p class="small" id="gH"></p></div>
    <div class="f stack" style="gap:6px"><b>처음 묻기 전에 줄 힌트</b><div class="row" role="group" aria-label="처음 묻기 전에 줄 힌트">${chips('first', [[2, '2개'], [3, '3개'], [4, '4개']])}</div><p class="small">적게 줄수록 AI가 자주 틀려서 힌트를 더 주게 됩니다. AI는 세 번까지 맞혀 봅니다.</p></div>
    <div class="stack" id="gPick"><div class="f stack" style="gap:6px"><b>고를 그림</b><div class="row" role="group" aria-label="고를 그림">${chips('kinds', GSKINDS.map(k => [k, `${GSQ.kind.opts[k][0]} 6개`]))}</div></div>
    <label class="f" for="gW">더 넣을 낱말<input id="gW" maxlength="160" autocomplete="off" value="${esc(d.text)}" placeholder="예: 공룡, 화산, 눈사람"></label><p class="small">쉼표로 나누어 ${GSWORDS}개까지 넣습니다. 학생이 좋아하는 것이나 요즘 배우는 낱말을 넣어 보세요.</p><div class="row gown" id="gOwn"></div></div>
    <div class="warn" id="gR" role="alert" hidden></div><p class="warn" id="gE" role="alert" hidden></p><p class="sub" id="gM" role="status"></p><div class="row" id="gB"></div>`, 'wide');
  const bad = t => { $('gE').textContent = t; $('gE').hidden = !t; }, blank = () => words().filter(w => !gsPic(w));
  const show = () => {
    if (!f.isConnected) return; for (const b of f.querySelectorAll('[data-k]')) b.setAttribute('aria-pressed', b.dataset.k === 'kinds' ? d.kinds.includes(b.dataset.v) : String(d[b.dataset.k]) === b.dataset.v);
    $('gH').textContent = d.how === 'mind' ? '그림 없이 정합니다. 정한 것을 기억하기 어려운 학생에게는 그림에서 고르기를 권합니다.' : '고른 그림이 화면 위에 남아 있어 보면서 힌트를 고를 수 있습니다. 특징에 맞는 힌트가 늘 하나는 보입니다.'; $('gPick').hidden = d.how === 'mind';
    const l = words(), none = blank().length; $('gOwn').innerHTML = l.map((w, i) => `<span class="gw">${gsPic(w) ? img(gsPic(w)) : ''}<span>${esc(w)}</span><button type="button" class="line" data-g="shot" data-i="${i}"${ctl ? ' disabled' : ''} aria-label="${esc(w)} ${photoOf(w) ? '사진 바꾸기' : '사진 넣기'}">${photoOf(w) ? '사진 바꾸기' : '사진 넣기'}</button></span>`).join(''); $('gM').textContent = msg;
    $('gB').innerHTML = `<button class="main"${ctl ? ' disabled' : ''}>저장</button><button type="button" class="line" data-g="try"${ctl ? ' disabled' : ''}>저장하고 해 보기</button>${ctl ? '<button type="button" class="line" data-g="stop">그만 그리기</button>' : none && d.how !== 'mind' ? `<button type="button" class="line" data-g="draw">없는 그림 ${none}장 그리기</button>` : ''}${CLOSE}`;
  };
  const save = after => { const n = now(); if (d.how !== 'mind' && !d.kinds.length && n.words.length < 2) return bad('고를 그림을 하나 이상 켜거나 낱말을 두 개 이상 넣어 주세요.'); guard($('gR'), { w: n.words.join(', ') }, '이대로 저장', v => { if (setCls({ gset: cleanGs({ ...d, words: v.w.split(', ') }) })) after(); }); };
  const draw = () => guard($('gR'), { w: words().join(', ') }, '이대로 그리기', async v => {
    d.text = $('gW').value = v.w; const list = blank().map(w => ({ w })); if (ctl || !list.length) return show(); ctl = new AbortController(); msg = '그림을 그리는 중입니다. 1~3분쯤 걸릴 수 있습니다. 창을 열어 두세요.'; show();
    try { const ok = await drawSyms(list, '', ctl.signal, show); msg = ok < list.length ? '그리지 못한 그림이 있습니다. 다시 눌러 주세요.' : '그림을 그렸습니다.'; } catch (e) { msg = e?.code === 'cancelled' ? '그리기를 멈췄습니다.' : WHY[e?.code] || '연결이 고르지 않습니다. 다시 눌러 주세요.'; } ctl = null; show();
  });
  f.oninput = e => { if (e.target.id !== 'gW') return; d.text = e.target.value; bad(''); if (!ctl) msg = ''; show(); };
  f.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const { k, v, g: a, i } = b.dataset; bad('');
    if (k === 'how') d.how = v; if (k === 'first') d.first = +v; if (k === 'kinds') d.kinds = d.kinds.includes(v) ? d.kinds.filter(x => x !== v) : GSKINDS.filter(x => x === v || d.kinds.includes(x)); if (k) return show();
    if (a === 'shot') return shotDlg({ w: words()[i], dirty: moved }, () => gsDlg(d)); if (a === 'draw') return draw(); if (a === 'stop') return ctl?.abort();
    if (a === 'try') return save(() => { closeDlg(); openShow(['guess'], todays().length === 1 ? todays() : [], true); });
  };
  f.onsubmit = e => { e.preventDefault(); if (!ctl) save(() => { closeDlg(); toast('놀이를 저장했습니다.'); }); };
  dlg.addEventListener('close', () => ctl?.abort(), { once: true }); keepText(f, () => gsDlg(d), moved); show();
}
