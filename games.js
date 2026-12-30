// 누르는 놀이. 저장한 의사소통판, 순서표, 이야기의 그림으로 문제를 낸다. Claude를 부르지 않는다
// 틀려도 X표나 벌점은 없다. 고른 것이 흐려져 고를 것이 줄고, 그래도 어려우면 맞는 답을 짚어 준다
// 수업에 넣은 놀이는 'listen/노트id'처럼 적는다
const GAMES = { listen: '듣고 고르기', match: '짝 맞추기', order: '순서 맞추기' }, ROUNDS = 6;
const gameIn = i => { const m = /^(listen|match|order)\/(.+)$/.exec(i || ''); return m && { type: m[1], id: m[2] }; };
const noteAt = i => { const id = gameIn(i)?.id || i, n = id === ALBUM.id ? ALBUM : box.saved.get(id); return n && { ...n, id }; };
const itemKind = i => { if (clipIn(i)) return clHere(i) ? 'clip' : ''; if (i === 'tale' || i === 'look' || i === 'guess' || i === 'check' || i === 'pal' || i === 'ox' || i === 'stick') return i; if (i === 'day') return ttToday(S.live?.who || todays()) ? 'day' : ''; if (i === 'first') return planToday(S.live?.who || todays()) ? 'first' : ''; const n = noteAt(i), g = gameIn(i); return !n ? '' : g ? (gameItems(n, g.type).length ? 'game' : '') : useKind(n); };
const itemTitle = i => { if (clipIn(i)) return `영상: ${clipOf(i)?.name || '지운 영상'}`; if (i === 'day') return '하루 일과표'; if (i === 'first') return '먼저, 나중에 판'; if (i === 'stick') return '스티커판'; if (i === 'look') return '돌아보기'; if (i === 'guess') return 'AI 맞히기 놀이'; if (i === 'check') return 'AI 말 확인하기 놀이'; if (i === 'pal') return 'AI 친구 만들기'; if (i === 'ox') return '○× 답하기'; const g = gameIn(i), n = noteAt(i); return !n ? '학생이 고르는 이야기' : g ? `${GAMES[g.type]}: ${n.title}` : n.title; };
const noStop = t => String(t || '').replace(/[.!?。\s]+$/, ''), shuffle = a => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };

// 문제로 쓸 수 있는 것. 듣고 고르기와 짝 맞추기는 그림이 있는 것만, 순서 맞추기는 세 장면부터
function gameItems(n, type) {
  if (n.album) { const l = type === 'order' ? [] : wordShots().map(([k, x]) => ({ say: x.w, svg: '@' + k, word: true })); return l.length < 2 ? [] : l; }
  const k = useKind(n); if (!k || k === 'act' && type === 'order') return []; const b = k === 'board' && board(n.text);
  if (type === 'order') { const l = b ? [] : pages(n.text, n.title).list.filter(x => x.say); return l.length < 3 ? [] : l.slice(0, 10).map(x => ({ say: x.say, svg: picFor(n, x) })); }
  const all = b ? b.cells.filter(c => c && !(n.mask || []).includes(symWord(c.w))).map(c => ({ say: c.w, svg: symOf(c.w), word: true })) : pages(n.text, n.title).list.filter(x => !x.k || x.k === 'opt').map(x => ({ say: x.say, svg: picFor(n, x) })), out = []; // 상황 연습에서는 고르는 방법만 문제로 낸다
  for (const x of all) if (x.say && x.svg && !out.some(y => norm(y.say) === norm(x.say) || y.svg === x.svg)) out.push(x);
  return out.length < 2 ? [] : out;
}
const gamesOf = n => Object.keys(GAMES).filter(t => gameItems(n, t).length);
const gameChips = (n, on) => { const l = gamesOf(n); return l.length ? `<div class="row"><span class="small">놀이로 넣기</span>${l.map(t => `<button type="button" class="chip" data-pick="${esc(`${t}/${n.id}`)}" aria-pressed="${on.includes(`${t}/${n.id}`)}">${GAMES[t]}</button>`).join('')}</div>` : '<p class="small">그림이 두 장 이상 준비되면 놀이로도 쓸 수 있습니다.</p>'; };

