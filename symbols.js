// 학생이 보는 자료 알아보기(의사소통판, 순서표, 이야기, 영상)와 낱말 그림
// 같은 낱말은 어느 판에서나 같은 그림을 쓴다. 그림은 pics 목록에 낱말마다 하나씩 넣는다
const SQ = b => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="400" height="400"><g stroke="#1d1b16" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">${b}</g></svg>`;
const MUG = (mouth, more = '') => `<circle cx="100" cy="104" r="66" fill="#ffd43b"/><circle cx="78" cy="92" r="4" fill="#1d1b16"/><circle cx="122" cy="92" r="4" fill="#1d1b16"/><path d="${mouth}" fill="none"/>${more}`;
const CUBE = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0-34 38-17 0 0-38-17z" fill="#f2fbff"/><path d="M-38-17 0 0v42l-38-17z" fill="#bfe3f2"/><path d="M38-17 0 0v42l38-17z" fill="#8fcdea"/></g>`;
const EYES = (a, b, y) => `<circle cx="${a}" cy="${y}" r="5" fill="#1d1b16"/><circle cx="${b}" cy="${y}" r="5" fill="#1d1b16"/>`;
const BASE = {
  더: SQ(`<circle cx="60" cy="106" r="18" fill="#e2452f"/><circle cx="98" cy="106" r="18" fill="#e2452f"/><path d="M22 120h114a57 52 0 0 1-114 0z" fill="#2f9be0"/><path d="M160 32v52M134 58h52" stroke="#1f8a4c" stroke-width="16"/>`),
  그만: SQ(`<path d="M66 16h68l50 50v68l-50 50H66l-50-50V66z" fill="#e2452f"/><path d="M68 112V72a8 8 0 0 1 16 0v26-40a8 8 0 0 1 16 0v38-34a8 8 0 0 1 16 0v38-24a8 8 0 0 1 16 0v48c0 24-14 38-34 38-18 0-28-8-38-26l-16-28a8 8 0 0 1 14-9z" fill="#fff" stroke-width="5"/>`),
  도와줘: SQ(`<g transform="scale(.85)">${PERSON(112, 66, '#14a3a3', '#3b2a20', ARM.up)}</g><path d="M140 28V10M157 34l13-13M163 51h18" stroke="#e2452f"/>`),
  봐: SQ(`<path d="M16 100q84-86 168 0-84 86-168 0z" fill="#fff"/><circle cx="100" cy="100" r="37" fill="#4a78ea"/><circle cx="100" cy="100" r="16" fill="#1d1b16"/><circle cx="113" cy="87" r="7" fill="#fff" stroke="none"/>`),
  물: SQ(`<path d="M56 82q22-12 44 0t44 0l-10 86H66z" fill="#7cc8ef"/><path d="M46 32h108l-18 138H64z" fill="none"/>`),
  얼음: SQ(CUBE(62, 122) + CUBE(138, 122) + CUBE(100, 62)),
  좋아: SQ(MUG('M72 116q28 34 56 0', '<path d="M160 60c-24-15-22-36-9-36 5 0 9 4 9 8 0-4 4-8 9-8 13 0 15 21-9 36z" fill="#e2452f"/>')),
  싫어: SQ(MUG('M76 136q24-24 48 0', '<path d="M22 74q-12 28 0 58M178 74q12 28 0 58" fill="none"/><path d="M68 76l18 6M132 76l-18 6"/>')),
  뭐야: SQ(`<path d="M62 74q0-40 40-40t40 36q0 24-26 36-14 6-14 28" stroke="#7a4fc9" stroke-width="22" fill="none"/><circle cx="102" cy="168" r="8" fill="#7a4fc9" stroke="#7a4fc9"/>`),
  쉬고싶어: SQ(`<path d="M46 160v18M154 160v18"/><rect x="42" y="46" width="116" height="86" rx="20" fill="#8d63dc"/><path d="M20 104a17 17 0 0 1 34 0v24h92v-24a17 17 0 0 1 34 0v56H20z" fill="#b9a0ee"/>`),
  화장실: SQ(`<rect x="52" y="20" width="96" height="54" rx="8" fill="#fff"/><path d="M46 92h108c0 36-18 52-36 58v28H82v-28c-18-6-36-22-36-58z" fill="#fff"/><ellipse cx="100" cy="92" rx="54" ry="15" fill="#bfe3f2"/>`),
  다했어: SQ(`<rect x="30" y="30" width="140" height="140" rx="18" fill="#fff"/><path d="m60 102 30 32 54-68" stroke="#1f8a4c" stroke-width="20" fill="none"/>`),
  네: SQ('<circle cx="100" cy="100" r="60" fill="none" stroke="#2151c4" stroke-width="22"/>'),
  아니: SQ('<path d="m48 48 104 104M152 48 48 152" stroke="#e2452f" stroke-width="24"/>'),
  아파: SQ(MUG('M78 138q22-20 44 0', '<path d="M118 34l40 34" stroke="#1d1b16" stroke-width="28"/><path d="M118 34l40 34" stroke="#f7dcae" stroke-width="18"/><path d="M70 104q-9 14 0 18 9-4 0-18z" fill="#2f9be0" stroke-width="3"/>')),
  고양이: SQ(`<path d="M64 140q36-16 72 0l10 50H54z" fill="#ef7d22"/><path d="M50 66 48 16l38 26zM150 66l2-50-38 26z" fill="#ef7d22"/><circle cx="100" cy="82" r="54" fill="#ef7d22"/>${EYES(80, 120, 76)}<path d="M94 92h12l-6 7zM100 99q-8 12-17 5M100 99q8 12 17 5" fill="none"/><path d="M36 86l24 6M36 104l24-4M164 86l-24 6M164 104l-24-4" stroke-width="4"/><path d="M58 128q42 26 84 0l3 16q-45 24-90 0z" fill="#2151c4"/>`),
  공룡: SQ(`<path d="M60 134q40-16 80 0l8 56H52z" fill="#3fae5a"/><path d="M80 34 100 8l20 26zM52 54l4-32 26 16zM148 54l-4-32-26 16z" fill="#ffd43b"/><circle cx="100" cy="84" r="54" fill="#3fae5a"/><ellipse cx="100" cy="106" rx="36" ry="24" fill="#a8e0b0"/>${EYES(78, 122, 74)}<path d="M84 112q16 12 32 0" fill="none"/><path d="M80 158h40M78 174h44" stroke="#a8e0b0"/>`),
  로봇: SQ(`<path d="M100 38V16"/><circle cx="100" cy="14" r="8" fill="#e2452f"/><rect x="46" y="38" width="108" height="82" rx="16" fill="#aab4c2"/><rect x="60" y="54" width="80" height="50" rx="10" fill="#d9f1fb"/>${EYES(82, 118, 74)}<path d="M84 90h32"/><path d="M36 66v26M164 66v26" stroke-width="12"/><path d="M56 130h88v58H56z" fill="#4a78ea"/><circle cx="100" cy="158" r="13" fill="#ffd43b"/>`),
  토끼: SQ(`<path d="M66 144q34-16 68 0l8 46H58z" fill="#fff"/><ellipse cx="76" cy="42" rx="15" ry="38" fill="#fff"/><ellipse cx="124" cy="42" rx="15" ry="38" fill="#fff"/><path d="M76 26v32M124 26v32" stroke="#f4a7b9" stroke-width="10"/><circle cx="100" cy="100" r="48" fill="#fff"/>${EYES(82, 118, 94)}<path d="M94 108h12l-6 7z" fill="#f4a7b9" stroke-width="4"/><path d="M100 116q-8 9-15 4M100 116q8 9 15 4" fill="none" stroke-width="4"/><path d="M62 142q38 20 76 0l3 14q-41 20-82 0z" fill="#e2452f"/>`),
  바다: SQ(`<rect x="10" y="10" width="180" height="180" rx="16" fill="#cdeefb"/><circle cx="146" cy="52" r="20" fill="#ffd43b"/><path d="M10 104q22-18 45 0t45 0 45 0 45 0v44H10z" fill="#2f9be0"/><path d="M10 146q90-26 180 0v28a16 16 0 0 1-16 16H26a16 16 0 0 1-16-16z" fill="#f3d9a0"/>`),
  숲: SQ(`<rect x="10" y="10" width="180" height="180" rx="16" fill="#dff3d8"/><path d="M62 128v44M140 122v50" stroke="#99592b" stroke-width="14"/><path d="M62 36 100 134H24z" fill="#1f8a4c"/><circle cx="140" cy="82" r="42" fill="#3fae5a"/><path d="M12 174h176" stroke="#1f8a4c"/>`),
  우주: SQ(`<rect x="10" y="10" width="180" height="180" rx="16" fill="#1e2a5a"/><circle cx="96" cy="108" r="40" fill="#ef7d22"/><path d="M36 134q-14 18 20 8 50-14 88-52 26-28-6-20" fill="none" stroke="#ffd43b" stroke-width="9"/><path d="M42 44v14M35 51h14M150 142v14M143 149h14M146 34v10M141 39h10" stroke="#fff" stroke-width="4"/>`),
  놀이터: SQ(`<rect x="10" y="10" width="180" height="180" rx="16" fill="#cdeefb"/><path d="M10 160h180v14a16 16 0 0 1-16 16H26a16 16 0 0 1-16-16z" fill="#8fd08a"/><path d="M52 62v104M86 62v104M52 88h34M52 112h34M52 136h34"/><path d="M44 62 69 32l25 30z" fill="#e2452f"/><path d="M88 74q46 12 58 56 6 24 32 24" fill="none" stroke="#1d1b16" stroke-width="24"/><path d="M88 74q46 12 58 56 6 24 32 24" fill="none" stroke="#ffd43b" stroke-width="13"/>`),
  그림그리기: SQ(`<rect x="20" y="36" width="126" height="136" rx="8" fill="#fff"/><circle cx="58" cy="78" r="17" fill="#ffd43b"/><path d="M34 152l34-44 22 26 16-18 26 36z" fill="#3fae5a"/><path d="M172 30 122 122l-4 26 22-14 52-92z" fill="#e2452f"/><path d="m122 122 18 12" fill="none"/>`),
  책읽기: SQ(`<path d="M14 58v104q48-12 86 12 38-24 86-12V58z" fill="#e2452f"/><path d="M100 58Q66 34 24 46v102q42-10 76 12z" fill="#fff"/><path d="M100 58q34-24 76-12v102q-42-10-76 12z" fill="#fff"/><path d="M42 74q20-4 40 5M42 98q20-4 40 5M42 122q20-4 40 5M158 74q-20-4-40 5M158 98q-20-4-40 5M158 122q-20-4-40 5" stroke="#2f9be0" fill="none"/>`),
  공부하기: SQ(`<rect x="26" y="22" width="112" height="156" rx="10" fill="#4a78ea"/><path d="M50 22v156" fill="none"/><rect x="68" y="48" width="52" height="34" rx="4" fill="#fff"/><path d="M152 34h28v104l-14 32-14-32z" fill="#ffd43b"/><path d="M152 56h28M152 138h28" fill="none"/>`),
  정리하기: SQ(`<circle cx="66" cy="74" r="28" fill="#e2452f"/><path d="M104 46h50v58h-50z" fill="#4a78ea"/><path d="M18 96h164l-16 82H34z" fill="#ef7d22"/><path d="M70 134h60" stroke-width="12"/>`),
  손씻기: SQ(`<path d="M22 44h78a38 38 0 0 1 38 38v10h-32V84a8 8 0 0 0-8-8H22z" fill="#aab4c2"/><path d="M62 44V22M42 22h40" fill="none" stroke-width="10"/><path d="M122 104v26" stroke="#2f9be0" stroke-width="16"/><path d="M34 158q28-32 70-22l50 4a11 11 0 0 1 0 22l-30 1 36 1a10 10 0 0 1 0 20l-62 3q-40 2-64-14z" fill="#f7c9a0"/><circle cx="166" cy="112" r="11" fill="#d9f1fb" stroke-width="4"/><circle cx="82" cy="116" r="8" fill="#d9f1fb" stroke-width="4"/>`),
  밥먹기: SQ(`<path d="M34 100q6-56 60-56t60 56z" fill="#fff"/><path d="M18 100h152q-4 62-48 76H66q-44-14-48-76z" fill="#2f9be0"/><path d="M74 26q-8-8 0-18M104 26q-8-8 0-18" fill="none"/><path d="M182 34v132" stroke-width="10"/><ellipse cx="182" cy="40" rx="11" ry="20" fill="#aab4c2"/>`),
  간식: SQ(`<path d="m116 72 14-34h38l14 34v106h-66z" fill="#cdeefb"/><path d="M116 72h66M130 38V20h38v18" fill="none"/><path d="M134 104h30v36h-30z" fill="#fff"/><circle cx="68" cy="122" r="52" fill="#d99a4e"/><g fill="#5a3418" stroke="none"><circle cx="50" cy="102" r="8"/><circle cx="84" cy="98" r="7"/><circle cx="70" cy="126" r="8"/><circle cx="44" cy="140" r="7"/><circle cx="94" cy="142" r="8"/></g>`),
  블록: SQ(`<path d="M36 98h20v14H36zM68 98h20v14H68zM114 98h20v14h-20zM146 98h20v14h-20zM76 24h20v14H76zM106 24h20v14h-20z" fill="#fff"/><rect x="24" y="110" width="74" height="66" rx="6" fill="#e2452f"/><rect x="102" y="110" width="74" height="66" rx="6" fill="#2f9be0"/><rect x="62" y="36" width="76" height="66" rx="6" fill="#ffd43b"/>`),
  공놀이: SQ(`<circle cx="100" cy="100" r="74" fill="#fff"/><path d="M100 26a74 74 0 0 1 64 37l-64 37z" fill="#e2452f"/><path d="M164 137a74 74 0 0 1-128 0l64-37z" fill="#2f9be0"/><path d="M36 63a74 74 0 0 0 0 74l64-37z" fill="#ffd43b"/>`),
  음악듣기: SQ(`<path d="M76 146V52l88-22v94" fill="none" stroke-width="13"/><path d="M76 78l88-22" fill="none" stroke-width="13"/><ellipse cx="54" cy="150" rx="25" ry="20" fill="#7a4fc9"/><ellipse cx="142" cy="128" rx="25" ry="20" fill="#7a4fc9"/>`),
  영상보기: SQ(`<rect x="14" y="40" width="172" height="120" rx="16" fill="#1e2a5a"/><rect x="30" y="56" width="140" height="88" rx="6" fill="#cdeefb"/><path d="M82 72v56l50-28z" fill="#e2452f"/>`)
};
// 같은 뜻으로 자주 쓰는 말에도 같은 그림을 보인다. 낱말마다 따로 그린 그림이 있으면 그것이 먼저다
for (const [to, l] of Object.entries({ 그림그리기: '그리기 색칠하기', 책읽기: '책 독서', 공부하기: '공부', 정리하기: '정리 정리정돈', 손씻기: '손닦기', 밥먹기: '밥 급식 점심', 간식: '간식먹기 과자', 블록: '블록놀이 블록쌓기', 공놀이: '공', 음악듣기: '음악 노래듣기', 영상보기: '영상 동영상보기', 쉬고싶어: '쉬기 휴식 쉬는시간' })) for (const w of l.split(' ')) BASE[w] ||= BASE[to];
const ALIAS = { 도와주세: '도와줘', 더주세: '더', 더줘: '더', 쉬: '쉬고싶어', 쉴래: '쉬고싶어', 쉬고싶: '쉬고싶어', 응: '네', 아니야: '아니', 끝: '다했어', 다했: '다했어', 그만할래: '그만', 뭐: '뭐야' };
const symWord = w => { const x = norm(w).replace(/[?!.,~\s]/g, '').replace(/(.)요$/, '$1'); return Object.hasOwn(ALIAS, x) ? ALIAS[x] : x; };
const symId = w => 'w' + hash(symWord(w));
const drawOf = w => box.pics.get(symId(w))?.svg || (Object.hasOwn(BASE, symWord(w)) ? BASE[symWord(w)] : ''), symOf = w => photoOf(w) || drawOf(w); // 사진이 있으면 사진이 먼저다. Claude에게 보여 줄 그림은 늘 drawOf에서만 가져온다

