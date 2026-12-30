// 영상 보며 따라 하기. 가지고 있는 영상 파일을 단계로 나누어 두면, 수업 화면에서 단계마다 저절로 멈추고 자막을 크게 보여 준다. Claude를 부르지 않는다
// 영상 파일과 작은 그림은 이 기기(IndexedDB)에만 둔다. 저장소에는 이름과 단계, 자막만 넣는다
// clips 목록의 문서: { name, dur: 길이(초), steps: [{ to: 끝나는 때(초), t: 자막 }], own: 영상 소리를 내는지, read: 자막을 읽어 주는지, at, up }
// 문서 id는 파일의 내용에서 만든다. 다른 기기에서 같은 파일을 넣으면 정해 둔 단계가 그대로 따라온다. 수업에는 'v/문서id'로 넣는다
const CLMAX = 12, CLLEN = 60, CLMIN = 0.5, CLMB = 200, CLSLOW = 0.6, CLASK = '따라 해 볼까요?';
const CLNOTE = '영상은 이 기기에만 두고 Claude나 저장소로 보내지 않습니다. 이름과 단계, 자막만 저장합니다. 학생이 나오는 영상은 보호자 동의를 먼저 확인해 주세요.';
// 14~16초짜리 손 씻기 영상에 맞춘 단계
const CLWASH = [[3, '물로 손을 적셔요.'], [6.5, '비누로 쓱쓱 문질러요.'], [9.3, '물로 깨끗이 헹궈요.'], [12, '수건으로 톡톡 닦아요.'], [0, '깨끗해졌어요!']];
let clipFiles = new Map(), clipsIn = false, clipsTidy = false; // 문서 id → { b: 영상 파일, url: 작은 그림, at, o: 넣은 사람, src: 이 창에서 쓰는 주소 }
const clipIn = i => /^v\/(.+)$/.exec(i || '')?.[1] || '', clT = x => Math.round(x * 10) / 10;
const clFrom = (c, i) => i ? c.steps[i - 1].to : 0, clLen = s => { s = Math.max(1, Math.round(s)); const m = Math.floor(s / 60), r = s % 60; return [m && `${m}분`, (r || !m) && `${r}초`].filter(Boolean).join(' '); };
function cleanClip(d) {
  if (!isObj(d)) return null; const dur = +d.dur, name = lsTidy(d.name), steps = []; if (!(dur >= 1 && dur < 36000) || !name) return null; let last = 0;
  for (const s of Array.isArray(d.steps) ? d.steps : []) { const to = Math.min(dur, clT(+s?.to)); if (steps.length >= CLMAX || !(to - last >= CLMIN - 0.01)) continue; steps.push({ to, t: typeof s.t === 'string' ? s.t.replace(/\s+/g, ' ').trim().slice(0, CLLEN) : '' }); last = to; }
  if (!steps.length) steps.push({ to: dur, t: '' }); steps.at(-1).to = dur;
  return { name, dur, steps, own: d.own !== false, read: d.read !== false, at: +d.at || 0 };
}
const clipOf = i => { const id = clipIn(i), c = id && cleanClip(box.clips.get(id)); return c ? { ...c, id } : null; }, clHere = i => !!clipOf(i) && clipFiles.has(clipIn(i));
const clSrc = x => x.src ||= URL.createObjectURL(x.b), clPic = id => clipFiles.get(id)?.url ? '@v/' + id : BASE.영상보기;

/* ---------- 이 기기에 넣고 꺼내기 ---------- */
const inClips = devStore('class-clips');
async function loadClips() {
  const got = await Promise.race([inClips('readonly', s => s.getAll()).catch(() => null), new Promise(r => setTimeout(r, 4000, null))]);
  if (got) clipFiles = new Map(got.filter(x => x?.b instanceof Blob).map(({ k, ...x }) => { const old = clipFiles.get(k); return [k, old?.at === x.at ? old : { ...x, url: /^data:image\/jpeg;base64,/.test(x.url) ? x.url : '' }]; }));
  clipsIn = true; paintClass(); if (S.live) paintShow(false); tidyClips();
}
addEventListener('storage', e => { if (e.key === 'clips') loadClips(); }); // 다른 창에서 영상을 넣거나 지웠을 때
// 저장소와 이어지지 않으면 이름과 단계가 남지 않으므로 영상도 이 창에서만 쓴다
async function keepClip(id, x) {
  clipFiles.set(id, x); paintClass(); if (mode !== 'db') return '';
  try { await inClips('readwrite', s => s.put({ k: id, b: x.b, url: x.url, at: x.at, o: owner })); local.set('clips', Date.now()); return ''; }
  catch (e) { return e?.name === 'QuotaExceededError' ? '이 기기의 저장 공간이 부족해 창을 닫으면 영상이 사라집니다.' : '이 창에서는 영상을 기억해 둘 수 없습니다. 창을 닫으면 사라집니다.'; }
}
const freeClip = id => inClips('readwrite', s => s.delete(id)).then(() => local.set('clips', Date.now())).catch(() => {});
// 다른 기기에서 지운 영상의 파일은 다음에 열 때 이 기기에서도 지운다. 같은 컴퓨터를 쓰는 다른 사람의 것은 건드리지 않는다
function tidyClips() {
  if (clipsTidy || mode !== 'db' || !clipsIn) return; clipsTidy = true;
  for (const [id, x] of clipFiles) if (x.o === owner && !box.clips.has(id)) { clipFiles.delete(id); freeClip(id); }
}

