// 영상 제작: 장면 대본이 든 노트를 그림과 자막, 목소리로 이어 보고, 영상 파일로 만든다
// 그림은 Claude가 쓴 SVG. <img>로만 보여 주므로 그 안의 코드는 돌지 않고 밖의 주소도 열리지 않는다
function scenes(text) {
  const out = []; let now = null;
  for (const raw of String(text).split('\n')) {
    const l = raw.replace(/\*\*/g, '').trim(), h = /^#{1,6}\s*장면\s*(\d+)?\s*[.:)]?\s*(.*)$/.exec(l), f = /^(?:[-*•]\s*)?(그림|말|자막|대사|시간)\s*:\s*(.+)$/.exec(l);
    if (h) out.push(now = { name: h[2] || '', pic: '', say: '', sec: 5 });
    else if (/^#{1,6}\s/.test(l)) now = null;
    else if (now && f) { if (f[1] === '그림') now.pic = f[2]; else if (f[1] === '시간') now.sec = Math.min(15, Math.max(2, parseInt(f[2], 10) || 5)); else now.say = [now.say, f[2]].filter(Boolean).join(' '); }
  }
  const ok = out.filter(s => s.say || s.pic).slice(0, 10); return ok.length > 1 ? ok : [];
}
const picKey = s => hash(s.pic || s.say), picSrc = svg => svg[0] === '@' ? photoAt(svg)?.url || BLANK : 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
function cleanSvg(raw, w = 1280, h = 720) {
  const m = /<svg[\s\S]*<\/svg>/i.exec(raw); if (!m || m[0].length > 40000) return null;
  const text = /^<svg[^>]*\sxmlns=/i.test(m[0]) ? m[0] : m[0].replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml'), el = doc.documentElement; if (doc.querySelector('parsererror') || el.localName !== 'svg') return null;
  for (const x of [...el.querySelectorAll('*')]) {
    if (/^(script|style|foreignObject|image|a|animate.*|set|iframe|video|audio)$/i.test(x.localName)) { x.remove(); continue; }
    for (const a of [...x.attributes]) if (/^on/i.test(a.name) || (/href$/i.test(a.name) && a.value[0] !== '#') || /url\(\s*['"]?(?!#)/i.test(a.value)) x.removeAttribute(a.name);
  }
  for (const a of [...el.attributes]) if (!/^(xmlns|viewBox)/.test(a.name)) el.removeAttribute(a.name);
  if (!el.getAttribute('viewBox')) el.setAttribute('viewBox', w === h ? '0 0 200 200' : '0 0 640 360'); el.setAttribute('width', w === h ? 400 : w); el.setAttribute('height', w === h ? 400 : h);
  return new XMLSerializer().serializeToString(el);
}
const loadPic = async svg => { const i = new Image(); i.src = picSrc(svg); await i.decode(); return i; };

const ABOUT = { film: '짧은 영상의 장면 그림', story: '상황을 미리 연습하는 이야기의 그림', steps: '활동 순서표의 그림', act: '상황을 보고 어떻게 할지 골라 보는 연습 자료의 그림' };
function drawPrompt(n, all, want, fix, type = 'film') {
  const have = n.pics || {}, near = all.find(s => !want.includes(s) && have[picKey(s)]);
  return `한국 초등학교 특수학급 학생이 볼 ${ABOUT[type]}을 SVG로 그립니다. 제목: ${n.title}

전체 장면
${all.map((s, i) => `${i + 1}. ${s.lab ? `${s.lab}. ` : ''}그림: ${s.pic || s.say}${s.say ? ` / 말: ${s.say}` : ''}`).join('\n')}

지금 그릴 장면 번호: ${want.map(s => all.indexOf(s) + 1).join(', ')}
${fix ? `\n선생님이 이 장면에서 고쳐 달라고 한 점: ${fix}\n${have[picKey(want[0])] ? `지금 그림\n${have[picKey(want[0])].slice(0, 9000)}\n` : ''}` : ''}${near ? `\n인물과 그림체는 이미 그린 다른 장면과 똑같이 맞춥니다.\n${have[picKey(near)].slice(0, 9000)}\n` : ''}
그리는 법
- 장면마다 <그림 번호="1"><svg viewBox="0 0 640 360">…</svg></그림> 형식으로만 답합니다. 다른 글은 쓰지 않습니다.
- 한 장면에는 한 가지 행동만, 크고 또렷하게 그립니다. 그림만 보고도 무엇을 하는지 알 수 있게 손과 물건의 위치를 분명히 합니다.${type === 'steps' ? ' 순서표에서는 손과 물건만 크게 그려도 됩니다.' : type === 'act' ? '\n- 고르기 그림에는 학생이 하는 행동 하나만, 결과 그림에는 그 뒤에 달라진 것 하나만 그립니다. 여러 그림을 나란히 놓고 고르므로 서로 뚜렷이 달라 보이게 합니다. 혼나거나 벌받는 모습, 다치는 모습은 그리지 않습니다.' : ''}
- 같은 인물은 모든 장면에서 머리 모양, 피부색, 옷 색, 몸의 비율이 같습니다. 표정은 단순하고 편안하게 그립니다.
- 배경은 두세 가지 색의 넓은 면으로 단순하게, 인물과 물건은 굵은 윤곽선으로 배경과 또렷이 구별되게 그립니다.
- 글자는 넣지 않습니다. 자막은 그림 밖에 따로 나옵니다.
- 실제 사람이나 널리 알려진 캐릭터를 따라 그리지 않습니다.
- path, rect, circle, ellipse, line, polygon, g만 씁니다. style, script, image, foreignObject, 외부 주소, 애니메이션은 쓰지 않습니다. 장면 하나는 ${type === 'act' ? '2,500' : '3,500'}자 안팎으로 씁니다.`;
}

function playNote(id, at = 0) {
  const first = box.saved.get(id); if (!first) return;
  const get = () => box.saved.get(id) || first, { list, type } = pages(first.text, first.title) || {}; if (!list) return;
  let playing = 0, ctl = null, making = false;
  const f = openDlg(`<div class="screen"><img id="mPic" alt=""><p id="mNone"></p></div><p id="mCap"></p>
    <div class="row"><button type="button" class="line" data-m="prev">이전</button><button type="button" class="line" data-m="play">이어 보기</button><button type="button" class="line" data-m="next">다음</button><span class="small" id="mAt"></span><button type="button" class="main" data-m="show">수업 화면으로 열기</button></div>
    <p id="mMsg" class="sub" role="status"></p>
    <div class="row"><button type="button" class="line" data-m="draw"></button><button type="button" class="line" data-m="fix">이 그림만 다시 그리기</button><button type="button" class="line" data-m="shot"></button>${type === 'act' ? '<button type="button" class="line" data-m="edit">말 고치기</button>' : ''}${downloads && type !== 'act' ? '<button type="button" class="line" data-m="file">영상 파일로 저장</button>' : ''}<button type="button" class="line" data-m="print">그림과 함께 인쇄</button>${nameChip([first.title, ...list.map(s => s.say)], 'data-m')}<button type="button" class="line" data-m="more">다음 편 부탁하기</button>${CLOSE}</div>
    <div id="mFix" class="send" hidden><input id="mWhy" maxlength="300" aria-label="고칠 점" placeholder="고칠 점 (예: 손을 들고 있게)"><button type="button" class="main" data-m="redo">다시 그리기</button></div>`, 'film');
  const btn = m => f.querySelector(`[data-m=${m}]`), svgOf = s => picFor({ ...get(), id }, s), blank = () => list.filter(s => !svgOf(s));
  const show = () => {
    const s = list[at], svg = svgOf(s), pic = $('mPic'); if (!pic) return;
    pic.hidden = !svg; $('mNone').hidden = !!svg; $('mNone').textContent = s.pic || '그림이 없는 장면입니다.'; pic.alt = s.pic; if (svg) pic.src = picSrc(svg);
    $('mCap').textContent = s.say; $('mAt').textContent = `${s.lab ? `${s.lab}, ` : ''}${list.length}장 가운데 ${at + 1}번째`; btn('play').hidden = type === 'act'; if (btn('edit')) btn('edit').hidden = !!ctl;
    btn('prev').disabled = !at; btn('next').disabled = at === list.length - 1; btn('play').textContent = playing ? '멈추기' : '이어 보기';
    const left = blank().length; btn('draw').hidden = !left && !ctl; btn('draw').textContent = ctl ? '그만 그리기' : left === list.length ? type === 'act' ? `그림 ${left}장 그리기` : '그림 그리기' : `남은 그림 ${left}장 그리기`; btn('fix').hidden = !svg || !!ctl || svg[0] === '@'; btn('shot').hidden = !!ctl; btn('shot').textContent = svg[0] === '@' ? '사진 바꾸기' : '이 장면에 사진 넣기';
    if (btn('file')) btn('file').hidden = !!ctl || left === list.length; btn('more').hidden = !!ctl || type !== 'film';
  };
  const stop = () => { if (!playing) return; playing = 0; tts?.stop(); show(); };
  const play = async () => {
    const me = playing = Date.now(); if (at === list.length - 1) at = 0;
    while (playing === me) {
      show(); const s = list[at], wait = new Promise(r => setTimeout(r, s.sec * 1000));
      const voice = tts && s.say ? tts.speak(s.say, { language: 'ko', rate: 0.9 }).then(() => new Promise(r => setTimeout(r, 700)), () => {}) : 0;
      await Promise.all([wait, voice]); if (playing !== me) return;
      if (at === list.length - 1) { playing = 0; show(); return; } at++;
    }
  };
  const draw = async (want, fix) => {
    if (ctl || !ready() || !want.length) return; stop(); ctl = new AbortController(); $('mFix').hidden = true;
    let done = 0, had = 0; const say = t => { if ($('mMsg') && f.isConnected) $('mMsg').textContent = t; };
    // 다 그려진 장면부터 바로 노트에 넣는다
    const take = text => {
      const got = [...text.matchAll(/<그림\s+번호\s*=\s*["“”']?(\d+)["“”']?\s*>([\s\S]*?)<\/그림>/g)]; if (got.length === done) return;
      const n = get(), { id: _, ...x } = n, keys = list.map(picKey), pics = Object.fromEntries(Object.entries(n.pics || {}).filter(([k]) => keys.includes(k)));
      for (const g of got.slice(done)) { const s = list[g[1] - 1], svg = s && want.includes(s) && cleanSvg(g[2]); if (svg) pics[picKey(s)] = svg; }
      done = got.length; let y = { ...x, pics, up: Date.now() }; if (bytes(JSON.stringify(y)) > 235000) delete y.prev;
      if (bytes(JSON.stringify(y)) > 235000) { say('그림이 너무 커서 더 넣지 못했습니다. 장면을 나누어 노트를 따로 만들어 주세요.'); return ctl.abort(); }
      if (box.saved.has(id)) put('saved', y, id); show(); say(`그림을 그리는 중입니다. ${want.length}장 가운데 ${Math.min(had + done, want.length)}장을 그렸습니다.`);
    };
    const sets = [...new Set(want.map(s => s.no))].map(no => want.filter(s => s.no === no)); // 상황 연습은 장수가 많아 상황마다 나누어 그린다
    show(); say(`그림을 그리는 중입니다. ${want.length}장에 ${sets.length > 1 ? `상황마다 ` : ''}2~5분쯤 걸릴 수 있습니다. 창을 열어 두세요.`);
    try {
      const sample = await sampleP; if (!sample) throw { code: 'none' };
      for (const some of sets) { had += done; done = 0; const r = await sample(drawPrompt(get(), list, some, fix, type), { ...BRAIN.deep.opt, cache: false, signal: ctl.signal, onText: u => take(u.text) }); take(r.text); }
      done += had; const left = fix ? 0 : blank().length; say(!done ? '그림을 받지 못했습니다. 다시 눌러 주세요.' : left ? `${left}장은 아직 그리지 못했습니다. 남은 그림 그리기를 눌러 주세요.` : '그림을 그렸습니다. 이상한 장면이 있으면 그 장면만 다시 그릴 수 있습니다.');
    } catch (e) { if (e?.text) take(e.text); if (e?.code !== 'cancelled') say(WHY[e?.code] || '연결이 고르지 않습니다. 다시 눌러 주세요.'); else if (!/너무 커서/.test($('mMsg')?.textContent || '')) say('그리기를 멈췄습니다. 그린 장면은 남아 있습니다.'); }
    ctl = null; if (f.isConnected) show();
  };
  const file = async () => {
    if (making) return; stop(); making = true; btn('file').disabled = true; const live = () => f.isConnected;
    try {
      const { blob, ext } = await film(list, Object.fromEntries(list.map(s => [picKey(s), svgOf(s)])), (i, all) => { if (live()) $('mMsg').textContent = `영상을 만드는 중입니다. ${all}초 가운데 ${i}초. 창을 열어 두세요.`; }, live);
      if (live()) { await downloads.save({ filename: `${fileBase(get().title)}.${ext}`, data: blob }); if (live()) $('mMsg').textContent = '영상을 저장했습니다. 그림과 자막만 들어 있고 목소리는 들어 있지 않습니다.' + (list.some(s => svgOf(s)[0] === '@') ? ' 넣은 사진도 영상에 들어 있으니 나누기 전에 확인해 주세요.' : ''); }
    } catch (e) { if (live()) $('mMsg').textContent = e?.code === 'declined' ? '저장하지 않았습니다.' : '여기서는 영상 파일을 만들지 못했습니다. 앱에서 이어 보기로 보여 주세요.'; }
    making = false; if (live()) btn('file').disabled = false;
  };
  f.onsubmit = e => { e.preventDefault(); const t = $('mWhy').value.trim(); if (!$('mFix').hidden && t) draw([list[at]], t); };
  f.addEventListener('click', e => {
    const m = e.target.closest('[data-m]')?.dataset.m; if (!m) return;
    if (m === 'play') return playing ? stop() : void play();
    if (m === 'prev' || m === 'next') { stop(); at = Math.min(list.length - 1, Math.max(0, at + (m === 'next' ? 1 : -1))); return show(); }
    if (m === 'draw') return ctl ? ctl.abort() : void draw(blank());
    if (m === 'fix') { stop(); $('mFix').hidden = false; $('mWhy').value = ''; return $('mWhy').focus(); }
    if (m === 'redo') { const t = $('mWhy').value.trim(); return t ? void draw([list[at]], t) : $('mWhy').focus(); }
    if (m === 'shot') { stop(); const s = list[at]; return shotDlg({ w: s.pic || s.say, n: id, name: s.say || s.pic }, () => playNote(id, at)); }
    if (m === 'show') { closeDlg(); return openShow([id]); } if (m === 'edit') { stop(); return acDlg(id); } if (m === 'print' && type === 'act') return void acPrint(id);
    if (m === 'byname') { S.byName = !S.byName; return e.target.closest('[data-m]').setAttribute('aria-pressed', S.byName); }
    if (m === 'print') return void printPage(get().title, `<div class="pp">${list.map((s, i) => `<div>${svgOf(s) ? `<img src="${esc(picSrc(svgOf(s)))}" alt="">` : `<span class="nopic">${esc(onPaper(s.pic))}</span>`}<p><b>${i + 1}</b> ${esc(onPaper(s.say))}</p></div>`).join('')}</div>`, onPaper(get().title));
    if (m === 'file') return void file();
    if (m === 'more') { const sid = staffOf(get().staff).gone ? 'film' : get().staff, k = 's/' + sid, c = ctxOf(k); c.att = [...attOf(k).filter(x => x !== id), id].slice(-4); local.set('ctx', S.ctx); closeDlg(); S.drafts[k] = '붙인 노트의 다음 편을 만들어 주세요. 인물과 그림체는 그대로 이어 주세요. 이번 이야기: '; openTalk(k); }
  });
  const bye = () => { if (f.isConnected && dlg.open) return; dlg.removeEventListener('close', bye); playing = 0; ctl?.abort(); tts?.stop(); }; dlg.addEventListener('close', bye);
  show();
}
async function playDoc(p, m, k) {
  if (!ready()) return; const have = savedAs(p), id = have ? have.id : await keepNote(p, m, k, 'quiet'); if (id) openKind(id);
}

// 그림과 자막을 캔버스에 그리며 그대로 녹화한다. 돈이 드는 영상 생성 서비스는 쓰지 않는다
async function film(list, pics, tell, go) {
  const type = ['video/mp4;codecs=avc1.42E01F', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find(t => window.MediaRecorder?.isTypeSupported(t)); if (!type) throw new Error('no recorder');
  const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d');
  const imgs = await Promise.all(list.map(s => pics[picKey(s)] ? loadPic(pics[picKey(s)]).catch(() => null) : null));
  await document.fonts?.load('44px "Gothic A1"').catch(() => {});
  const wrap = t => { const out = ['']; for (const w of t.split(/\s+/)) { const x = (out.at(-1) + ' ' + w).trim(); if (g.measureText(x).width > 1160 && out.at(-1)) out.push(w); else out[out.length - 1] = x; } return out.slice(0, 2); };
  const paintAt = i => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 1280, 720); const m = imgs[i]; if (m) g.drawImage(m, 124, 0, 1032, 580);
    g.fillStyle = '#1d1b16'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 44px "Gothic A1","Malgun Gothic",sans-serif';
    const l = wrap(list[i].say); l.forEach((t, n) => g.fillText(t, 640, (m ? 650 : 360) + (n - (l.length - 1) / 2) * 56));
  };
  const all = list.reduce((a, s) => a + s.sec, 0), rec = new MediaRecorder(c.captureStream(30), { mimeType: type, videoBitsPerSecond: 3e6 }), bits = [];
  rec.ondataavailable = e => e.data.size && bits.push(e.data); const end = new Promise((r, x) => { rec.onstop = r; rec.onerror = x; });
  paintAt(0); rec.start(1000); const t0 = performance.now();
  await new Promise(r => { const tick = setInterval(() => { const t = (performance.now() - t0) / 1000; let i = 0, a = 0; while (i < list.length - 1 && t >= a + list[i].sec) a += list[i++].sec; paintAt(i); tell(Math.min(all, Math.floor(t)), all); if (t >= all || !go()) { clearInterval(tick); r(); } }, 50); });
  rec.stop(); await end; return { blob: new Blob(bits, { type: type.split(';')[0] }), ext: type.includes('mp4') ? 'mp4' : 'webm' };
}