/* ---------- 글에서 학생이 쓸 자료 찾기 ---------- */
const PIC = /\(\s*그림\s*:\s*([^)]*)\)/g;
const bare = s => plainText(String(s).replace(PIC, ' ').replace(/<br\s*\/?>/gi, ' ')).replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').replace(/\s+/g, ' ').trim();
const picIn = s => [...String(s).matchAll(PIC)].map(m => m[1].trim()).filter(Boolean).join(', ');
function tables(text) {
  const out = []; let now = null, head = '';
  for (const raw of String(text).split('\n')) {
    const l = raw.trim(); if (/^#{1,6}\s/.test(l)) head = l;
    if (l[0] !== '|') { now = null; continue; }
    const c = l.replace(/^\||\|$/g, '').split('|').map(x => x.trim()); if (c.every(x => /^:?-+:?$/.test(x))) continue;
    if (!now) out.push(now = { head, rows: [] }); now.rows.push(c);
  }
  return out;
}
// 의사소통판: 칸이 거의 모두 "**낱말** (그림: …)"인 표
function board(text) {
  for (const t of tables(text)) {
    const all = t.rows.flat(), hit = c => /^\*\*[^*]+\*\*\s*(?:<br\s*\/?>)?\s*(?:\(\s*그림\s*:[^)]*\))?$/i.test(c), full = all.filter(Boolean);
    if (full.length < 4 || all.length > 30 || full.filter(hit).length / full.length < 0.7) continue;
    const cols = Math.max(...t.rows.map(r => r.length));
    return { cols, cells: t.rows.flatMap(r => Array.from({ length: cols }, (_, i) => r[i] ? { w: bare(r[i]).slice(0, 20), pic: picIn(r[i]) } : null)) };
  }
  return null;
}
const item = s => ({ pic: picIn(s), say: bare(s), sec: 5 });
function story(text) {
  const out = []; let now = null;
  for (const raw of String(text).split('\n')) {
    const l = raw.trim();
    if (/^#{1,6}\s*\d+\s*(?:장|쪽)(?:$|[\s.:)])/.test(l)) out.push(now = []);
    else if (/^#{1,6}\s/.test(l) || /^관련\s*:/.test(l)) now = null; else if (now && l) now.push(l);
  }
  const ok = out.map(p => ({ pic: picIn(p.join(' ')), say: p.map(bare).filter(Boolean).join(' '), sec: 7 })).filter(p => p.say).slice(0, 12); return ok.length > 1 ? ok : [];
}
function steps(text, title = '') {
  const part = /^#{1,6}[^\n]*순서표[^\n]*\n([\s\S]*?)(?=^#{1,6}\s|$(?![\s\S]))/m.exec(text)?.[1] || (/순서표/.test(title) ? text.split(/^#{1,6}[^\n]*선생님/m)[0] : ''), list = [...part.matchAll(/^\s*\d+[.)]\s+(.+)$/gm)].map(m => item(m[1])).filter(x => x.say);
  if (list.length > 1) return list.slice(0, 12);
  for (const t of tables(text)) {
    const [h, ...r] = t.rows; if (!/^\**(단계|순서|차례|번호)\**$/.test(h[0]) || r.length < 2) continue;
    const c = Math.max(1, h.findIndex((x, i) => i && /하는 일|할 일|활동|행동/.test(x))), out = r.map(x => item(x[c] || '')).filter(x => x.say); if (out.length > 1) return out.slice(0, 12);
  }
  return [];
}
function pages(text, title) { for (const [type, f] of [['act', acList], ['film', scenes], ['story', story], ['steps', steps]]) { const list = f(text, title); if (list.length) return { type, list }; } return null; }
const useKind = n => n.kind === 'mem' || n.kind === 'hub' || n.mem ? '' : acts(n.text).length ? 'act' : board(n.text) ? 'board' : pages(n.text, n.title)?.type || '';
const USE = { board: ['의사소통판', '그림판으로 보기'], steps: ['순서표', '그림 순서표로 보기'], story: ['이야기', '그림 이야기로 보기'], film: ['영상', '장면으로 보기'], act: ['상황 연습', '상황 연습으로 보기'] };
const openKind = id => { const n = box.saved.get(id), k = n && useKind(n); if (k === 'board') boardDlg(id); else if (k) playNote(id); };

/* ---------- 낱말 그림 그리기 ---------- */
const symPrompt = (list, fix) => `의사소통판과 그림 카드에 넣을 낱말 그림을 SVG로 그립니다. 말 대신 그림을 짚어 뜻을 전하는 한국 초등학생이 봅니다.

그릴 낱말
${list.map((c, i) => `${i + 1}. ${c.w}${c.pic ? ` (${c.pic})` : ''}`).join('\n')}
${fix ? `\n선생님이 고쳐 달라고 한 점: ${fix}\n${drawOf(list[0].w) ? `지금 그림\n${drawOf(list[0].w).slice(0, 6000)}\n` : ''}` : ''}
이미 쓰는 그림의 모습입니다. 선 굵기와 색감을 맞춥니다.
${BASE.물}
${BASE.좋아}

그리는 법
- 낱말마다 <그림 번호="1"><svg viewBox="0 0 200 200">…</svg></그림> 형식으로만 답합니다. 다른 글은 쓰지 않습니다.
- 그림 하나에 뜻 하나만 담습니다. 3cm 크기로 인쇄해도 알아볼 수 있게 크고 단순하게, 굵은 윤곽선으로 그립니다.
- 물건은 그 물건 하나만, 움직임은 그 행동을 하는 사람 한 명과 꼭 필요한 물건만 그립니다. 느낌은 얼굴로 나타냅니다.
- 배경은 비워 둡니다. 글자와 숫자는 넣지 않습니다. 비슷한 낱말끼리는 서로 헷갈리지 않게 그립니다.
- 실제 사람이나 널리 알려진 캐릭터를 따라 그리지 않습니다.
- path, rect, circle, ellipse, line, polygon, g만 씁니다. style, script, image, foreignObject, 외부 주소, 애니메이션은 쓰지 않습니다. 그림 하나는 1,500자 안으로 씁니다.`;
const drawn = text => [...text.matchAll(/<그림\s+번호\s*=\s*["“”']?(\d+)["“”']?\s*>([\s\S]*?)<\/그림>/g)];
async function drawSyms(list, fix, signal, tell) {
  let seen = 0, ok = 0;
  const take = text => { const got = drawn(text); for (const g of got.slice(seen)) { const c = list[g[1] - 1], svg = c && cleanSvg(g[2], 200, 200); if (svg && put('pics', { w: c.w, pic: c.pic || '', svg, at: Date.now() }, symId(c.w))) ok++; } if (got.length > seen) { seen = got.length; tell(ok); } };
  try { const sample = await sampleP; if (!sample) throw { code: 'none' }; take((await sample(symPrompt(list, fix), { ...BRAIN.deep.opt, cache: false, signal, onText: u => take(u.text) })).text); }
  catch (e) { if (e?.text) take(e.text); throw e; }
  return ok;
}
const symCell = (c, t = c.w) => `${symOf(c.w) ? `<img src="${esc(picSrc(symOf(c.w)))}" alt="">` : ''}<b>${esc(t)}</b>`;

// 의사소통판 준비: 그림 그리기, 칸 가리기, 인쇄
function boardDlg(id, on = -1) {
  const n0 = box.saved.get(id), b = n0 && board(n0.text); if (!b) return;
  let ctl = null, msg = '';
  const f = openDlg('<div id="bBox" class="stack"></div>', 'wide'), get = () => box.saved.get(id) || n0, words = [...new Map(b.cells.filter(Boolean).map(c => [symWord(c.w), c])).values()], blank = () => words.filter(c => !symOf(c.w));
  const show = () => {
    if (!f.isConnected) return; const mask = get().mask || [], c = b.cells[on], off = c && mask.includes(symWord(c.w)), left = blank().length;
    $('bBox').innerHTML = `<h2>${esc(get().title)}</h2><p class="sub">칸을 누르면 그림을 바꾸거나 사진을 넣고, 수업 화면에서 가릴 수 있습니다. 가려도 다른 칸의 자리는 그대로입니다.</p>
      <div class="board mini" style="--c:${b.cols}">${b.cells.map((x, i) => x ? `<button type="button" class="sym${mask.includes(symWord(x.w)) ? ' dim' : ''}" data-i="${i}" aria-pressed="${i === on}">${symCell(x)}</button>` : '<span></span>').join('')}</div>
      ${c ? `<div class="box pickd"><b>${esc(c.w)}</b>${photoOf(c.w) ? '<p class="small">우리 반 사진을 쓰고 있습니다. 사진을 빼면 그림이 다시 나옵니다.</p>' : `<div class="send"><input id="bWhy" maxlength="200" aria-label="그림에서 고칠 점" placeholder="고칠 점 (예: 컵을 더 크게)"><button type="button" class="line" data-b="redo"${ctl ? ' disabled' : ''}>${symOf(c.w) ? '다시 그리기' : '이 그림 그리기'}</button></div>`}<div class="row"><button type="button" class="line" data-b="shot"${ctl ? ' disabled' : ''}>${photoOf(c.w) ? '사진 바꾸거나 빼기' : '사진 넣기'}</button><button type="button" class="line" data-b="mask">${off ? '수업 화면에 다시 보이기' : '수업 화면에서 가리기'}</button></div></div>` : ''}
      <p class="sub" role="status">${esc(msg)}</p>
      <div class="row"><button type="button" class="main" data-b="show">수업 화면으로 열기</button>${left || ctl ? `<button type="button" class="line" data-b="draw">${ctl ? '그만 그리기' : `없는 그림 ${left}장 그리기`}</button>` : ''}<button type="button" class="line" data-b="print">판으로 인쇄</button><button type="button" class="line" data-b="cards">카드로 인쇄</button>${nameChip([get().title, ...words.map(z => z.w)], 'data-b')}${CLOSE}</div>`;
  };
  const draw = async (list, fix) => {
    if (ctl || !ready() || !list.length) return; ctl = new AbortController(); const all = list.slice(0, 12); msg = `그림을 그리는 중입니다. ${all.length}장에 1~3분쯤 걸릴 수 있습니다. 창을 열어 두세요.`; show();
    try { const ok = await drawSyms(all, fix, ctl.signal, k => { msg = `${all.length}장 가운데 ${k}장을 그렸습니다.`; show(); }); msg = ok < all.length ? `${all.length - ok}장은 그리지 못했습니다. 다시 눌러 주세요.` : '그림을 그렸습니다. 같은 낱말은 다른 판에서도 이 그림을 씁니다.'; }
    catch (e) { msg = e?.code === 'cancelled' ? '그리기를 멈췄습니다. 그린 그림은 남아 있습니다.' : WHY[e?.code] || '연결이 고르지 않습니다. 다시 눌러 주세요.'; }
    ctl = null; show();
  };
  f.onsubmit = e => { e.preventDefault(); if (b.cells[on] && $('bWhy')) draw([b.cells[on]], $('bWhy').value.trim()); };
  f.onclick = e => {
    const x = e.target.closest('button'); if (!x) return; const { i, b: a } = x.dataset, c = b.cells[on];
    if (i != null) { on = +i === on ? -1 : +i; return show(); }
    if (a === 'redo') draw([c], $('bWhy').value.trim());
    if (a === 'shot') return shotDlg({ w: c.w }, () => boardDlg(id, on));
    if (a === 'mask') { const { id: _, ...y } = get(), m = y.mask || [], k = symWord(c.w); put('saved', { ...y, mask: m.includes(k) ? m.filter(z => z !== k) : [...m, k] }, id); show(); }
    if (a === 'draw') ctl ? ctl.abort() : draw(blank());
    if (a === 'show') { closeDlg(); openShow([id]); }
    if (a === 'byname') { S.byName = !S.byName; x.setAttribute('aria-pressed', S.byName); }
    if (a === 'print') printPage(get().title, `<div class="pb" style="grid-template-columns:repeat(${b.cols},1fr)">${b.cells.map(z => `<div>${z ? symCell(z, onPaper(z.w)) : ''}</div>`).join('')}</div>`, onPaper(get().title));
    if (a === 'cards') printPage(get().title, `<div class="pb cut">${words.map(z => `<div>${symCell(z, onPaper(z.w))}</div>`).join('')}</div>`, onPaper(get().title));
  };
  const bye = () => { if (f.isConnected && dlg.open) return; dlg.removeEventListener('close', bye); ctl?.abort(); }; dlg.addEventListener('close', bye);
  show();
}