/* ---------- 영상 파일 읽기 ---------- */
const clipFile = l => [...(l || [])].find(f => /^video\//.test(f.type) || /\.(mp4|m4v|mov|webm|mkv|avi|wmv|ogv)$/i.test(f.name || ''));
// 길이를 재고 작은 그림을 만든다. 열 수 없으면 이유를 던진다
async function clRead(file) {
  const v = document.createElement('video'), src = URL.createObjectURL(file), off = new AbortController(), on = (...l) => new Promise(r => { for (const n of l) v.addEventListener(n, () => r(n), { signal: off.signal }); }), by = (p, ms) => Promise.race([p, nap(ms)]);
  const NO = '이 영상은 열 수 없습니다. mp4(H.264) 파일로 저장해 다시 골라 주세요. 아이폰 영상이면 설정의 카메라, 포맷에서 ‘높은 호환성’으로 찍은 것이 잘 열립니다.';
  v.muted = v.playsInline = true; v.preload = 'auto';
  try {
    const open = on('loadedmetadata', 'error'); v.src = src; if (await by(open, 20000) !== 'loadedmetadata' || !v.videoWidth) throw new Error(NO);
    if (!isFinite(v.duration)) { v.currentTime = 1e7; for (let n = 0; n < 160 && !isFinite(v.duration); n++) await nap(50); } // 화면 녹화 파일은 끝까지 가 보아야 길이를 안다
    const dur = Math.round(v.duration * 100) / 100; if (!isFinite(dur)) throw new Error(NO); if (dur < 1) throw new Error('영상이 너무 짧습니다. 1초가 넘는 영상을 골라 주세요.');
    let url = ''; try { const seek = on('seeked', 'error'); v.currentTime = Math.min(1.5, dur / 3); if (await by(seek, 5000) === 'seeked') { const c = document.createElement('canvas'), k = Math.min(1, 360 / Math.max(v.videoWidth, v.videoHeight)); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); url = c.toDataURL('image/jpeg', 0.8); } } catch {}
    return { dur, url };
  } finally { off.abort(); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(src); }
}
async function clKey(b) {
  const n = 4 << 20, part = b.size > n * 2 ? new Blob([b.slice(0, n), b.slice(-n), String(b.size)]) : b;
  try { return 'c' + [...new Uint8Array(await crypto.subtle.digest('SHA-256', await part.arrayBuffer()))].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join(''); } catch { return nid('c'); }
}
const clEven = (dur, n, caps = []) => Array.from({ length: n }, (_, i) => ({ to: i === n - 1 ? dur : clT(dur * (i + 1) / n), t: caps[i] || '' }));