/* ---------- 문제 내기 ---------- */
const sameSay = (a, b) => norm(a.say) === norm(b.say);
function newGame(item) {
  const { type } = gameIn(item), items = gameItems(noteAt(item), type), q = items.map((_, i) => i), g = { item, type, items, q: type === 'order' ? q : shuffle(q).slice(0, ROUNDS), at: 0 }; deal(g); return g;
}
// 맞는 답 하나와 다른 것 몇 개를 섞는다. 순서 맞추기에서는 아직 놓지 않은 바로 다음 것들을 보인다
function deal(g) {
  const right = g.q[g.at], rest = g.type === 'order' ? g.q.slice(g.at + 1) : shuffle(g.items.map((_, i) => i).filter(i => i !== right));
  Object.assign(g, { opts: right == null ? [] : shuffle([right, ...rest.slice(0, nowView().many - 1)]), no: [], cue: false, right: false, hit: -1 });
}
function askText(g) {
  const x = g.items[g.q[g.at]]; if (!x) return '모두 했어요!';
  const p = gameIn(g.item).id === ALBUM.id ? '사진' : '그림'; return g.type === 'match' ? `이 ${p}의 짝은 무엇일까요?` : g.type === 'order' ? (g.at ? '그다음은 무엇일까요?' : '맨 처음은 무엇일까요?') : `${noStop(x.say)}${x.word ? ',' : '.'} 어느 ${p}일까요?`;
}
function gameView() {
  const L = S.live, g = L.game?.item === L.item ? L.game : (L.game = newGame(L.item)), a = g.items[g.q[g.at]], card = (x, tag = 'div') => `<${tag} class="tile">${img(x.svg)}<b>${esc(seen(x.say))}</b></${tag}>`;
  if (!a) return `<p class="big">모두 했어요!</p><div class="tiles small2">${g.q.map(i => card(g.items[i])).join('')}</div><div class="acts"><button type="button" class="line" data-s="again">한 번 더 하기</button>${L.ids.length > 1 ? '<button type="button" class="main" data-s="home">다른 것 하기</button>' : ''}</div>`;
  const put = g.type !== 'order' ? '' : `<ol class="placed" aria-label="맞춘 순서">${g.q.map((i, k) => { const on = k < g.at || (k === g.at && g.right), x = g.items[i]; return `<li class="${on ? 'on' : ''}">${on && x.svg ? img(x.svg, seen(x.say)) : ''}<span>${k + 1}</span></li>`; }).join('')}</ol>`;
  const opt = i => {
    const x = g.items[i], out = g.no.includes(i), yes = g.right && i === g.hit, here = g.cue && !g.right && sameSay(x, a), word = g.type !== 'listen' || yes || !x.svg;
    return `<button type="button" class="tile opt${out ? ' out' : ''}${yes ? ' yes' : ''}${here ? ' here' : ''}" data-o="${i}" aria-label="${esc(seen(x.say))}"${out || g.right ? ' disabled' : ''}>${yes ? '<i class="tag2">✓ 맞아요</i>' : here ? '<i class="tag2">여기예요</i>' : ''}${g.type === 'match' ? '' : img(x.svg)}${word ? `<b>${esc(seen(x.say))}</b>` : ''}</button>`;
  };
  return `${put || `<ol class="trail" aria-label="${g.q.length}개 가운데 ${g.at + 1}번째">${g.q.map((_, k) => `<li class="${k === g.at ? 'now' : k < g.at ? 'done' : ''}">${k < g.at ? '✓' : k + 1}</li>`).join('')}</ol>`}
    <div class="ask">${g.type === 'match' ? img(a.svg) : ''}<p class="big" id="askP" tabindex="-1">${esc(seen(askText(g)))}</p></div>
    <div class="tiles opts${g.type === 'match' ? ' words' : ''}${g.opts.length > 3 ? ' four' : ''}" style="--n:${g.opts.length}">${g.opts.map(opt).join('')}</div>
    <div class="acts">${g.right ? '<button type="button" class="main" data-s="next">다음</button>' : `<button type="button" class="line" data-s="hear">다시 듣기</button>${g.cue ? '' : '<button type="button" class="line" data-s="help">도와주세요</button>'}`}</div>`;
}

/* ---------- 고르기 ---------- */
function gameClick({ o, s }) {
  const L = S.live, g = L.game; if (!g) return; const a = g.items[g.q[g.at]], again = t => { paintShow(false); if (!scanning()) ($('show').querySelector('.body .main') || $('askP'))?.focus({ preventScroll: true }); if (t) tell(t); };
  if (s === 'hear') return void tell(askText(g));
  if (s === 'again') { L.game = null; return paintShow(true); }
  if (s === 'next') { hush(); g.at++; deal(g); return paintShow(true); }
  if (s === 'help' && a) { g.cue = true; return again('여기를 보세요.'); }
  if (o == null || !a || g.right || g.no.includes(+o)) return; const x = g.items[o]; if (!x) return;
  if (sameSay(x, a)) {
    // 고를 것이 하나뿐인 마지막 순서는 결과에 넣지 않는다
    if (g.opts.length > 1) (L.res ||= []).push({ k: L.kid && box.students.has(L.kid) ? L.kid : 'all', t: g.type, all: 1, self: g.no.length || g.cue ? 0 : 1 });
    g.right = true; g.hit = +o; return again(`${noStop(x.say)}. 맞아요!`);
  }
  g.no.push(+o); if (g.no.length > 1 || g.opts.length - g.no.length < 2) g.cue = true; again(`${noStop(x.say)}. 다시 골라 볼까요?`);
}

/* ---------- 결과를 수업 기록으로 ---------- */
const sumRes = list => { const m = new Map(); for (const { k, t, all, self } of list) { const y = m.get(k + '/' + t) || { k, t, all: 0, self: 0 }; y.all += all; y.self += self; m.set(k + '/' + t, y); } return [...m.values()]; };
// 선생님이 살펴보고 저장하도록 기록 창에 미리 적어 둘 내용
function resRows(res) {
  const out = {}; for (const r of sumRes(res || [])) if ((r.k === 'all' || box.students.has(r.k)) && Object.hasOwn(GAMES, r.t)) (out[r.k] ||= []).push(r);
  return Object.fromEntries(Object.entries(out).map(([k, l]) => { const all = l.reduce((n, r) => n + r.all, 0), self = l.reduce((n, r) => n + r.self, 0); return [k, { how: self / all >= 0.8 ? 'self' : 'help', help: [], memo: l.map(r => `${GAMES[r.t]} ${r.all}개 가운데 ${r.self}개를 혼자 고름`).join(', ').slice(0, 150) }]; }));
}
