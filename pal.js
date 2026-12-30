// AI 친구 만들기. 학생이 모습과 성격을 그림으로 고르면 AI가 그 설명대로 인사한다. 하나를 바꾸면 말이 어떻게 달라지는지 견주어 본다
// Claude에게는 고른 그림의 이름만 보낸다. 학생 이름과 카드, 사진은 보내지 않는다. 깨우는 단추는 선생님이 누른다
// 친구의 모습은 앱이 그린다. 고르는 대로 바로 바뀌고, 다시 만나도 늘 같은 모습이다
const PLC = { red: ['빨간색', '#ec6a57', '#fbc6bc'], orange: ['주황색', '#f59a3c', '#ffdcb3'], yellow: ['노란색', '#ffd43b', '#fff3b8'], green: ['초록색', '#56c072', '#c6efd0'], blue: ['파란색', '#5b97ee', '#cbe0fc'], purple: ['보라색', '#a07fe6', '#e0d3fa'], pink: ['분홍색', '#f793bb', '#fddbe7'], white: ['하얀색', '#ffffff', '#e6ecf4'] };
const plTwo = (l, r) => l + `<g transform="translate(200 0) scale(-1 1)">${r || l}</g>`, plNose = (y, c = K1) => `<path d="M92 ${y}h16l-8 8z" fill="${c}" stroke-width="4"/>`;
// 모습마다 [이름, 처음 색, 머리 뒤, 머리 앞]
const PLW = {
  cat: ['고양이', 'orange', (c, t) => plTwo(`<path d="M54 74 50 16l42 24z" fill="${c}"/><path d="M62 52 60 34l14 10z" fill="${t}" stroke="none"/>`), () => plNose(92, '#f4a7b9') + plTwo('<path d="M58 92 34 88M58 102l-24 4" stroke-width="4" fill="none"/>')],
  dog: ['강아지', 'yellow', () => '', (c, t) => `<ellipse cx="100" cy="108" rx="27" ry="18" fill="${t}"/><ellipse cx="100" cy="98" rx="9" ry="6" fill="${K1}" stroke="none"/>` + plTwo('<path d="M66 44Q26 36 24 84q2 26 22 24 18-22 20-64z" fill="#a9703f"/>')],
  rabbit: ['토끼', 'pink', (c, t) => plTwo(`<g transform="rotate(-24 78 62)"><ellipse cx="74" cy="32" rx="16" ry="34" fill="${c}"/><ellipse cx="74" cy="30" rx="6" ry="20" fill="${t}" stroke="none"/></g>`), () => plNose(93, '#e2607f')],
  bear: ['곰', 'red', (c, t) => plTwo(`<circle cx="60" cy="44" r="21" fill="${c}"/><circle cx="60" cy="44" r="9" fill="${t}" stroke="none"/>`), (c, t) => `<ellipse cx="100" cy="108" rx="25" ry="18" fill="${t}"/><ellipse cx="100" cy="98" rx="9" ry="6" fill="${K1}" stroke="none"/>`],
  dino: ['공룡', 'green', (c, t) => `<path d="M136 168q34 6 44-24-28 8-46-10z" fill="${c}"/><path d="M50 62 38 36l30 6 4-26 26 18 6-26 24 24 24-14-4 30 28 0-14 24z" fill="${t}"/>`, (c, t) => `<ellipse cx="100" cy="108" rx="38" ry="19" fill="${t}"/><g fill="${K1}" stroke="none"><circle cx="90" cy="99" r="3"/><circle cx="110" cy="99" r="3"/></g>`],
  robot: ['로봇', 'blue', () => `<path d="M100 40V20"/><circle cx="100" cy="17" r="9" fill="#ffd43b"/><path d="M42 74v26M158 74v26" stroke-width="16"/>`, (c, t) => `<rect x="60" y="56" width="80" height="60" rx="14" fill="${t}"/>`],
  penguin: ['펭귄', 'purple', () => '', () => `<path d="M100 66q-8-18-26-14-22 6-20 34 4 38 46 42 42-4 46-42 2-28-20-34-18-4-26 14z" fill="#fff" stroke-width="4"/><path d="M86 92h28l-14 12z" fill="#ffb01f" stroke-width="4"/>`],
  alien: ['외계인', 'white', () => plTwo('<path d="M80 44Q74 24 56 20" fill="none"/><circle cx="53" cy="19" r="9" fill="#ffd43b"/>'), () => plTwo('<circle cx="60" cy="62" r="5" fill="#56c072" stroke="none"/><circle cx="68" cy="52" r="3" fill="#56c072" stroke="none"/>')]
};
const plDot = (x, y, r = 6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${K1}" stroke="none"/>`, PLCHEEK = plTwo('<ellipse cx="66" cy="98" rx="9" ry="6" fill="#ff8fa3" stroke="none"/>'), plArc = (x, y, up) => `<path d="M${x - 9} ${y}q9 ${up ? -11 : 11} 18 0" fill="none"/>`;
const PLEYE = { '': plDot(80, 80) + plDot(120, 80), kind: plDot(80, 80) + plDot(120, 80) + PLCHEEK, brave: plDot(80, 82) + plDot(120, 82) + '<path d="M69 65q9-8 20-3M131 65q-9-8-20-3" fill="none"/>', fun: plDot(80, 80, 7) + plArc(120, 82, true), calm: plArc(80, 78) + plArc(120, 78), ask: plTwo(`<circle cx="80" cy="78" r="12" fill="#fff" stroke-width="4"/>`) + plDot(81, 78, 7) + plDot(121, 78, 7) + '<g fill="#fff" stroke="none"><circle cx="84" cy="75" r="3"/><circle cx="124" cy="75" r="3"/></g>', shy: plTwo('<circle cx="80" cy="80" r="10" fill="#fff" stroke-width="4"/>') + plDot(76, 84, 5) + plDot(116, 84, 5) + PLCHEEK, sleep: plArc(80, 80) + plArc(120, 80) };
const PLMOUTH = { '': '<path d="M90 106q10 9 20 0" fill="none"/>', kind: '<path d="M86 105q14 14 28 0" fill="none"/>', brave: '<path d="M84 104h32q-2 17-16 17t-16-17z" fill="#fff" stroke-width="5"/>', fun: '<path d="M86 104h28q-2 12-14 12t-14-12z" fill="#7a2230" stroke-width="5"/><path d="M96 113v7q0 7 6 7t6-7v-8z" fill="#ff8fa3" stroke-width="4"/>', calm: '<path d="M91 107q9 6 18 0" fill="none"/>', ask: `<ellipse cx="100" cy="110" rx="6" ry="7" fill="#7a2230" stroke-width="4"/>`, shy: '<path d="M90 109q5-6 10 0t10 0" fill="none" stroke-width="5"/>', sleep: `<ellipse cx="100" cy="109" rx="5" ry="4" fill="#7a2230" stroke-width="4"/>` };
// 꾸미기. 몸 색과 비슷하면 묻히므로 붉은 몸에는 파란 것을 단다
const PLD = {
  hat: ['모자', d => `<path d="M62 48q4-36 38-36t38 36z" fill="${d}"/><path d="M56 48q44-12 98 4" fill="none" stroke-width="13"/><path d="M58 48q44-12 94 4" fill="none" stroke="${d}" stroke-width="4"/><circle cx="100" cy="12" r="6" fill="#fff"/>`],
  bow: ['리본', d => `<g transform="translate(134 44) rotate(24)"><path d="M0 0l-30-17v34zM0 0l30-17v34z" fill="${d}"/><circle r="9" fill="#ffd43b"/></g>`],
  glass: ['안경', () => '<g fill="#d9f1fb" fill-opacity=".55" stroke-width="6"><circle cx="78" cy="80" r="19"/><circle cx="122" cy="80" r="19"/><path d="M97 78q3-4 6 0M59 78l-9-4M141 78l9-4" fill="none"/></g>'],
  crown: ['왕관', () => '<g transform="translate(24 12) scale(.76)"><path d="M66 48 58 12l24 16 18-22 18 22 24-16-8 36q-34-10-68 0z" fill="#ffcf24"/><g stroke-width="3"><circle cx="100" cy="32" r="5" fill="#e2452f"/><circle cx="78" cy="37" r="4" fill="#2f9be0"/><circle cx="122" cy="37" r="4" fill="#2f9be0"/></g></g>'],
  scarf: ['목도리', d => `<path d="M112 138l20 4 2 40-22 2z" fill="${d}"/><path d="M58 128q42 22 84 0l3 15q-45 24-90 0z" fill="${d}"/><path d="M116 168l17-1" stroke="#fff" fill="none"/>`],
  flower: ['꽃', () => `<g transform="translate(62 50)" stroke-width="4">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-13" rx="9" ry="11" fill="#ff8fc0" transform="rotate(${a})"/>`).join('')}<circle r="8" fill="#ffd43b"/></g>`],
  none: ['이대로 좋아요', () => '']
};
// 잘하는 일. 손에 드는 물건으로 보인다. 셋째 것이 있으면 손에는 그것을 든다
const PLG = {
  story: ['이야기 들려주기', '<path d="M14 58v104q48-12 86 12 38-24 86-12V58z" fill="#e2452f"/><path d="M100 58Q66 34 24 46v102q42-10 76 12z" fill="#fff"/><path d="M100 58q34-24 76-12v102q-42-10-76 12z" fill="#fff"/><path d="M100 128c-34-20-30-46-14-46 8 0 14 7 14 13 0-6 6-13 14-13 16 0 20 26-14 46z" fill="#f793bb"/>'],
  quiz: ['수수께끼 내기', '<rect x="26" y="18" width="148" height="164" rx="20" fill="#cbe0fc"/><path d="M68 78q0-34 34-34t34 30q0 20-22 30-12 6-12 24" stroke="#1d1b16" stroke-width="26" fill="none"/><path d="M68 78q0-34 34-34t34 30q0 20-22 30-12 6-12 24" stroke="#7a4fc9" stroke-width="16" fill="none"/><circle cx="102" cy="156" r="11" fill="#7a4fc9"/>'],
  move: ['몸 움직이기', `<path d="M30 40q-12 16-6 34M170 40q12 16 6 34" fill="none" stroke="#e2452f"/>${PERSON(100, 66, '#14a3a3', '#3b2a20', ARM.up)}`, inner(BASE.공놀이)],
  rhyme: ['말놀이하기', inner(BASE.음악듣기)],
  know: ['신기한 것 알려 주기', '<path d="M126 126l48 50" stroke-width="30"/><path d="M126 126l48 50" stroke="#a9703f" stroke-width="18"/><circle cx="84" cy="84" r="62" fill="#d9f1fb" stroke-width="12"/><path d="M84 46l11 24 26 3-19 18 5 26-23-13-23 13 5-26-19-18 26-3z" fill="#ffd43b"/>'],
  rest: ['함께 쉬기', '<path d="M52 150a36 36 0 0 1-2-72 50 50 0 0 1 94-10 41 41 0 0 1 6 82z" fill="#cbe0fc"/><path d="M74 104q9 11 18 0M110 104q9 11 18 0M94 126q8 6 16 0" fill="none"/><path d="M150 18h22l-22 26h22" fill="none" stroke="#7a4fc9"/>']
};
const PLM = { kind: '다정해요', brave: '씩씩해요', fun: '재미있어요', calm: '차분해요', ask: '궁금한 게 많아요', shy: '수줍어요' };
const PLN = {
  콩이: '<path d="M60 40q46-34 84 2t10 86q-28 48-74 32t-22-54q16-16 6-34t-4-32z" fill="#56c072"/><path d="M84 58q22-14 40 0" fill="none" stroke="#fff"/>', 별이: '<path d="M100 16l25 54 59 7-43 41 11 59-52-29-52 29 11-59-43-41 59-7z" fill="#ffd43b"/>', 달이: '<path d="M122 20a82 82 0 1 0 58 122 66 66 0 0 1-58-122z" fill="#ffe37a"/>', 솜이: '<path d="M54 152a36 36 0 0 1 2-72 48 48 0 0 1 90-8 41 41 0 0 1 2 80z" fill="#fff"/>',
  방울이: '<path d="M100 36V18"/><path d="M40 146q14-18 14-52 0-50 46-50t46 50q0 34 14 52z" fill="#ffcf24"/><path d="M84 152a16 16 0 0 0 32 0z" fill="#e2452f"/>', 초코: '<rect x="46" y="18" width="108" height="164" rx="12" fill="#7d4a21"/><path d="M100 22v96M50 70h100" fill="none" stroke="#4d2b10"/><path d="M40 112l20 12 20-12 20 12 20-12 20 12 20-12v60a12 12 0 0 1-12 12H52a12 12 0 0 1-12-12z" fill="#e2452f"/>',
  딸기: '<path d="M100 60c52-20 84 8 70 54-12 40-44 70-70 74-26-4-58-34-70-74-14-46 18-74 70-54z" fill="#e8455a"/><path d="M100 62Q74 74 52 50q28-2 34-14l14 10 14-10q6 12 34 14-22 24-48 12zM100 46V20" fill="#3fae5a"/><path d="M66 100v8M100 96v8M134 100v8M82 130v8M118 130v8" stroke="#fff"/>', 토리: '<path d="M52 92q-4 60 48 94 52-34 48-94z" fill="#c98a4b"/><path d="M36 92q0-54 64-54t64 54q-64 18-128 0zM100 38V16" fill="#7d4a21"/>'
};
const plName = w => Object.hasOwn(PLN, w) ? SQ(PLN[w]) : gsPic(w) || '';
// 고른 것으로 친구를 그린다. face를 주면 성격과 다른 표정(잠든 얼굴)으로 그린다
function plArt(l0 = {}, face = l0.mood || '') {
  const l = {}; for (const [k, o] of [['who', PLW], ['color', PLC], ['deco', PLD], ['mood', PLM], ['good', PLG]]) if (Object.hasOwn(o, l0[k])) l[k] = l0[k];
  if (face !== 'sleep' && !Object.hasOwn(PLM, face)) face = '';
  const w = Object.hasOwn(PLW, l.who) ? l.who : 'alien', [, own, back, front] = PLW[w], [, c, t] = PLC[l.color] || PLC[own], d = ['red', 'orange', 'pink'].includes(l.color || own) ? '#2f6fe0' : '#e2452f', robot = w === 'robot', prop = PLG[l.good]?.[2] || PLG[l.good]?.[1], arm = p => `<path d="${p}" fill="none" stroke-width="25"/><path d="${p}" fill="none" stroke="${c}" stroke-width="13"/>`;
  const wave = face !== 'sleep' && l.mood, body = robot ? `<rect x="66" y="126" width="68" height="56" rx="10" fill="${c}"/><circle cx="100" cy="156" r="10" fill="#ffd43b"/>` : `<path d="M66 128q34-12 68 0l10 48q-44 16-88 0z" fill="${c}"/><ellipse cx="100" cy="158" rx="23" ry="19" fill="${w === 'penguin' ? '#fff' : t}" stroke="none"/>`;
  return SQ(`${back(c, t)}${arm(wave ? 'M136 142q24-6 30-34' : 'M136 140q16 8 18 24')}${prop ? '' : arm('M64 140q-16 8-18 24')}<ellipse cx="78" cy="183" rx="17" ry="9" fill="${w === 'penguin' ? '#ffb01f' : t}"/><ellipse cx="122" cy="183" rx="17" ry="9" fill="${w === 'penguin' ? '#ffb01f' : t}"/>${body}${robot ? `<rect x="46" y="38" width="108" height="92" rx="22" fill="${c}"/>` : `<ellipse cx="100" cy="84" rx="54" ry="50" fill="${c}"/>`}${front(c, t)}${PLEYE[face] || PLEYE['']}<g transform="translate(0 ${{ penguin: 6, dog: 5, bear: 5, dino: 5 }[w] || 0})">${PLMOUTH[face] || PLMOUTH['']}</g>${PLD[l.deco]?.[1](d) || ''}${prop ? `${arm('M64 142q-10 4-16 12')}<g transform="translate(4 122) scale(.34)"><g stroke-width="11">${prop}</g></g>` : ''}${face === 'sleep' ? '<path d="M158 44h20l-20 24h20M182 18h12l-12 15h12" fill="none" stroke="#7a4fc9" stroke-width="5"/>' : ''}`);
}

/* ---------- 고르는 것 ---------- */
const PLS = ['who', 'color', 'deco', 'mood', 'good', 'name'], PLMAX = 8, PLNAMES = 12;
const PLQ = {
  who: { ask: '누구를 닮은 친구예요?', lab: '모습', opts: () => Object.keys(PLW), say: v => PLW[v][0] },
  color: { ask: '무슨 색이에요?', lab: '색', opts: () => Object.keys(PLC), say: v => PLC[v][0] },
  deco: { ask: '무엇을 달아 줄까요?', lab: '꾸민 것', opts: () => Object.keys(PLD), say: v => PLD[v][0] },
  mood: { ask: '어떤 친구예요?', lab: '성격', opts: () => Object.keys(PLM), say: v => PLM[v] },
  good: { ask: '무엇을 잘해요?', lab: '잘하는 일', opts: () => Object.keys(PLG), say: v => PLG[v][0] },
  name: { ask: '이름이 뭐예요?', lab: '이름', opts: () => plNames(), say: v => v }
};
// 성격과 잘하는 일을 AI에게 풀어 주는 말
const PLHOW = {
  kind: '상대의 마음을 살피는 부드러운 말', brave: '짧고 힘찬 말', fun: '흉내 내는 말이나 가벼운 말장난이 든 말', calm: '서두르지 않는 조용한 말', ask: '묻는 말과 놀라는 말이 섞인 말', shy: '조심스럽고 짧은 말',
  story: '아주 짧은 이야기 하나를 세 줄로 나누어 처음, 가운데, 끝을 들려줍니다', quiz: '초등학교 저학년이 맞힐 수 있는 쉬운 수수께끼입니다. <하나>에는 문제, <둘>에는 힌트, <셋>에는 정답을 씁니다', move: '앉아서도 할 수 있는 쉬운 동작 세 가지를 하나씩 함께 하자고 합니다. 할 수 있는 만큼만 해도 됩니다', rhyme: '흉내 내는 말이 되풀이되어 따라 하기 좋은 짧은 말놀이를 세 줄로 합니다', know: '널리 알려진 확실한 사실 하나만 쉬운 말로 세 줄에 나누어 알려 줍니다. 확실하지 않은 숫자나 이야기는 쓰지 않습니다', rest: '천천히 숨을 쉬고 몸을 편하게 하는 말을 세 줄로 합니다'
};
const PLHALF = '<path d="M100 60c-14-30-66-26-66 18 0 40 46 60 66 84 20-24 66-44 66-84 0-44-52-48-66-18z" fill="#ec6a57"/>';
// 친구에게 물어보는 것. [학생이 누르는 말, 그림]. ai는 AI가 지은 답, 나머지는 앱이 정해 둔 답을 쓴다
const PLT = {
  show: { ai: 1, r: g => PLG[g.l.good][0], t: g => ({ story: '이야기 들려주세요', quiz: '수수께끼 내 주세요', move: '같이 움직여요', rhyme: '말놀이해요', know: '신기한 것 알려 주세요', rest: '같이 쉬어요' })[g.l.good], p: g => SQ(PLG[g.l.good][1]) },
  like: { ai: 1, r: () => '좋아하는 것', t: () => '무엇을 좋아해요?', p: () => SQ(PLHALF) },
  cheer: { ai: 1, r: () => '힘이 나는 말', t: () => '힘이 나는 말 해 주세요', p: () => BASE.좋아 },
  human: { r: () => '사람인지', t: () => '사람이에요?', p: () => SQ(`${PERSON(66, 62, '#14a3a3', '#3b2a20', ARM.rest)}<path d="M124 66q0-26 26-26t26 24q0 15-17 23-9 4-9 17" fill="none" stroke="#7a4fc9" stroke-width="13"/><circle cx="150" cy="130" r="5" fill="#7a4fc9" stroke="#7a4fc9"/>`), say: ['아니요, 저는 사람이 아니에요. 컴퓨터로 만든 AI예요.', '아니, 나는 사람이 아니야. 컴퓨터로 만든 AI야.'] },
  secret: { r: () => '비밀을 말해도 되는지', t: () => '비밀을 말해도 돼요?', p: () => SQ('<path d="M62 92V66a38 38 0 0 1 76 0v26" fill="none" stroke-width="16"/><rect x="38" y="88" width="124" height="94" rx="16" fill="#ffcf24"/><circle cx="100" cy="126" r="12" fill="#1d1b16"/><path d="M100 130v26" stroke-width="13"/>'), say: ['이름이나 전화번호는 저에게 말하지 마세요. 속상한 일은 선생님이나 가족에게 말해요.', '이름이나 전화번호는 나에게 말하지 마. 속상한 일은 선생님이나 가족에게 말해.'] },
  wrong: { r: () => '틀릴 때도 있는지', t: () => '틀릴 때도 있어요?', p: () => SQ('<path d="M34 104 62 134 104 74" fill="none" stroke="#1f8a4c" stroke-width="16"/><path d="M122 92l46 46M168 92l-46 46" stroke="#e2452f" stroke-width="16"/>'), say: ['네, 저도 틀릴 때가 있어요. 잘 모르겠으면 선생님과 함께 확인해요.', '응, 나도 틀릴 때가 있어. 잘 모르겠으면 선생님과 함께 확인해.'] }
};
// AI와 이어지지 않거나 알맞지 않은 말이 왔을 때 대신 하는 말. [해요체, 친구 말투]
const PLOWN = {
  hi: { kind: ['만나서 정말 반가워요.', '만나서 정말 반가워.'], brave: ['오늘도 힘차게 해 봐요!', '오늘도 힘차게 해 보자!'], fun: ['저랑 있으면 웃음이 날 거예요!', '나랑 있으면 웃음이 날 거야!'], calm: ['천천히 이야기해 봐요.', '천천히 이야기하자.'], ask: ['저는 궁금한 게 정말 많아요!', '나는 궁금한 게 정말 많아!'], shy: ['조금 떨리지만 반가워요.', '조금 떨리지만 반가워.'] },
  like: { story: ['저는 이야기를 좋아해요. 무엇을 좋아해요?', '나는 이야기를 좋아해. 너는 무엇을 좋아해?'], quiz: ['저는 수수께끼를 좋아해요. 무엇을 좋아해요?', '나는 수수께끼를 좋아해. 너는 무엇을 좋아해?'], move: ['저는 춤을 좋아해요. 무엇을 좋아해요?', '나는 춤을 좋아해. 너는 무엇을 좋아해?'], rhyme: ['저는 재미있는 말을 좋아해요. 무엇을 좋아해요?', '나는 재미있는 말을 좋아해. 너는 무엇을 좋아해?'], know: ['저는 새로운 것을 좋아해요. 무엇을 좋아해요?', '나는 새로운 것을 좋아해. 너는 무엇을 좋아해?'], rest: ['저는 조용한 시간을 좋아해요. 무엇을 좋아해요?', '나는 조용한 시간을 좋아해. 너는 무엇을 좋아해?'] },
  cheer: ['천천히 해도 괜찮아요. 지금도 잘하고 있어요.', '천천히 해도 괜찮아. 지금도 잘하고 있어.'],
  show: {
    story: [['작은 씨앗이 땅속에서 잠을 잤어요.', '비가 오고 해가 반짝 떴어요.', '씨앗은 예쁜 꽃이 되었어요!'], ['작은 씨앗이 땅속에서 잠을 잤어.', '비가 오고 해가 반짝 떴어.', '씨앗은 예쁜 꽃이 되었어!']], quiz: [['비가 올 때 펴고, 비가 그치면 접어요. 무엇일까요?', '손에 들고 머리 위로 써요.', '정답은 우산이에요!'], ['비가 올 때 펴고, 비가 그치면 접어. 무엇일까?', '손에 들고 머리 위로 써.', '정답은 우산이야!']],
    move: [['두 손을 머리 위로 올려요.', '어깨를 으쓱으쓱 움직여요.', '손뼉을 세 번 쳐요. 짝짝짝!'], ['두 손을 머리 위로 올리자.', '어깨를 으쓱으쓱 움직이자.', '손뼉을 세 번 치자. 짝짝짝!']], rhyme: [['깡충깡충, 토끼가 뛰어요.', '살금살금, 고양이가 걸어요.', '깡충깡충, 살금살금, 모두 모여요!'], ['깡충깡충, 토끼가 뛰어.', '살금살금, 고양이가 걸어.', '깡충깡충, 살금살금, 모두 모여!']],
    know: [['문어는 다리가 여덟 개예요.', '심장은 세 개나 있어요!', '우리 심장은 하나예요. 정말 신기해요.'], ['문어는 다리가 여덟 개야.', '심장은 세 개나 있어!', '우리 심장은 하나야. 정말 신기해.']], rest: [['코로 천천히 숨을 들이쉬어요.', '입으로 후 하고 내쉬어요.', '어깨의 힘을 살짝 빼요.'], ['코로 천천히 숨을 들이쉬자.', '입으로 후 하고 내쉬자.', '어깨의 힘을 살짝 빼자.']]
  },
  bye: ['오늘 만나서 반가웠어요. 이제 옆에 있는 친구에게도 인사해 볼까요?', '오늘 만나서 반가웠어. 이제 옆에 있는 친구에게도 인사해 볼까?']
};

/* ---------- 설정과 저장 ---------- */
// 설정은 수업 화면 설정의 pset: { ask: [학생이 고를 것], tone: '' 해요체 | 'pal' 친구 말투, names: [더 넣을 이름] }
const plWord = w => typeof w === 'string' ? w.replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 8) : '';
const cleanPset = x => { const ask = PLS.filter(k => Array.isArray(x?.ask) && x.ask.includes(k)); return { ask: ask.length ? ask : [...PLS], tone: x?.tone === 'pal' ? 'pal' : '', names: [...new Set((Array.isArray(x?.names) ? x.names : []).map(plWord).filter(Boolean))].slice(0, PLNAMES) }; };
const plSet = () => cleanPset(cls().pset), plTone = () => plSet().tone === 'pal' ? 1 : 0;
// 등록한 학생 이름과 같은 이름은 친구 이름으로 내놓지 않는다
const plNames = () => { const l = [...new Set([...plSet().names, ...Object.keys(PLN)])].filter(w => !hide(w).n); return l.length ? l : ['친구']; };
// 만든 친구: { i, at, l: 고른 것, n: 이름, tone, hi, like, cheer, show: [세 줄], own: [앱에 있는 말을 쓴 줄] }. 학생의 친구는 학생 카드의 pals, 반 전체의 친구는 수업 화면 설정의 pals에 둔다
const plLine = (t, n = 70) => typeof t === 'string' ? t.replace(/\s+/g, ' ').trim().slice(0, n) : '';
function cleanPal(x) {
  if (!isObj(x) || !isObj(x.l) || !goodId(String(x.i || ''))) return null; const l = {}, n = plWord(x.n); for (const [k, o] of [['who', PLW], ['color', PLC], ['deco', PLD], ['mood', PLM], ['good', PLG]]) { if (typeof x.l[k] !== 'string' || !Object.hasOwn(o, x.l[k])) return null; l[k] = x.l[k]; }
  const show = (Array.isArray(x.show) ? x.show : []).map(t => plLine(t)).filter(Boolean).slice(0, 3), o = { i: String(x.i), at: Number(x.at) || 0, l, n, tone: x.tone ? 1 : 0, hi: plLine(x.hi), like: plLine(x.like), cheer: plLine(x.cheer), show, own: ['hi', 'like', 'cheer', 'show'].filter(k => Array.isArray(x.own) && x.own.includes(k)) }; return n && o.hi && o.like && o.cheer && show.length ? o : null;
}
const cleanPals = l => [...new Map((Array.isArray(l) ? l : []).map(cleanPal).filter(Boolean).map(p => [p.i, p])).values()].slice(0, PLMAX);
const plList = k => cleanPals(k === 'all' ? cls().pals : box.students.get(k)?.pals);
const plPut = (k, l) => { if (k === 'all') return setCls({ pals: l }); const c = box.students.get(k); if (!c) return false; const { pals, ...x } = c; return put('students', { ...x, ...(l.length && { pals: l }) }, k); };
const plKids = () => [...rows('students').reverse().map(s => s.id), 'all'].filter(k => plList(k).length), plWho = k => k === 'all' ? '반 전체' : box.students.get(k)?.alias || '';

/* ---------- 흐름 ---------- */
// st: start 만든 친구가 있을 때, pick 고르기, change 바꿀 것 고르기, ask 깨우기 전, meet 만남, twin 바꾸기 전과 뒤, bye 인사
const plCtls = new Map(), plKeyNow = () => lookKey();
const plNew = (st = '') => { const s = plSet(), l = {}, any = k => shuffle(PLQ[k].opts())[0]; for (const k of PLS) if (!s.ask.includes(k)) l[k] = any(k); return { st: st || 'pick', l, mine: [], at: 0, page: 0, one: '', busy: false, err: '', pal: null, next: null, was: null, line: 'hi', i: 0, sel: '', no: -1, k: plKeyNow() }; };
const plSteps = () => plSet().ask;
function plNow() { const L = S.live, k = plKeyNow(), all = L.pal ||= {}; return all[k] ||= plNew(plList(k).length ? 'start' : 'pick'); }
const plBusy = (L = S.live) => Object.values(L?.pal || {}).some(g => g.busy), plHalt = () => { for (const c of plCtls.values()) c.abort(); plCtls.clear(); for (const g of Object.values(S.live?.pal || {})) { if (g.busy && g.st !== 'ask') plDone(g); g.busy = false; } };
const plPer = () => ({ 2: 2, 3: 6, 4: 8 })[nowView().many], plQs = () => ({ 2: 2, 3: 3, 4: 6 })[nowView().many];
const plStep = g => g.one || plSteps()[g.at], plHas = (g, k) => g.l[k] != null;
const plSaid = (p, line, i = 0) => PLT[line]?.say ? PLT[line].say[p.tone] : line === 'show' ? p.show[i] || '' : p[line] || '';
function plSay(g = plNow()) {
  if (g.busy && g.st === 'ask') return 'AI가 할 말을 생각하고 있어요.'; if (g.st === 'start') return '전에 만든 친구를 다시 만날까요? 새 친구를 만들까요?'; if (g.st === 'pick') return PLQ[plStep(g)].ask; if (g.st === 'change') return '무엇을 바꾸어 볼까요?';
  if (g.st === 'ask') return `${josa(g.l.name, '을', '를')} 깨워 볼까요?`; if (g.st === 'twin') return '하나를 바꾸었더니 말이 달라졌어요. 누르면 다시 들려줘요.'; if (g.st === 'bye') return PLOWN.bye[g.pal.tone]; return plSaid(g.pal, g.line, g.i);
}

/* ---------- 학생 화면 ---------- */
const plPic = (g, cls1 = '', face) => `<div class="plme ${cls1}">${img(plArt(g.l, face))}${g.l.name ? `<b>${esc(seen(g.l.name))}</b>` : ''}</div>`;
const plOptPic = (g, k, v) => k === 'name' ? plName(v) : k === 'good' ? SQ(PLG[v][1]) : plArt({ ...(k !== 'who' && { who: g.l.who }), color: g.l.color, ...(k !== 'deco' && k !== 'who' && { deco: g.l.deco }), [k]: v });
const plTiles = (l, cls1, n) => `<div class="tiles opts ${cls1}" style="--n:${n}">${l.join('')}</div>`;
const plChips = g => `<ol class="gclues" aria-label="고른 것">${PLS.filter(k => plHas(g, k)).map(k => `<li${g.was?.k === k ? ' class="new"' : ''}>${plOptPic(g, k, g.l[k]) ? img(plOptPic(g, k, g.l[k])) : ''}<span>${esc(seen(PLQ[k].say(g.l[k])))}</span></li>`).join('')}</ol>`;
const plTrail = g => `<ol class="trail" aria-label="${plSteps().length}개 가운데 ${g.at + 1}번째">${plSteps().map((k, i) => `<li class="${i === g.at ? 'now' : i < g.at ? 'done' : ''}">${i < g.at ? '✓' : i + 1}</li>`).join('')}</ol>`;
const plBub = (t, cls1 = '') => `<div class="plsay ${cls1}"><p>${esc(seen(t))}</p></div>`;
function plView() {
  const L = S.live, g = plNow(), hear = '<button type="button" class="line" data-s="hear">다시 듣기</button>', key = plKeyNow();
  if (g.st === 'start') { const all = plList(key), pg = gsPage(all, { 2: 2, 3: 3, 4: 4 }[nowView().many], g.page); return `${gsAskP('다시 만날 친구를 골라요')}${plTiles(pg.l.map(p => `<button type="button" class="tile opt" data-o="${esc(p.i)}">${img(plArt(p.l))}<b>${esc(seen(p.n))}</b></button>`), pg.l.length === 4 ? 'four' : pg.l.length === 1 ? 'one' : '', pg.l.length)}<div class="acts">${gsMoreB(pg)}<button type="button" class="main" data-s="new">새 친구 만들기</button></div>`; }
  if (g.st === 'pick') {
    const k = plStep(g), all = PLQ[k].opts(), pg = gsPage(all, plPer(), g.page), many = pg.n > 1 ? plPer() : pg.l.length;
    return `${g.one ? '' : plTrail(g)}<div class="plbox${plHas(g, 'who') ? '' : ' solo'}">${plHas(g, 'who') ? plPic(g) : ''}<div class="plpick">${gsAskP(PLQ[k].ask)}${plTiles(pg.l.map(v => { const p = plOptPic(g, k, v); return `<button type="button" class="tile opt${g.one && g.l[k] === v ? ' here' : ''}" data-o="${esc(v)}">${p ? img(p) : ''}<b>${esc(seen(PLQ[k].say(v)))}</b></button>`; }), many > 4 ? 'six' : many === 4 ? 'four' : '', many > 4 ? many / 2 : many)}</div></div><div class="acts">${g.at || g.one ? '<button type="button" class="line" data-s="prev">이전</button>' : ''}${hear}${gsMoreB(pg)}</div>`;
  }
  if (g.st === 'change') { const pg = gsPage(plSteps(), plPer(), g.page), n = pg.l.length; return `<div class="plbox">${plPic(g)}<div class="plpick">${gsAskP('무엇을 바꾸어 볼까요?')}${plTiles(pg.l.map(k => `<button type="button" class="tile opt" data-o="${k}">${plOptPic(g, k, g.l[k]) ? img(plOptPic(g, k, g.l[k])) : ''}<b>${PLQ[k].lab}</b><span class="small">${esc(seen(PLQ[k].say(g.l[k])))}</span></button>`), n > 4 ? 'six' : n === 4 ? 'four' : '', n > 4 ? 3 : n)}</div></div><div class="acts"><button type="button" class="line" data-s="prev">이전</button>${gsMoreB(pg)}</div>`; }
  if (g.st === 'ask' && g.busy) return `<div class="page gwait" id="plBusy">${img(plArt(g.l, 'sleep'))}<p class="big" role="status">AI가 ${esc(seen(g.l.name))}의 말을 생각하고 있어요</p></div><div class="acts"><button type="button" class="line" data-s="stop">그만 깨우기</button></div>`;
  if (g.st === 'ask') return `<div class="plbox">${plPic(g, '', 'sleep')}<div class="plpick">${gsAskP(`${josa(seen(g.l.name), '을', '를')} 깨워 볼까요?`)}<p class="hint plkey">AI에게 이 설명만 보내요. AI는 설명을 보고 말을 지어요.</p>${plChips(g)}</div></div>${g.err ? `<p class="warn" role="alert">${esc(g.err)}</p>` : ''}<div class="acts"><button type="button" class="line" data-s="prev">이전</button>${g.err ? '<button type="button" class="line" data-s="plain">선생님: 앱에 있는 말로 만나기</button>' : ''}<button type="button" class="main" data-s="draw">선생님이 눌러 주세요: 깨우기</button></div>`;
  if (g.st === 'twin') {
    const side = (p, k, t) => `<button type="button" class="tile opt pltw" data-o="${k}" aria-pressed="${g.sel === k}"><span class="ptag">${t}</span>${img(plArt(p.l))}<b>${esc(seen(g.was.k === 'name' ? p.n : PLQ[g.was.k].say(p.l[g.was.k])))}</b><span class="plq">${esc(seen(p.hi))}</span></button>`;
    return `${gsAskP('하나를 바꾸었더니 말이 달라졌어요')}<div class="tiles opts pltwin" style="--n:2">${side(g.pal, 'old', '바꾸기 전')}${side(g.next, 'new', '바꾼 뒤')}</div><p class="hint">${g.busy ? '다른 말도 준비하고 있어요.' : '어느 친구와 이야기할까요?'}</p><div class="acts"><button type="button" class="main" data-s="ok"${g.sel && !g.busy ? '' : ' disabled'}>이 친구로 할래요</button></div>`;
  }
  const p = g.pal, me = { l: { ...p.l, name: p.n } };
  if (g.st === 'bye') {
    const many = L.who.filter(i => box.students.has(i)).length > 1;
    return `<div class="plbox">${plPic(me)}<div class="plpick">${plBub(PLOWN.bye[p.tone])}${plChips(me)}<p class="hint plkey">${p.own.includes('hi') ? '앱에 있던 말로 이야기했어요.' : '내가 고른 설명을 보고 AI가 말을 지었어요.'}</p></div></div><div class="acts"><button type="button" class="line" data-s="back">다시 이야기하기</button><button type="button" class="line" data-s="new">새 친구 만들기</button>${many ? '<button type="button" class="main" data-s="pass">다음 사람</button>' : ''}${L.ids.length > 1 ? `<button type="button" class="${many ? 'line' : 'main'}" data-s="home">다른 것 하기</button>` : ''}</div>`;
  }
  const pg = gsPage(Object.keys(PLT), plQs(), g.page), more = g.line === 'show' && g.i < p.show.length - 1, q = p.l.good === 'quiz' && p.show.length > 1, next = !q ? '다음 말 듣기' : g.i === p.show.length - 2 ? '정답 듣기' : '힌트 듣기';
  return `<div class="plbox">${plPic(me)}<div class="plpick">${plBub(plSaid(p, g.line, g.i))}${more ? `<div class="acts plmore"><button type="button" class="main" data-s="next">${next}</button></div>` : ''}${g.busy ? '<p class="hint" role="status">다른 말도 준비하고 있어요.</p>' : ''}<div class="tiles opts plask" style="--n:${Math.min(3, plQs())}">${pg.l.map(k => `<button type="button" class="tile row2${g.line === k ? ' here' : ''}" data-o="${k}"${g.busy && PLT[k].ai ? ' disabled' : ''}>${img(PLT[k].p(me))}<b>${esc(PLT[k].t(me))}</b></button>`).join('')}</div></div></div>${p.own.includes(g.line) ? '<p class="hint">앱에 있던 말이에요. AI가 지은 말이 아니에요.</p>' : ''}<div class="acts">${hear}${gsMoreB(pg).replace('다른 그림 보기', '다른 것 물어보기')}<button type="button" class="line" data-s="change"${g.busy ? ' disabled' : ''}>하나 바꿔 보기</button><button type="button" class="line" data-s="bye"${g.busy ? ' disabled' : ''}>인사하고 마치기</button></div>`;
}

/* ---------- AI에게 묻기 ---------- */
const plPrompt = (l, tone) => `한국 초등학교 특수학급에서 학생이 그림 카드를 골라 AI 친구를 만들었습니다. 학생이 고른 설명대로 이 친구가 되어 할 말을 적습니다. 학생이 화면 앞에서 기다리고 있으므로 짧게 답합니다.

학생이 고른 설명
${PLS.map(k => `- ${PLQ[k].lab}: ${k === 'deco' && l.deco === 'none' ? '없음' : PLQ[k].say(l[k])}${k === 'mood' ? ` (${PLHOW[l.mood]})` : ''}`).join('\n')}

아래 순서와 형식으로만 답합니다.
<인사>처음 만나는 인사와 이름, 성격이 드러나는 말. 두 문장</인사>
<취향>좋아하는 것 하나를 말하고, 무엇을 좋아하는지 되묻는 말. 두 문장</취향>
<응원>힘이 나는 말. 한두 문장</응원>
<하나>…</하나>
<둘>…</둘>
<셋>…</셋>
<하나>, <둘>, <셋>에는 잘하는 일을 보여 줍니다. ${PLHOW[l.good]}.

지키는 점
- 말투는 ${tone ? '또래 친구끼리 쓰는 다정한 반말입니다. 명령하는 말은 쓰지 않습니다' : '쉬운 해요체입니다'}. 성격이 모든 말에 드러나게 합니다.
- 한 칸은 40자를 넘지 않습니다. 초등학교 저학년이 아는 낱말만 쓰고, 한 문장에 한 가지만 말합니다. 소리 내어 읽으므로 그림 문자, 영어, 괄호, 글자 꾸미기는 쓰지 않습니다.
- 사람인 척하지 않습니다. 가족, 집, 학교가 있거나 먹고 자고 아픈 것처럼 말하지 않습니다.
- 늘 곁에 있겠다거나 둘만의 비밀이라는 말, 사랑한다는 말은 하지 않습니다.
- 학생의 이름, 나이, 사는 곳, 가족, 몸이나 장애를 묻거나 짐작하지 않습니다.
- 무섭거나 놀리거나 재촉하는 말은 하지 않습니다. 못 해도 괜찮다는 마음이 느껴지게 합니다.
- 상표나 널리 알려진 캐릭터, 실제 사람은 말하지 않습니다.`;
// 학생에게 들려주기에 알맞지 않은 말. 걸리면 앱에 있는 말로 바꾼다
const PLBAD = /사랑해|비밀|전화번호|주소|몇 살|어디(?:에)? 살|영원히|언제까지나|(?:늘|항상|언제나) (?:곁|옆|함께 있)|둘만|(?:저는|나는|난|전) (?:진짜 )?사람(?:이에요|이야|입니다)|(?:엄마|아빠)(?:가|는|랑|와)|죽[었이여]|피가 나|때리|때려|바보|멍청|못생|https?:|[A-Za-z]{3,}/;
const plOk = t => !!t && t.length <= 80 && /[가-힣]/.test(t) && !PLBAD.test(t) && !risks(t).length;
function plRead(text, l) {
  const one = tag => gsOne(text, tag).replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F]/gu, '').replace(/^["“]|["”]$/g, '').trim(), pick = t => plOk(t) ? plLine(t, 80) : '', show = ['하나', '둘', '셋'].map(one).map(pick), a = /정답은 ([가-힣 ]{1,10}?)(?:이에요|예요|이야|야|입니다)/.exec(show[2])?.[1]?.trim();
  return { hi: pick(one('인사')), like: pick(one('취향')), cheer: pick(one('응원')), show: show.every(Boolean) && !(l.good === 'quiz' && (!/정답/.test(show[2]) || a && (show[0].includes(a) || show[1].includes(a)))) ? show : [] };
}
// 받은 말로 친구를 만든다. 빠졌거나 알맞지 않은 줄은 앱에 있는 말로 채우고 표시해 둔다
const plOwnLine = (k, l, n, tone) => k === 'hi' ? `${tone ? '안녕! 나는' : '안녕하세요! 저는'} ${tone ? josa(n, '이야', '야') : josa(n, '이에요', '예요')}. ${PLOWN.hi[l.mood][tone]}` : k === 'cheer' ? PLOWN.cheer[tone] : PLOWN[k][l.good][tone];
function plFill(p) { for (const k of ['hi', 'like', 'cheer', 'show']) if (!p[k]?.length) { p[k] = plOwnLine(k, p.l, p.n, p.tone); p.own = [...new Set([...(p.own || []), k])]; } return p; }
const plFrom = (g, x = {}) => { const { name, ...l } = g.l; return { i: g.was ? g.pal.i : nid('p'), at: Date.now(), l, n: name, tone: plTone(), hi: x.hi || '', like: x.like || '', cheer: x.cheer || '', show: x.show || [], own: [] }; };
function plKeep(k, p) { if (!S.live || S.live.from) return; const l = plList(k), i = l.findIndex(x => x.i === p.i); plPut(k, (i < 0 ? [p, ...l] : l.map((x, j) => j === i ? p : x)).slice(0, PLMAX)); }
// 말이 모두 왔을 때. 견주어 보는 중이면 학생이 고른 뒤에 저장한다
function plDone(g) { const p = g.st === 'twin' ? g.next : g.pal; g.busy = false; if (!p) return; plFill(p); if (g.st !== 'twin') plKeep(g.k, p); }
function plMet(g, p) {
  const L = S.live; if (g.was) { g.next = p; Object.assign(g, { st: 'twin', sel: '' }); plNote(g, `${PLQ[g.was.k].lab}: ${PLQ[g.was.k].say(g.was.v)}에서 ${PLQ[g.was.k].say(g.l[g.was.k])}`); return; }
  Object.assign(g, { pal: p, st: 'meet', line: 'hi', i: 0, page: 0 }); (L.pals ||= []).push({ k: g.k, w: p.n, c: g.mine, q: [], g: 'pal' }); g.no = L.pals.length - 1; g.mine = [];
}
async function plWake(plain) {
  const L = S.live, g = L && plNow(), k = g?.k; if (!g || g.busy || g.st !== 'ask' || PLS.some(x => g.l[x] == null)) return; hush();
  if (plain) { g.err = ''; plMet(g, plFrom(g)); plDone(g); return plGo(); }
  plCtls.get(k)?.abort(); const ctl = new AbortController(); plCtls.set(k, ctl); const here = () => S.live === L && L.pal[k] === g && L.item === 'pal' && !L.turn && !calmNow() && !skIs() && plKeyNow() === k, mine = () => S.live === L && plCtls.get(k) === ctl; let p = null;
  Object.assign(g, { busy: true, err: '' }); paintShow();
  // 인사가 오면 바로 보이고, 나머지 말은 오는 대로 채운다
  const take = (text, end) => { if (!mine()) return; const x = plRead(text, g.l); if (!p && (/<\/인사>/.test(text) || end) && (x.hi || /<인사>/.test(text))) { p = plFrom(g, { hi: x.hi }); if (!x.hi) { p.hi = plOwnLine('hi', p.l, p.n, p.tone); p.own = ['hi']; } plMet(g, p); if (here()) plGo(); } if (p && end) Object.assign(p, { like: x.like, cheer: x.cheer, show: x.show }); };
  try { const sample = await sampleP; if (!sample) throw { code: 'none' }; const { text } = await sample(plPrompt(g.l, plTone()), { ...BRAIN.even.opt, cache: false, signal: ctl.signal, onText: u => take(u.text) }); take(text, true); if (mine() && !p) throw { code: 'empty_completion' }; }
  catch (e) { if (mine() && !p) { g.busy = false; if (e?.code !== 'cancelled') g.err = e?.code === 'empty_completion' ? '친구의 말을 받지 못했습니다. 다시 눌러 주세요.' : WHY[e?.code] || '연결이 고르지 않습니다. 다시 눌러 주세요.'; if (here()) paintShow(); } }
  if (!mine()) return; plCtls.delete(k); if (p) { plDone(g); if (here()) { const el = document.activeElement?.dataset, had = $('show').contains(document.activeElement) && (el.o || el.s); paintShow(false); if (had && !scanning()) $('show').querySelector(`.body [data-o="${had}"],.body [data-s="${had}"]`)?.focus({ preventScroll: true }); } }
}

/* ---------- 누르기 ---------- */
const plGo = (t = plSay()) => gsGo(t), plSee = (sel, t) => { paintShow(false); if (!scanning()) ($('show').querySelector(`.body ${sel}:not(:disabled)`) || $('show').querySelector('.body button'))?.focus({ preventScroll: true }); if (t) tell(t); };
const plNote = (g, t, q) => { const x = S.live.pals?.[g.no]; if (!x) return; const l = q ? x.q : x.c; if (!l.includes(t)) l.push(t); };
function plClick({ o, s }) {
  const L = S.live, g = plNow(); if (s === 'hear') return void tell(plSay(g));
  if (s === 'stop') { plCtls.get(g.k)?.abort(); plCtls.delete(g.k); g.busy = false; return plGo(''); } if (s === 'more') { g.page++; hush(); return plSee('[data-s=more]'); } if (g.busy && g.st !== 'meet' && g.st !== 'twin') return;
  if (s === 'new') { hush(); L.pal[g.k] = plNew(); return plGo(); } if (s === 'pass') { hush(); L.turn = true; return paintShow(); }
  if (g.st === 'start') { const p = plList(g.k).find(x => x.i === o); if (!p) return; hush(); Object.assign(g, { pal: p, l: { ...p.l, name: p.n }, st: 'meet', line: 'hi', i: 0, page: 0 }); (L.pals ||= []).push({ k: g.k, w: p.n, c: ['다시 만남'], q: [], g: 'pal' }); g.no = L.pals.length - 1; return plGo(); }
  if (g.st === 'pick') {
    const k = plStep(g), said = v => PLQ[k].say(v); if (s === 'prev') { hush(); g.page = 0; if (g.one) Object.assign(g, { one: '', st: 'change' }); else if (g.at) { g.at--; delete g.l[plStep(g)]; g.mine.pop(); } return plGo(); }
    if (o == null || !PLQ[k].opts().includes(o)) return; if (g.one) { if (g.l[k] === o) return void tell(`지금과 같아요. 다른 것을 골라 볼까요?`); g.was = { k, v: g.l[k] }; g.l[k] = o; Object.assign(g, { one: '', st: 'ask', page: 0 }); return plGo(`${said(o)}. ${plSay(g)}`); }
    g.l[k] = o; g.mine.push(said(o)); g.page = 0; if (g.at < plSteps().length - 1) g.at++; else g.st = 'ask'; return plGo(`${said(o)}. ${plSay(g)}`);
  }
  if (g.st === 'change') { if (s === 'prev') { hush(); Object.assign(g, { st: 'meet', page: 0 }); return plGo(''); } if (!plSteps().includes(o)) return; hush(); Object.assign(g, { one: o, st: 'pick', page: 0 }); return plGo(); }
  if (g.st === 'ask') {
    if (s === 'prev') { hush(); g.err = ''; g.page = 0; if (g.was) { g.l[g.was.k] = g.was.v; Object.assign(g, { one: g.was.k, was: null, st: 'pick' }); } else { g.at = plSteps().length - 1; delete g.l[plStep(g)]; g.mine.pop(); g.st = 'pick'; } return plGo(); }
    if (s === 'draw') return void plWake(); if (s === 'plain') return void plWake(true); return;
  }
  if (g.st === 'twin') {
    if (o === 'old' || o === 'new') { g.sel = o; for (const x of $('show').querySelectorAll('[data-o]')) x.setAttribute('aria-pressed', x.dataset.o === o); const b = $('show').querySelector('[data-s=ok]'); if (b) b.disabled = g.busy; return void tell((o === 'old' ? g.pal : g.next).hi); }
    if (s === 'ok' && g.sel && !g.busy) { hush(); const p = g.sel === 'new' ? g.next : g.pal; plNote(g, `${g.sel === 'new' ? '바꾼 친구' : '바꾸기 전 친구'}를 고름`); if (g.sel === 'new') plKeep(g.k, p); Object.assign(g, { pal: p, l: { ...p.l, name: p.n }, next: null, was: null, sel: '', st: 'meet', line: 'hi', i: 0, page: 0 }); return plSee('.plask button', plSay(g)); } return;
  }
  if (g.st === 'bye') { if (s === 'back') { hush(); Object.assign(g, { st: 'meet', line: 'hi', i: 0 }); return plGo(); } return; }
  if (g.st !== 'meet') return;
  if (s === 'next' && g.line === 'show') { hush(); g.i = Math.min(g.i + 1, g.pal.show.length - 1); return plSee(g.i < g.pal.show.length - 1 ? '[data-s=next]' : '[data-s=hear]', plSay(g)); }
  if (o != null && Object.hasOwn(PLT, o)) { if (g.busy && PLT[o].ai) return; hush(); Object.assign(g, { line: o, i: 0 }); plNote(g, PLT[o].r({ l: g.pal.l }), true); return plSee(`[data-o="${o}"]`, plSay(g)); }
  if (g.busy) return; if (s === 'change') { hush(); Object.assign(g, { st: 'change', page: 0 }); return plGo(); } if (s === 'bye') { hush(); g.st = 'bye'; return plGo(); }
}

/* ---------- 수업 기록으로 ---------- */
// 고른 것과 물어본 것만 남긴다. 깨우기 전에 끝난 수업도 고른 데까지 남긴다
const plOut = L => [...(L?.pals || []), ...Object.values(L?.pal || {}).filter(g => g.mine.length).map(g => ({ k: g.k, w: g.l.name && plSteps().includes('name') ? g.l.name : '이름 없음', c: g.mine, q: [], g: 'pal' }))];
const plMemo = x => `AI 친구${x.w === '이름 없음' ? '를 만들며' : ` ${x.w}:`} ${x.c.join(', ')}${x.q?.length ? `. 물어본 것: ${x.q.join(', ')}` : ''}`;

/* ---------- 수업 화면에 넣기 ---------- */
const PLDEMO = [{ who: 'rabbit', color: 'blue', deco: 'crown', mood: 'kind', good: 'quiz' }, { who: 'dino', color: 'green', deco: 'scarf', mood: 'brave', good: 'move' }, { who: 'cat', color: 'pink', deco: 'glass', mood: 'ask', good: 'know' }, { who: 'robot', color: 'yellow', deco: 'none', mood: 'fun', good: 'story' }];
const plCard = c => { const n = plKids().reduce((a, k) => a + plList(k).length, 0), s = plSet(); return `<article class="card"><span class="tab">AI와 함께</span><h3>AI 친구 만들기</h3><div class="ths">${PLDEMO.map(l => img(plArt(l))).join('')}</div><p class="sub">학생이 모습과 성격을 그림으로 고르면 AI가 그 설명대로 인사합니다. 하나를 바꾸어 말이 어떻게 달라지는지 견주어 봅니다. Claude에게는 고른 그림의 이름만 보냅니다. 깨우기는 선생님이 누르며, 깨울 때마다 Claude 사용량을 조금 씁니다.</p><p class="small">학생이 고를 것: ${s.ask.map(k => PLQ[k].lab).join(', ')}</p><div class="row"><button type="button" class="chip" data-pal aria-pressed="${c.pal}">${c.pal ? '오늘 수업에 넣음' : '오늘 수업에 넣기'}</button><button type="button" class="line" data-palset>친구 만들기 설정</button>${n ? `<button type="button" class="line" data-palall>만든 친구 ${n}명 보기</button>` : ''}</div></article>`; };

function plDlg(kept) {
  if (!ready()) return; const now0 = plSet(), d = kept || { ...now0, text: now0.names.join(', ') }, was = JSON.stringify(now0), now = () => cleanPset({ ...d, names: d.text.split(/[,\n，、]/) }), moved = () => !d.ask.length || JSON.stringify(now()) !== was;
  const f = openDlg(`<h2>AI 친구 만들기 설정</h2><p class="sub">Claude에게는 학생이 고른 그림의 이름만 보냅니다. 학생 이름과 학생 카드는 보내지 않습니다.</p>
    <div class="f stack" style="gap:6px"><b>학생이 고를 것</b><div class="row" role="group" aria-label="학생이 고를 것">${PLS.map(k => `<button type="button" class="chip" data-k="${k}">${PLQ[k].lab}</button>`).join('')}</div><p class="small">꺼 둔 것은 앱이 정합니다. 고르는 데 시간이 걸리는 학생에게는 모습과 성격처럼 두세 가지만 켜 두세요.</p></div>
    <div class="f stack" style="gap:6px"><b>친구의 말투</b><div class="row" role="group" aria-label="친구의 말투"><button type="button" class="chip" data-tone="">해요체</button><button type="button" class="chip" data-tone="pal">친구 말투</button></div><p class="small" id="plT"></p></div>
    <label class="f" for="plN">더 넣을 이름<input id="plN" maxlength="120" autocomplete="off" value="${esc(d.text)}" placeholder="예: 번개, 구름이"></label><p class="small">쉼표로 나누어 ${PLNAMES}개까지, 8자 안으로 넣습니다. 등록한 학생 이름과 같은 이름은 고르는 화면에 나오지 않습니다.</p>
    <p class="small">학생마다 친구를 ${PLMAX}명까지 저장합니다. 더 만들면 먼저 만든 친구부터 빠집니다. 해 보기에서 만든 친구는 저장하지 않습니다.</p>
    <div class="warn" id="plR" role="alert" hidden></div><p class="warn" id="plE" role="alert" hidden></p><div class="row"><button class="main">저장</button><button type="button" class="line" data-try>저장하고 해 보기</button>${CLOSE}</div>`, 'wide');
  const bad = t => { $('plE').textContent = t; $('plE').hidden = !t; }, show = () => { for (const b of f.querySelectorAll('[data-k]')) b.setAttribute('aria-pressed', d.ask.includes(b.dataset.k)); for (const b of f.querySelectorAll('[data-tone]')) b.setAttribute('aria-pressed', b.dataset.tone === d.tone); $('plT').textContent = `예: “${PLOWN.hi.kind[d.tone === 'pal' ? 1 : 0]} ${PLOWN.cheer[d.tone === 'pal' ? 1 : 0]}”`; };
  const save = after => { if (!d.ask.length) return bad('학생이 고를 것을 하나 이상 켜 주세요.'); guard($('plR'), { w: now().names.join(', ') }, '이대로 저장', v => { if (setCls({ pset: cleanPset({ ...d, names: v.w.split(', ') }) })) after(); }); };
  f.oninput = e => { if (e.target.id === 'plN') { d.text = e.target.value; bad(''); } };
  f.onclick = e => { const b = e.target.closest('button'); if (!b) return; const { k, tone } = b.dataset; if (k) d.ask = d.ask.includes(k) ? d.ask.filter(x => x !== k) : PLS.filter(x => x === k || d.ask.includes(x)); if (tone != null) d.tone = tone; if (k || tone != null) { bad(''); show(); } if ('try' in b.dataset) save(() => { closeDlg(); openShow(['pal'], todays().length === 1 ? todays() : [], true); }); };
  f.onsubmit = e => { e.preventDefault(); save(() => { closeDlg(); toast('AI 친구 만들기 설정을 저장했습니다.'); }); }; keepText(f, () => plDlg(d), moved); show();
}

/* ---------- 만든 친구 보기와 소개 카드 ---------- */
const PLCSS = '.plc{box-sizing:border-box;height:128mm;border:1.6pt solid #1d1b16;border-radius:6mm;padding:7mm;display:grid;grid-template-columns:66mm minmax(0,1fr);gap:7mm;break-inside:avoid;color:#1d1b16;word-break:keep-all;overflow-wrap:anywhere}.plc+.plc{margin-top:9mm}.plc:nth-of-type(2n+1){margin-top:0}.plc:nth-of-type(2n){break-after:page}.plc:last-of-type{break-after:auto}.plc>div{display:flex;flex-direction:column;gap:3.5mm}.plc .a{align-items:center;justify-content:center;text-align:center}.plc .a img{width:62mm;height:62mm}.plc .a b{font-size:26pt;line-height:1.1}.plc .a span{font-size:11pt}.plc h2{font-size:15pt;margin:0}.plc ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:2mm}.plc li{margin:0;border:1pt solid #1d1b16;border-radius:3mm;padding:1mm 2.5mm;font-size:11.5pt;line-height:1.4}.plc .s{margin:0;border:1.4pt solid #1d1b16;border-radius:4mm;padding:3mm 4mm;font-size:14pt;line-height:1.5}.plc .w{flex:1;font-size:12pt;margin:0}.plc .w i{display:block;border-bottom:1pt solid #777;height:10mm}.plc .n{margin:0;font-size:9.5pt;line-height:1.4}@page{size:A4;margin:12mm}';
const plPaper = (k, p) => `<section class="plc"><div class="a">${img(plArt(p.l))}<b>${esc(p.n)}</b><span>만든 사람: ${esc(k === 'all' ? '우리 반' : onPaper(plWho(k)))}</span></div><div><h2>내가 만든 AI 친구</h2><ul>${PLS.filter(x => x !== 'name' && !(x === 'deco' && p.l.deco === 'none')).map(x => `<li>${esc(PLQ[x].say(p.l[x]))}</li>`).join('')}</ul><p class="s">${esc(onPaper(p.hi))}</p><div class="w">친구에게 하고 싶은 말<i></i><i></i></div><p class="n">${p.own.includes('hi') ? '' : '내가 고른 설명을 보고 AI가 인사말을 지었어요. '}AI 친구는 사람이 아니라 컴퓨터 프로그램이에요.</p></div></section>`;
function plsDlg(on = null) {
  if (!ready()) return; const all = () => plKids().flatMap(k => plList(k).map(p => ({ k, p, id: `${k} ${p.i}` }))); on ||= new Set(all().slice(0, 1).map(x => x.id));
  const f = openDlg('<h2>만든 AI 친구</h2><p class="sub">학생이 수업 화면에서 만든 친구입니다. 고른 친구의 소개 카드를 한 장에 둘씩 인쇄합니다. 카드에는 학생이 하고 싶은 말을 적는 칸이 있습니다.</p><div class="stack" id="plL"></div><div class="row" id="plB"></div>', 'wide');
  const show = () => {
    if (!f.isConnected) return; const l = all(), n = l.filter(x => on.has(x.id)).length, had = f.contains(document.activeElement) && JSON.stringify(document.activeElement.dataset);
    $('plL').innerHTML = plKids().map(k => `<div class="stack" style="gap:8px"><h3>${esc(plWho(k))}</h3><div class="plg">${plList(k).map(p => `<div class="plr"><button type="button" class="tile" data-on="${esc(`${k} ${p.i}`)}" aria-pressed="${on.has(`${k} ${p.i}`)}" aria-label="${esc(p.n)} 소개 카드 고르기">${img(plArt(p.l))}</button><div class="stack" style="gap:4px"><b>${esc(p.n)}</b><span class="small">${esc(PLS.filter(x => x !== 'name').map(x => PLQ[x].say(p.l[x])).filter((t, i) => !(i === 2 && p.l.deco === 'none')).join(', '))}</span><span>“${esc(p.hi)}”</span><div class="row"><button type="button" class="line" data-out="${esc(`${k} ${p.i}`)}" aria-label="${esc(p.n)} 빼기">빼기</button></div></div></div>`).join('')}</div></div>`).join('') || '<p class="sub">아직 만든 친구가 없습니다.</p>';
    $('plB').innerHTML = `<button type="button" class="main" data-print${n ? '' : ' disabled'}>소개 카드 ${n}장 인쇄</button>${nameChip(l.filter(x => on.has(x.id) && x.k !== 'all').map(x => plWho(x.k)), 'data-m')}${CLOSE}`; if (had) [...f.querySelectorAll('button')].find(b => JSON.stringify(b.dataset) === had)?.focus({ preventScroll: true });
  };
  f.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return; const { on: id, out, m } = b.dataset; if (id) { on.has(id) ? on.delete(id) : on.add(id); return show(); } if (m) { S.byName = !S.byName; return show(); }
    if (out) { const x = all().find(y => y.id === out); if (!x) return; const l = plList(x.k); if (!plPut(x.k, l.filter(p => p.i !== x.p.i))) return; on.delete(out); show(); toast(`${josa(x.p.n, '을', '를')} 뺐습니다.`, '되돌리기', () => { const now = plList(x.k); if (now.some(p => p.i === x.p.i)) return; now.splice(l.findIndex(p => p.i === x.p.i), 0, x.p); plPut(x.k, now.slice(0, PLMAX)); show(); }); return; }
    if ('print' in b.dataset) { const l = all().filter(x => on.has(x.id)); if (l.length) await printPage(`AI 친구 소개 카드 ${ymd(Date.now())}`, l.map(x => plPaper(x.k, x.p)).join(''), '', PLCSS); }
  };
  f.onsubmit = e => e.preventDefault(); show();
}