/* ---------- 영상 고르기 ---------- */
// id가 있으면 단계만 있고 파일이 없는 영상에 파일을 다시 넣는다
function clAddDlg(id = '') {
  if (!ready()) return; let busy = false; const c = id && clipOf('v/' + id);
  const f = openDlg(`<h2>영상 넣기</h2><p class="sub">${c ? `‘${esc(c.name)}’에 쓰던 영상 파일(${clLen(c.dur)})을 고르면, 정해 둔 단계와 자막이 그대로 나옵니다.` : '캔바에서 내려받은 영상이나 휴대폰으로 찍은 영상을 고르면, 단계로 나누어 수업 화면에서 보여 줄 수 있습니다.'}</p><div class="shot vddrop"><p>영상 파일을 여기에 끌어다 놓아도 됩니다.<br>mp4 파일이 가장 잘 열립니다.</p></div>
    <p class="warn" id="vdE" role="alert" hidden></p><p class="sub" id="vdM" role="status"></p><input type="file" id="vdFile" accept="video/*,.mp4,.m4v,.mov,.webm" hidden><div class="row"><button type="button" class="main" data-x="pick">영상 고르기</button>${CLOSE}</div><p class="small">가지고 있는 영상 파일만 넣을 수 있고, 유튜브 주소로는 넣을 수 없습니다. ${CLNOTE}</p>`);
  const bad = t => { $('vdE').textContent = t; $('vdE').hidden = !t; };
  const take = async file => {
    if (!file || busy) return; bad(''); if (file.size > CLMB * 1048576) return bad(`영상 파일은 ${CLMB}MB까지 넣을 수 있습니다. 짧게 자르거나 화질을 낮추어 저장해 주세요.`);
    busy = true; $('vdM').textContent = '영상을 여는 중입니다.'; f.querySelector('.main').disabled = true; let got = null, key = '', why = '';
    try { got = await clRead(file); key = id || await clKey(file); } catch (e) { why = e?.message || '이 파일을 읽지 못했습니다. 파일을 이 기기로 내려받은 뒤 다시 골라 주세요.'; } busy = false; if (!f.isConnected) return;
    $('vdM').textContent = ''; f.querySelector('.main').disabled = false; if (why) return bad(why);
    const x = { b: file, url: got.url, at: Date.now(), o: owner }, old = clipOf('v/' + key);
    if (id && old && Math.abs(old.dur - got.dur) > 0.5) return bad(`‘${old.name}’에 쓰던 영상은 ${clLen(old.dur)}인데, 고른 영상은 ${clLen(got.dur)}입니다. 다른 영상이면 이 창을 닫고 ‘영상 넣기’로 새로 넣어 주세요.`);
    if (old) { const had = clipFiles.has(key), no = had ? '' : await keepClip(key, x); if (!f.isConnected) return; clDlg(key); return toast(no || (had ? '이미 넣은 영상입니다.' : '영상을 넣었습니다. 정해 둔 단계와 자막을 그대로 불러왔습니다.')); }
    const name = lsTidy((file.name || '').normalize('NFC').replace(/\.\w{2,4}$/, '').replace(/[_+]+/g, ' ')) || '우리 반 영상';
    clDlg('', { id: key, name, dur: got.dur, steps: clEven(got.dur, Math.max(1, Math.min(5, Math.round(got.dur / 3)))), own: true, read: true, at: 0, file: x });
  };
  $('vdFile').onchange = e => { take(e.target.files[0]); e.target.value = ''; };
  f.ondrop = e => { e.preventDefault(); if (!e.dataTransfer.files.length) return; const x = clipFile(e.dataTransfer.files); x ? take(x) : bad('영상 파일이 아닙니다. mp4 같은 영상 파일을 골라 주세요.'); };
  f.onsubmit = e => e.preventDefault(); f.onclick = e => { if (e.target.dataset.x === 'pick') $('vdFile').click(); }; f.querySelector('.main').focus();
}

/* ---------- 단계 정하기 ---------- */
// from부터 to까지 가면 멈추고 done을 부른다. 돌려주는 것을 부르면 지켜보기를 그만둔다
function clWatch(v, to, done, tick) {
  const off = new AbortController(), o = { signal: off.signal }, end = () => { if (off.signal.aborted) return; off.abort(); v.pause(); done(); };
  const look = () => { if (off.signal.aborted) return; if (!v.isConnected) return off.abort(); if (!v.seeking && v.currentTime >= to - 0.03) return end(); tick?.(v.currentTime); };
  const run = () => { look(); if (!off.signal.aborted) requestAnimationFrame(run); }; v.addEventListener('timeupdate', look, o); v.addEventListener('ended', end, o); requestAnimationFrame(run); return () => off.abort();
}
// kept: 닫았다가 이어서 쓰거나 새로 넣는 영상. file이 있으면 아직 저장하지 않은 영상이다
function clDlg(id, kept) {
  if (!ready()) return; const old = kept ? null : clipOf('v/' + id), d = kept || { ...old, was: '' }; if (!d.id) return; const now = () => JSON.stringify([d.name, d.steps, d.own, d.read]); d.was ??= ''; if (old) d.was = now();
  const x = d.file || clipFiles.get(d.id); if (!x) return; let stop = null;
  const f = openDlg(`<h2>영상 단계 정하기</h2><label class="f" for="vdN">영상 이름<input id="vdN" maxlength="${LSNAME}" autocomplete="off" value="${esc(d.name)}"></label>
    <div class="vdg"><div class="vdl"><video id="vdV" controls playsinline preload="auto" aria-label="넣은 영상"></video><div class="row"><button type="button" class="line" data-x="mark">여기를 단계 끝으로</button><b id="vdAt" class="vdat">0초</b></div><p class="sub" id="vdS" role="status"></p></div>
    <div class="stack"><div class="f stack" style="gap:6px"><b>똑같이 나누기</b><div class="row" role="group" aria-label="똑같이 나누기" id="vdC"></div><p class="small">직접 나누려면 ‘나누지 않기’를 누르고 영상을 튼 다음, 한 동작이 끝날 때마다 ‘여기를 단계 끝으로’를 누르세요.</p></div>
    <div><b>단계와 자막</b><p class="small">단계가 끝나는 곳에서 영상이 멈춥니다. 자막은 짧은 문장 하나가 좋습니다. 비워 두면 ‘${CLASK}’만 나옵니다.</p></div><div class="stack" id="vdL" style="gap:10px"></div></div></div>
    <div class="f stack" style="gap:6px"><b>소리</b><div class="row" role="group" aria-label="소리"><button type="button" class="chip" data-k="own">영상 소리 내기</button><button type="button" class="chip" data-k="read">자막 읽어 주기</button></div><p class="small">자막은 단계가 멈추었을 때 읽습니다. ‘끝까지 보기’에서는 영상이 나오는 동안 읽습니다.</p></div>
    <div class="warn" id="vdR" role="alert" hidden></div><p class="warn" id="vdE" role="alert" hidden></p><div class="row"><button class="main">저장</button><button type="button" class="line" data-x="try">저장하고 해 보기</button>${d.file ? '' : '<button type="button" class="line" data-x="out">영상 지우기</button>'}${CLOSE}</div><p class="small">${CLNOTE}</p>`, 'wide');
  const v = $('vdV'), bad = t => { $('vdE').textContent = t; $('vdE').hidden = !t; }, note = t => { $('vdS').textContent = t; }, at = () => { if ($('vdAt')) $('vdAt').textContent = `${clT(v.currentTime)}초`; }, halt = () => { stop?.(); stop = null; };
  v.src = clSrc(x); v.poster = x.url || ''; v.ontimeupdate = v.onseeked = at; v.onerror = () => bad('영상을 다시 열지 못했습니다. 이 창을 닫고 영상을 다시 넣어 주세요.');
  const show = () => {
    const n = d.steps.length, even = k => k === n && d.steps.every((s, i) => i === n - 1 || Math.abs(s.to - clT(d.dur * (i + 1) / n)) < 0.05), wash = d.dur >= 14 && d.dur <= 16.5 && !d.steps.some(s => s.t.trim());
    $('vdC').innerHTML = [1, 2, 3, 4, 5, 6, 8].filter(k => k === 1 || d.dur / k >= 1).map(k => `<button type="button" class="chip" data-n="${k}" aria-pressed="${even(k)}">${k === 1 ? '나누지 않기' : `${k}단계`}</button>`).join('') + (wash ? '<button type="button" class="chip" data-x="wash">손 씻기 5단계와 자막 넣기</button>' : '');
    $('vdL').innerHTML = d.steps.map((s, i) => `<div class="vdrow" role="group" aria-label="${i + 1}단계"><b>${i + 1}</b><input data-t="${i}" maxlength="${CLLEN}" autocomplete="off" aria-label="${i + 1}단계 자막" value="${esc(s.t)}" placeholder="${i ? '예: 비누로 문질러요.' : '예: 물로 손을 적셔요.'}"><div class="row"><span>${clT(clFrom(d, i))}초부터</span>${i === n - 1 ? '<span>끝까지</span>' : `<label><input type="number" data-to="${i}" step="0.1" min="${clT(clFrom(d, i) + CLMIN)}" max="${clT(d.steps[i + 1].to - CLMIN)}" inputmode="decimal" aria-label="${i + 1}단계가 끝나는 때(초)" value="${clT(s.to)}">초까지</label>`}<button type="button" class="line" data-see="${i}" aria-label="${i + 1}단계 보기">보기</button>${n > 1 ? `<button type="button" class="line" data-cut="${i}" aria-label="${i + 1}단계 지우기">지우기</button>` : ''}</div></div>`).join('');
    for (const b of f.querySelectorAll('[data-k]')) b.setAttribute('aria-pressed', d[b.dataset.k]);
  };
  const save = after => {
    bad(''); d.name = lsTidy(d.name); if (!d.name) { bad('영상 이름을 적어 주세요.'); return $('vdN').focus(); } halt(); v.pause();
    guard($('vdR'), { n: d.name, ...Object.fromEntries(d.steps.map((s, i) => ['t' + i, s.t])) }, '이대로 저장', async got => {
      const t = Date.now(), doc = cleanClip({ ...d, name: got.n, steps: d.steps.map((s, i) => ({ to: s.to, t: got['t' + i] })), at: d.at || t }), c = cls(), item = 'v/' + d.id; if (!doc || !put('clips', { ...doc, up: t }, d.id)) return;
      let no = '', add = false; if (d.file) { const kept = keepClip(d.id, d.file), ids = c.ids.filter(itemKind); add = !ids.includes(item) && ids.length < 6; if (add) setCls({ ids: [...ids, item] }); no = await kept; if (!f.isConnected) return; } after(no, add);
    });
  };
  f.oninput = e => { const { t } = e.target.dataset; bad(''); if (e.target.id === 'vdN') d.name = e.target.value; if (t) { const had = d.steps.some(s => s.t.trim()); d.steps[t].t = e.target.value; if (had !== d.steps.some(s => s.t.trim())) f.querySelector('[data-x=wash]')?.toggleAttribute('hidden', !had); } };
  f.onchange = e => {
    const { to } = e.target.dataset; if (to == null) return; const i = +to, lo = clT(clFrom(d, i) + CLMIN), hi = clT(d.steps[i + 1].to - CLMIN), n = clT(+e.target.value || 0), k = Math.min(hi, Math.max(lo, n)); d.steps[i].to = k; halt(); v.pause(); v.currentTime = k; show();
    note(k === n ? `${i + 1}단계가 ${k}초에서 끝납니다. 위의 영상에서 멈출 장면을 확인해 주세요.` : `${i + 1}단계는 ${lo}초에서 ${hi}초 사이에서 끝나야 해서 ${k}초로 맞추었습니다.`);
  };
  f.onkeydown = e => { if (e.key !== 'Enter' || e.isComposing || !e.target.matches('[data-t],[data-to],#vdN')) return; e.preventDefault(); const l = [...f.querySelectorAll('[data-t]')], i = l.indexOf(e.target); if (e.target.dataset.to) return void e.target.blur(); (l[i + 1] || (i < 0 ? l[0] : null))?.focus(); }; // 자막을 쓰다 Enter를 누르면 다음 자막으로 간다
  f.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const { x: act, k, n, see, cut } = b.dataset; if (act || k || n || see || cut) { bad(''); note(''); }
    if (k) { d[k] = !d[k]; return show(); }
    if (n) { d.caps = [...d.steps.map(s => s.t), ...(d.caps || []).slice(d.steps.length)]; d.steps = clEven(d.dur, +n, d.caps); show(); return f.querySelector(`[data-n="${n}"]`).focus(); }
    if (act === 'wash') { d.steps = CLWASH.map(([to, t]) => ({ to: to || d.dur, t })); show(); note('손 씻기 다섯 단계를 넣었습니다. ‘보기’를 눌러 영상과 맞는지 확인해 주세요.'); return f.querySelector('[data-see="0"]').focus(); }
    if (act === 'mark') {
      const t = clT(v.currentTime), i = d.steps.findIndex(s => t < s.to); if (i < 0 || t - clFrom(d, i) < CLMIN || d.steps[i].to - t < CLMIN) return note(t < CLMIN ? '먼저 영상을 틀어 주세요. 멈추고 싶은 곳에서 이 단추를 누르면 됩니다.' : `${t}초는 단계가 끝나는 곳과 너무 가깝습니다.`);
      if (d.steps.length >= CLMAX) return note(`${CLMAX}단계까지 나눌 수 있습니다.`); d.steps.splice(i, 1, { to: t, t: d.steps[i].t }, { to: d.steps[i].to, t: '' }); d.caps = null; show(); return note(`${i + 1}단계가 ${t}초에서 끝납니다.`);
    }
    if (see) { halt(); const s = d.steps[see], from = clFrom(d, +see); v.currentTime = from; stop = clWatch(v, s.to, halt); return void v.play().catch(() => {}); }
    if (cut) { const i = +cut; if (i === d.steps.length - 1) d.steps[i - 1].to = d.dur; d.steps.splice(i, 1); d.caps = null; halt(); show(); note('그 단계의 시간은 옆 단계에 합쳤습니다.'); return f.querySelector(`[data-cut="${Math.min(i, d.steps.length - 1)}"]`)?.focus() || f.querySelector('[data-t]').focus(); }
    if (act === 'try') return save(no => { closeDlg(); if (no) toast(no); openShow(['v/' + d.id], todays(), true); }); if (act === 'out') { closeDlg(); return clDrop(d.id); }
  };
  f.onsubmit = e => { e.preventDefault(); save((no, add) => { closeDlg(); toast(no || (add ? '영상을 저장하고 오늘 수업에 넣었습니다.' : '영상을 저장했습니다.')); }); };
  v.onpause = () => { if (v.paused && !v.seeking) halt(); }; keepText(f, () => clDlg(d.id, { ...d }), () => !!d.file || now() !== d.was); show();
}
// 파일은 되돌릴 수 있는 동안 두었다가 지운다. 그사이 창을 닫으면 다음에 열 때 tidyClips가 지운다
function clDrop(id) {
  const d = box.clips.get(id), x = clipFiles.get(id), item = 'v/' + id, had = cls().ids.includes(item); if (!d || !ready()) return;
  clipFiles.delete(id); drop('clips', id); if (had) setCls({ ids: cls().ids.filter(i => i !== item) }); const t = setTimeout(freeClip, 12000, id);
  toast(`‘${lsTidy(d.name)}’ 영상을 지웠습니다.`, '되돌리기', () => { clearTimeout(t); if (x) clipFiles.set(id, x); put('clips', d, id); if (had) setCls({ ids: [...cls().ids, item].slice(0, 6) }); });
}

/* ---------- 수업 화면에 넣기 ---------- */
function clCards(on) {
  const l = rows('clips').map(d => clipOf('v/' + d.id)).filter(c => c && (clipsIn || clipFiles.has(c.id)));
  return `<article class="card"><span class="tab">영상</span><h3>영상 보며 따라 하기</h3><div class="ths">${[BASE.영상보기, BASE.손씻기].map(s => img(s)).join('')}</div><p class="sub">가지고 있는 영상을 단계로 나누어 두면, 단계마다 저절로 멈추고 자막이 크게 나옵니다. 학생이 따라 한 뒤 ‘다음’을 누르면 이어집니다. Claude 사용량을 쓰지 않고, 영상은 이 기기에만 둡니다.</p><div class="row"><button type="button" class="line" data-clipadd>영상 넣기</button></div></article>` +
    l.map(c => { const i = 'v/' + c.id, y = on.includes(i), n = c.steps.length; return `<article class="card"><span class="tab">영상</span><h3>${esc(c.name)}</h3>${!clHere(i) ? `<p class="sub">이 기기에는 영상 파일이 없습니다. 쓰던 영상(${clLen(c.dur)})을 다시 넣으면 정해 둔 단계와 자막이 그대로 나옵니다.</p><div class="row"><button type="button" class="line" data-clipin="${esc(c.id)}">영상 파일 넣기</button><button type="button" class="line" data-clipout="${esc(c.id)}">지우기</button></div>` :
      `<div class="ths vdth">${img(clPic(c.id))}</div><p class="sub">${clLen(c.dur)} 영상, ${n > 1 ? `${n}단계로 나눔` : '나누지 않음'}</p><div class="row"><button type="button" class="chip" data-pick="${esc(i)}" aria-pressed="${y}">${y ? '오늘 수업에 넣음' : '오늘 수업에 넣기'}</button><button type="button" class="line" data-clipset="${esc(c.id)}">단계 정하기</button></div>`}</article>`; }).join('');
}

/* ---------- 학생 화면 ---------- */
// 고른 것은 S.live.clip에 둔다: { st: ready 고르기 전, play 나오는 중, held 잠깐 멈춤, stop 단계가 끝나 멈춤, end 끝, bad 열 수 없음, how: 'step' 하나씩 또는 'all' 끝까지, i: 몇째 단계, slow }
let clV = null, clStop = null, clNo = 0; // clV: 화면을 다시 그려도 이어서 쓰는 영상 하나
const clSt = () => S.live.clip ||= { st: 'ready', how: '', i: 0, slow: false }, clBusy = L => !!L && L.clip?.st === 'play' && !!clipIn(L.item);
const clAt = c => { const g = clSt(); g.i = Math.min(g.i, c.steps.length - 1); return g; };
const CLI = Object.fromEntries(Object.entries({ play: '<path d="M12 6v36l30-18z"/>', step: '<path d="M6 6v36l25-18zM35 7h8v34h-8z"/>', pause: '<path d="M10 7h10v34H10zM28 7h10v34H28z"/>', next: '<path d="M5 19h22V7l17 17-17 17V29H5z"/>', re: '<path d="M24 8a16 16 0 1 1-15.4 11.7" fill="none" stroke="currentColor" stroke-width="6"/><path d="M27 0v17L13 8.5z"/>', slow: '<path d="M4 31C5 13 31 13 33 31zM34 30c-1-9 1-14 6-14s7 7 2 9c-3 1-3 5-3 5z"/><path d="M8 33h7v7H8zM23 33h7v7h-7z"/>' }).map(([k, p]) => [k, `<svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">${p}</svg>`]));
const clBtn = (s, icon, t, main) => `<button type="button" class="${main ? 'main' : 'line'} vdb" data-s="${s}">${CLI[icon]}<span>${t}</span></button>`;
const clView = () => '<ol class="trail" id="vdT" hidden></ol><div class="vdbox" id="vdBox"></div><div class="vdui" id="vdU"></div>';
const clSay = () => { const c = clipOf(S.live.item), g = c && clAt(c); return !c ? '' : g.st === 'ready' ? `${c.name}. ${c.steps.length > 1 ? '어떻게 볼까요?' : '영상을 봐요.'}` : g.st === 'held' ? '이어서 볼까요?' : g.st === 'stop' ? c.steps[g.i].t || CLASK : g.st === 'end' ? clEnd(g) : g.st === 'bad' ? '영상을 열 수 없어요.' : ''; }, clEnd = g => g.how === 'step' ? '끝까지 했어요!' : '끝까지 봤어요!';
function clOpen(c) {
  if (clV?.dataset.id === c.id) return clV; clStop?.(); clStop = null; clV?.pause(); const v = clV = document.createElement('video'), g = clAt(c), x = clipFiles.get(c.id); v.onloadedmetadata = () => clShape(v); v.dataset.id = c.id; v.playsInline = true; v.preload = 'auto'; v.disablePictureInPicture = true; v.tabIndex = -1; v.setAttribute('aria-label', seen(c.name)); if (x.url) v.poster = x.url;
  v.onerror = () => { if (clV !== v || !S.live) return; clSt().st = 'bad'; clPaint(); };
  v.onpause = () => { if (clV === v && v.paused && !v.ended && v.isConnected && clStop) clHold(); }; // 이어폰 단추처럼 앱 밖에서 멈춘 것
  v.src = clSrc(x); if (g.st !== 'ready') v.currentTime = g.st === 'stop' || g.st === 'end' ? Math.max(0, c.steps[g.i].to - 0.05) : clFrom(c, g.i); return v;
}
// 세로로 긴 화면에서 영상과 자막이 멀어지지 않게, 상자를 영상의 모양에 맞춘다
const clShape = v => { if (v.videoWidth) v.parentNode?.style.setProperty('--ar', v.videoWidth / v.videoHeight); };
// 영상은 그대로 두고 둘레의 글과 단추만 바꾼다. 영상을 떼었다 붙이면 잠깐 끊기기 때문이다
function clPaint() {
  const L = S.live, el = $('vdBox'), c = el && L && shown() === 'clip' && clipOf(L.item); if (!c) return; const g = clAt(c), v = clOpen(c), n = c.steps.length, step = g.how === 'step', cap = g.st === 'ready' ? '' : seen(c.steps[g.i].t), had = $('vdU').contains(document.activeElement) || document.activeElement === document.body, more = L.ids.length > 1;
  if (v.parentNode !== el) el.replaceChildren(v); clShape(v); const list = g.st === 'end' && step && c.steps.some(s => s.t); el.hidden = list || g.st === 'bad';
  $('vdT').hidden = !step || g.st === 'bad'; $('vdT').setAttribute('aria-label', g.st === 'end' ? `${n}단계를 모두 했어요` : `${n}단계 가운데 ${g.i + 1}번째`); $('vdT').innerHTML = c.steps.map((_, i) => { const ok = i < g.i || g.st === 'end'; return `<li class="${ok ? 'done' : i === g.i ? 'now' : ''}">${ok ? '✓' : i + 1}</li>`; }).join('');
  const big = g.st === 'ready' ? n > 1 ? '어떻게 볼까요?' : '' : g.st === 'end' ? clEnd(g) : g.st === 'bad' ? '영상을 열 수 없어요.' : cap || (g.st === 'stop' ? CLASK : ''), hint = g.st === 'stop' && cap ? CLASK : g.st === 'play' && scanning() ? '누르면 멈춰요.' : '';
  const acts = { ready: n > 1 ? clBtn('clall', 'play', '끝까지 보기') + clBtn('clstep', 'step', '하나씩 따라 하기', 1) : clBtn('clall', 'play', '영상 보기', 1), play: clBtn('clhold', 'pause', '멈추기'), held: clBtn('clgo', 'play', '이어 보기', 1), bad: '',
    stop: clBtn('clre', 're', '다시 보기') + clBtn('clslow', 'slow', '천천히 보기') + clBtn('clnext', 'next', g.i + 1 < n ? '다음' : '다 했어요', 1), end: clBtn('clagain', 're', '처음부터 다시') + (!step && n > 1 ? clBtn('clstep', 'step', '하나씩 따라 하기', 1) : '') }[g.st] + (more && (g.st === 'end' || g.st === 'bad') ? `<button type="button" class="${g.st === 'end' && !step && n > 1 ? 'line' : 'main'}" data-s="home">다른 것 하기</button>` : '');
  $('vdU').innerHTML = `<p class="big">${esc(big)}</p>${list ? `<ol class="vdsum">${c.steps.map((s, i) => `<li><i class="ok">✓</i> ${esc(seen(s.t) || `${i + 1}단계`)}</li>`).join('')}</ol>` : `<p class="hint">${hint}</p>`}<div class="acts">${acts}</div>`;
  tap.top = null; if (had && !scanning()) ($('vdU').querySelector('.main') || $('vdU').querySelector('button'))?.focus({ preventScroll: true }); scanSet();
}
// 수업 화면을 통째로 다시 그린 뒤. 떼었다 붙인 영상은 멈추므로 다시 튼다
function clMount() { clPaint(); if (clBusy(S.live) && clV?.paused) clV.play().catch(() => clHold()); }
function clHold() { if (!clBusy(S.live)) return; clStop?.(); clStop = null; clV?.pause(); clNo++; S.live.clip.st = 'held'; clPaint(); }
function clHalt() { clStop?.(); clStop = null; clNo++; if (clV) { clV.onpause = clV.onerror = null; clV.pause(); clV.removeAttribute('src'); clV.load(); clV = null; } if (S.live) S.live.clip = null; }
function clPlay(from) {
  const c = clipOf(S.live.item), g = clAt(c), v = clOpen(c), all = g.how === 'all', quiet = nowView().voice === 'off', read = i => { const me = ++clNo, t = c.steps[i].t; if (!c.read || !t || quiet) return; v.volume = 0.3; tell(t).then(() => { if (me === clNo) v.volume = 1; }); }; // 자막을 읽는 동안에는 영상 소리를 줄인다
  hush(); clStop?.(); g.st = 'play'; clNo++; v.muted = quiet || !c.own; v.volume = 1; v.playbackRate = v.defaultPlaybackRate = g.slow ? CLSLOW : 1; if (Math.abs(v.currentTime - from) > 0.2) v.currentTime = from;
  clStop = clWatch(v, all ? c.dur : c.steps[g.i].to, () => { clStop = null; clNo++; if (!S.live?.clip) return; g.st = all ? 'end' : 'stop'; clPaint(); if (all) sayIt(clEnd(g)); else if (c.read) tell(clSay()); }, all ? t => { const i = c.steps.findIndex(s => t < s.to); if (i > g.i) { g.i = i; clCap(c); read(i); } } : undefined);
  v.play().catch(e => { if (clV !== v || e?.name === 'AbortError') return; if (e?.name === 'NotAllowedError' && !v.muted) { v.muted = true; v.play().catch(() => clHold()); } else if (e?.name === 'NotSupportedError') v.onerror?.(); else clHold(); }); // 소리를 막아 둔 창에서는 소리 없이 튼다
  clPaint(); if (all) read(g.i);
}
const clCap = c => { const p = $('vdU')?.querySelector('.big'); if (p) p.textContent = seen(c.steps[clSt().i].t); };
function clClick({ s }) {
  const c = clipOf(S.live.item), g = c && clAt(c); if (!c) return paintShow();
  if (s === 'clall' || s === 'clstep') { Object.assign(g, { how: s.slice(2), i: 0, slow: false }); return clPlay(0); } if (s === 'clagain') { Object.assign(g, { i: 0, slow: false }); return clPlay(0); }
  if (s === 'clhold') return clHold(); if (s === 'clgo') { const t = clV?.currentTime || 0, a = clFrom(c, g.i); return clPlay(t >= a - 0.2 && t < c.steps[g.i].to ? t : a); }
  if (s === 'clre' || s === 'clslow') { g.slow = s === 'clslow'; return clPlay(clFrom(c, g.i)); }
  if (s === 'clnext') { g.slow = false; if (g.i + 1 < c.steps.length) { g.i++; return clPlay(clFrom(c, g.i)); } g.st = 'end'; hush(); clPaint(); sayIt(clEnd(g)); }
}
