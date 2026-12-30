// 우리 반 사진. 사진은 이 기기(IndexedDB)에만 두고 저장소, Claude, 백업 파일에는 넣지 않는다
// 앱 안에서는 사진 대신 '@열쇠'만 주고받고, 화면에 그릴 때 picSrc가 사진으로 바꾼다. 그래서 저장하거나 보내는 글에 사진이 섞일 수 없다
// shots: 열쇠 → { w: 낱말이나 장면 설명, n: 장면이 든 노트의 id(낱말 사진이면 없음), url, at }. 차례 사진은 w 대신 kid에 학생 카드 id를 적는다
const ALBUM = { album: true, id: 'album', title: '우리 반 사진', text: '' }, BLANK = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg"/%3E';
let shots = new Map(), shotsIn = false, shotBy = null, facesTidy = false;
const shotId = x => x.kid ? 'f/' + x.kid : x.n ? `s/${x.n}/${hash(x.w)}` : symId(x.w);
const okShot = x => !!x && (x.kid ? typeof x.kid === 'string' && goodId(x.kid) : typeof x.w === 'string' && !!x.w.trim() && x.w.length < 2000) && (x.n == null || typeof x.n === 'string') && typeof x.url === 'string' && x.url.length < 2e6 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x.url);
// 이름이 든 낱말에 붙인 사진은, 저장된 글에서 그 이름이 별칭으로 바뀐 뒤에도 찾을 수 있게 두 가지로 적어 둔다
function shotKeys() {
  if (shotBy?.reg === reg && shotBy.shots === shots) return shotBy.m; const m = new Map([...shots.keys()].map(k => [k, k]));
  if (hasNames()) for (const [k, x] of shots) if (!x.kid) { const j = shotId({ ...x, w: veil(x.w) }); if (!m.has(j)) m.set(j, k); }
  shotBy = { m, reg, shots }; return m;
}
const photoOf = (w, n) => { const k = shotKeys().get(shotId({ w, n })); return k ? '@' + k : ''; };
const photoAt = ref => ref.startsWith('@v/') ? clipFiles.get(ref.slice(3)) : shots.get(ref.slice(1)), facePhoto = id => shots.has('f/' + id) ? '@f/' + id : '';
// 카드가 지워진 학생의 사진은 이름처럼 다음에 열 때 이 기기에서도 지운다
function tidyFaces() {
  if (facesTidy || mode !== 'db' || !shotsIn) return; facesTidy = true; const gone = [...shots].filter(([, x]) => x.kid ? !box.students.has(x.kid) : nwKidOf(x.n) && !box.students.has(nwKidOf(x.n))).map(([k]) => k); if (gone.length) keepShots([], gone);
}

/* ---------- 이 기기에 넣고 꺼내기 ---------- */
function devStore(name) { let db = null; return (how, f) => (db ||= new Promise((r, no) => { const q = indexedDB.open(name, 1); q.onupgradeneeded = () => q.result.createObjectStore('p', { keyPath: 'k' }); q.onsuccess = () => r(q.result); q.onerror = () => no(q.error); })).then(db => new Promise((r, no) => { const t = db.transaction('p', how), q = f(t.objectStore('p')); t.oncomplete = () => r(q?.result); t.onerror = t.onabort = () => no(t.error); })); }
const inShots = devStore('class-photos');
function shotsNew(m) { shots = m; paintClass(); if (S.live) paintShow(false); }
async function loadShots() {
  const got = await Promise.race([inShots('readonly', s => s.getAll()).catch(() => null), new Promise(r => setTimeout(r, 4000, null))]);
  shotsIn = true; shotsNew(got ? new Map(got.filter(okShot).map(({ k, ...x }) => [k, x])) : shots); tidyFaces();
}
addEventListener('storage', e => { if (e.key === 'photos') loadShots(); }); // 다른 창에서 사진을 바꾸었을 때
// add: 넣을 사진들, del: 뺄 열쇠들. 기기에 넣지 못해도 이 창에서는 쓸 수 있다
async function keepShots(add, del = []) {
  const m = new Map(shots); for (const k of del) m.delete(k); for (const x of add) m.set(shotId(x), x); shotsNew(m);
  try { await inShots('readwrite', s => { for (const k of del) s.delete(k); for (const x of add) s.put({ ...x, k: shotId(x) }); }); local.set('photos', Date.now()); return ''; }
  catch (e) { return e?.name === 'QuotaExceededError' ? '이 기기의 저장 공간이 부족해 창을 닫으면 사진이 사라집니다.' : '이 창에서는 사진을 기억해 둘 수 없습니다. 창을 닫으면 사라집니다.'; }
}
async function dropShots(keys, msg, after) {
  const was = keys.map(k => shots.get(k)).filter(Boolean); if (!was.length) return; const bad = await keepShots([], keys); toast(bad || msg, '되돌리기', () => { keepShots(was); after?.(); });
}

/* ---------- 사진 고르고 자르기 ---------- */
const imageIn = l => [...(l || [])].find(f => /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|bmp|hei[cf])$/i.test(f.name || ''));
// 캔버스에 다시 그리므로 찍은 곳과 날짜 같은 숨은 정보는 남지 않는다
async function readShot(file) {
  const url = URL.createObjectURL(file); try {
    const i = new Image(); i.src = url; await i.decode(); const r = Math.min(1, 2400 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * r); c.height = Math.round(i.naturalHeight * r); if (!c.width || !c.height) throw 0;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); return c;
  } finally { URL.revokeObjectURL(url); }
}
for (const t of ['dragover', 'drop']) addEventListener(t, e => { if ([...e.dataTransfer?.types || []].includes('Files')) e.preventDefault(); }); // 창 밖에 떨어뜨려도 앱이 사진으로 바뀌지 않게
const SHOTNOTE = '사진은 이 기기에만 두고 Claude나 저장소로 보내지 않습니다. 학생 얼굴이 나오는 사진은 보호자 동의를 먼저 확인하고, 필요한 만큼만 잘라 쓰세요.';
// o: { w: 낱말이나 장면 설명, n: 노트 id, kid: 차례 사진이면 학생 카드 id, name: 보여 줄 말, dirty: 돌아갈 창에 쓰던 내용이 있는지 }. 끝나면 back으로 돌아간다
function shotDlg({ w, n = '', kid = '', name = w, dirty }, back) {
  const rec = kid ? { kid } : n ? { w, n } : { w: w.trim() }, W = n ? 960 : 640, H = n ? 540 : 640, had = () => shotKeys().get(shotId(rec)); let src = null, cx = 0, cy = 0, z = 1, busy = false;
  const f = openDlg(`<h2>사진 넣기</h2><p class="sub">${kid ? `‘누구 차례인가요?’ 화면에서 ${esc(name)} 자리에 나올 사진입니다. 얼굴 대신 이름표나 좋아하는 물건을 찍어도 됩니다.` : n.startsWith('news/') ? `${esc(name)}에 넣을 사진입니다. 다른 학생이 함께 나오지 않는지 살펴봐 주세요.` : n ? `‘${esc(name)}’ 장면에 나올 사진입니다.` : `‘${esc(name)}’ 낱말이 나오는 판과 놀이에 모두 이 사진을 씁니다.`}</p><div class="shot" id="sBox" style="aspect-ratio:${W}/${H}"></div>
    <label class="f" for="sZoom" id="sZ" hidden>사진을 끌어서 자리를 맞추고, 아래 막대로 크기를 바꾸세요<input type="range" id="sZoom" min="0" max="100"></label><p class="warn" id="sE" role="alert" hidden></p><input type="file" id="sFile" accept="image/*" hidden><div class="row" id="sB"></div><p class="small">${SHOTNOTE}</p>`);
  const cover = () => Math.max(W / src.width, H / src.height), least = () => Math.min(W / src.width, H / src.height) / cover(), MOST = 5, bad = t => { $('sE').textContent = t; $('sE').hidden = !t; };
  const paintIt = () => {
    const c = $('sCv'), g = c.getContext('2d'), s = cover() * z, hw = W / 2 / s, hh = H / 2 / s, hold = (v, h, l) => l > 2 * h ? Math.min(l - h, Math.max(h, v)) : l / 2; cx = hold(cx, hw, src.width); cy = hold(cy, hh, src.height);
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = 'high'; g.setTransform(s, 0, 0, s, W / 2 - cx * s, H / 2 - cy * s); g.drawImage(src, 0, 0);
  };
  const size = v => { z = Math.min(MOST, Math.max(least(), v)); $('sZoom').value = 100 * Math.log(z / least()) / Math.log(MOST / least()); paintIt(); };
  const show = () => {
    const k = had(); $('sZ').hidden = !src; $('sBox').innerHTML = src ? `<canvas id="sCv" width="${W}" height="${H}" tabindex="0" role="img" aria-label="고른 사진. 화살표 키로 움직일 수 있습니다"></canvas>` : k ? `<img src="${esc(shots.get(k).url)}" alt="지금 쓰는 사진">` : '<p>사진을 여기에 끌어다 놓거나<br>Ctrl+V로 붙여 넣어도 됩니다.</p>';
    $('sB').innerHTML = `${src ? '<button class="main">이 사진 쓰기</button><button type="button" class="line" data-s="turn">돌리기</button>' : ''}<button type="button" class="${src || k ? 'line' : 'main'}" data-s="pick">${src || k ? '다른 사진 고르기' : '사진 고르기'}</button>${!src && k ? '<button type="button" class="line" data-s="drop">사진 빼기</button>' : ''}<button type="button" class="line" data-s="back">돌아가기</button>`; if (src) size(z);
  };
  const take = async file => {
    if (!file || busy) return; busy = true; bad(''); let c = null; try { c = await readShot(file); } catch {} busy = false; if (!f.isConnected) return;
    if (!c) return bad('이 파일은 사진으로 열 수 없습니다. 아이폰 사진(HEIC)이면 JPG로 바꾼 뒤 골라 주세요.'); src = c; cx = c.width / 2; cy = c.height / 2; z = 1; show(); $('sB').querySelector('.main').focus();
  };
  const pts = new Map(), far = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; }, box1 = $('sBox');
  box1.onpointerdown = e => { if (!src) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { box1.setPointerCapture(e.pointerId); } catch {} };
  box1.onpointermove = e => {
    const p = pts.get(e.pointerId); if (!p || !src) return; const two = pts.size === 2 && far(), k = W / box1.clientWidth / (cover() * z) / pts.size; cx -= (e.clientX - p.x) * k; cy -= (e.clientY - p.y) * k; p.x = e.clientX; p.y = e.clientY; size(two ? z * far() / two : z); // 두 손가락으로 벌리면 커진다
  };
  box1.onpointerup = box1.onpointercancel = e => pts.delete(e.pointerId);
  box1.addEventListener('wheel', e => { if (src) { e.preventDefault(); size(z * (e.deltaY < 0 ? 1.1 : 0.9)); } }, { passive: false });
  f.onkeydown = e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || e.target.id !== 'sCv') return; e.preventDefault(); const s = 24 / (cover() * z); cx += d[0] * s; cy += d[1] * s; paintIt(); };
  f.oninput = e => { if (e.target.id === 'sZoom') { z = least() * (MOST / least()) ** (e.target.value / 100); paintIt(); } };
  $('sFile').onchange = e => { take(e.target.files[0]); e.target.value = ''; };
  f.ondrop = e => { e.preventDefault(); take(imageIn(e.dataTransfer.files)); }; f.addEventListener('paste', e => { const x = imageIn(e.clipboardData?.files); if (x) { e.preventDefault(); take(x); } });
  f.onclick = async e => {
    const s = e.target.dataset.s; if (s === 'pick') $('sFile').click(); if (s === 'back') back();
    if (s === 'turn') { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = src.height; c.height = src.width; g.translate(c.width, 0); g.rotate(Math.PI / 2); g.drawImage(src, 0, 0); src = c; cx = c.width / 2; cy = c.height / 2; z = 1; show(); $('sB').querySelector('[data-s=turn]').focus(); }
    if (s === 'drop') { dropShots([had()], '사진을 뺐습니다.', () => dlg.open && back()); back(); }
  };
  f.onsubmit = async e => {
    e.preventDefault(); if (!src || busy) return; busy = true; const k = had(), x = { ...rec, url: $('sCv').toDataURL('image/jpeg', 0.86), at: Date.now() }, no = await keepShots([x], k && k !== shotId(x) ? [k] : []); if (!f.isConnected) return; back(); toast(no || '사진을 넣었습니다.');
  };
  if (dirty) keepText(f, back, dirty); show(); $('sB').querySelector('button').focus();
}

/* ---------- 사진 모음 ---------- */
const wordShots = () => [...shots].filter(([, x]) => !x.n && !x.kid).sort(([, a], [, b]) => b.at - a.at);
function albumCard(c, on) {
  const l = wordShots(), n = l.length;
  return `<article class="card"><span class="tab">사진</span><h3>우리 반 사진</h3>${n ? `<div class="ths">${l.slice(0, 4).map(([k]) => img('@' + k)).join('')}</div>` : ''}<p class="sub">교실의 물건과 장소를 찍어 낱말에 붙이면 의사소통판, 먼저 나중에 판, 놀이에 그 사진이 나옵니다. 사진은 이 기기에만 둡니다.</p>${gameItems(ALBUM, 'listen').length ? gameChips(ALBUM, on) : n ? '<p class="small">사진이 두 장 이상이면 놀이로도 쓸 수 있습니다.</p>' : ''}<div class="row"><button type="button" class="line" data-album>${shots.size ? '사진 보기' : '사진 넣기'}</button></div></article>`;
}
function albumDlg({ on = '', err = '' } = {}) {
  const f = openDlg(`<h2>우리 반 사진</h2><p class="sub">낱말에 사진을 붙이면 그 낱말이 나오는 판과 놀이에 모두 보입니다. 다른 기기에서는 보이지 않으니, 수업에 쓸 컴퓨터에서 넣거나 아래에서 파일로 옮겨 주세요.</p>
    <div class="row addw"><label class="f" for="aW">사진을 붙일 낱말<input id="aW" maxlength="20" autocomplete="off" placeholder="예: 급식실"></label><button class="main">사진 넣기</button></div><p class="warn" id="aE" role="alert" hidden></p><div class="shots" id="aL"></div><div id="aOn"></div>
    <h3>다른 기기로 옮기기</h3><p class="sub">사진은 전체 백업에 들어가지 않습니다. 잃어버리지 않게 따로 파일로 만들어 두세요.</p><input type="file" id="aFile" accept=".json,application/json" hidden><div class="row" id="aB"></div>`, 'wide');
  const bad = t => { $('aE').textContent = t; $('aE').hidden = !t; }, nameOf = x => x.kid ? box.students.get(x.kid)?.alias || '지운 학생' : x.w, under = x => x.kid ? '차례 사진' : x.n ? x.n.startsWith('news/') ? (nwOwns(x.n) ? '한 주 소식' : '지운 소식') : box.saved.get(x.n)?.title || (mode === 'db' ? '지운 노트' : '') : '', lost = () => mode === 'db' ? [...shots].filter(([, x]) => x.kid ? !box.students.has(x.kid) : x.n && !box.saved.has(x.n) && !nwOwns(x.n)).map(([k]) => k) : [];
  const show = () => {
    const list = [...shots].sort(([, a], [, b]) => b.at - a.at), x = shots.get(on), gone = lost(); if (!x) on = '';
    $('aL').innerHTML = list.map(([k, y]) => `<button type="button" class="line" data-k="${esc(k)}" aria-pressed="${k === on}">${img('@' + k)}<span>${esc(nameOf(y).slice(0, 24))}</span>${under(y) ? `<span class="small">${esc(under(y))}</span>` : ''}</button>`).join('') || '<p class="sub">아직 넣은 사진이 없습니다.</p>';
    $('aOn').innerHTML = x ? `<div class="box pickd"><b>${esc(nameOf(x))}</b>${x.n || x.kid ? '' : `<div class="send"><input id="aN" maxlength="20" autocomplete="off" aria-label="낱말 고치기" value="${esc(x.w)}"><button type="button" class="line" data-a="name">낱말 고치기</button></div>`}<div class="row"><button type="button" class="line" data-a="swap">사진 바꾸기</button><button type="button" class="line" data-a="drop">사진 지우기</button></div></div>` : '';
    $('aB').innerHTML = `${shots.size && downloads ? '<button type="button" class="line" data-a="save">사진 파일 만들기</button>' : ''}<button type="button" class="line" data-a="load">사진 파일 불러오기</button>${gone.length ? `<button type="button" class="line" data-a="gone">지운 노트와 소식, 학생의 사진 ${gone.length}장 지우기</button>` : ''}${shots.size ? '<button type="button" class="line" data-a="all">이 기기에서 사진 모두 지우기</button>' : ''}${CLOSE}`;
  };
  const drop = (keys, msg) => { dropShots(keys, msg, () => f.isConnected && show()); show(); };
  f.oninput = () => bad('');
  f.onsubmit = e => { e.preventDefault(); if (document.activeElement?.id === 'aN') return f.querySelector('[data-a=name]').click(); const w = $('aW').value.trim().replace(/\s+/g, ' '); if (!symWord(w)) { bad('사진을 붙일 낱말을 적어 주세요.'); return $('aW').focus(); } shotDlg({ w }, () => albumDlg()); };
  f.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return; const { k, a } = b.dataset, x = shots.get(on);
    if (k) { on = k === on ? '' : k; show(); return [...f.querySelectorAll('[data-k]')].find(y => y.dataset.k === k)?.focus(); }
    if (a === 'swap') { const at = on; return shotDlg({ ...x, name: nameOf(x) }, () => albumDlg({ on: at })); }
    if (a === 'drop') return drop([on], '사진을 지웠습니다.'); if (a === 'gone') return drop(lost(), '쓰지 않는 사진을 지웠습니다.'); if (a === 'all') return drop([...shots.keys()], '이 기기에서 사진을 모두 지웠습니다.');
    if (a === 'name') { const w = $('aN').value.trim().replace(/\s+/g, ' '), to = shotId({ w }); if (!symWord(w)) return bad('사진을 붙일 낱말을 적어 주세요.'); if (to !== on && shots.has(to)) return bad(`‘${w}’에는 이미 사진이 있습니다.`); const no = await keepShots([{ ...x, w }], to === on ? [] : [on]); on = to; if (!f.isConnected) return; show(); return toast(no || '낱말을 고쳤습니다.'); }
    if (a === 'save') return shotsOut(); if (a === 'load') $('aFile').click();
  };
  $('aFile').onchange = async e => { const x = e.target.files[0]; if (x) shotsBack(x.size > 300e6 ? '' : await x.text().catch(() => '')); };
  show(); bad(err); if (!on) $('aW').focus();
}

/* ---------- 사진 파일 ---------- */
const shotsOut = () => fileDlg({ h: '사진 파일 만들기', intro: `우리 반 사진 ${shots.size}장을 파일 하나에 담습니다.${[...shots.values()].some(x => x.kid) ? ' <b>학생 차례 사진도 들어 있으니 꼭 비밀번호로 잠가 주세요.</b>' : ''} 다른 기기에서 이 앱을 열고 수업 화면의 우리 반 사진에서 불러오세요.`, risk: '잠그지 않은 파일은 누구나 열어 사진을 볼 수 있습니다. 공용 컴퓨터나 메신저에는 두지 마세요.', name: '우리반교무실-사진', make: pw => makeFile(pw, [...shots.values()], '우리 반 사진', 'photos'), done: () => { albumDlg(); toast('사진 파일을 저장했습니다. 다 옮긴 뒤에는 파일을 지워 주세요.'); } });
const askPwDlg = msg => new Promise(r => {
  const f = openDlg(`<h2>비밀번호를 적어 주세요</h2><label class="f" for="kPw">이 파일을 만들 때 정한 비밀번호<input id="kPw" type="password" autocomplete="off" maxlength="100"></label><p class="warn" role="alert"${msg ? '' : ' hidden'}>${esc(msg)}</p><p class="sub" id="kMsg" role="status"></p><div class="row"><button class="main">열기</button>${CLOSE}</div>`), no = () => r(null);
  dlg.addEventListener('close', no, { once: true }); $('kPw').focus(); f.onsubmit = e => { e.preventDefault(); const v = $('kPw').value; if (!v) return; dlg.removeEventListener('close', no); $('kMsg').textContent = '파일을 여는 중입니다.'; r(v); };
});
async function shotsBack(text) {
  let raw = null; for (let msg = ''; ;) { try { raw = await unseal(readApp(text, 'photos'), () => askPwDlg(msg)); break; } catch (e) { if (e.again) { msg = e.message; continue; } return albumDlg({ err: e.message }); } }
  if (!raw || !dlg.open) return; const all = Object.values(raw), good = all.filter(okShot).map(({ w, n, kid, url, at }) => ({ ...(kid ? { kid } : { w, ...(n && { n }) }), url, at: Number(at) || Date.now() })), add = good.filter(x => !((shots.get(shotId(x))?.at || 0) >= x.at)); // 같은 자리에 사진이 있으면 나중에 넣은 것을 남긴다
  const no = add.length ? await keepShots(add) : ''; albumDlg(); toast(no || (add.length ? `사진 ${add.length}장을 불러왔습니다.${good.length > add.length ? ` ${good.length - add.length}장은 이미 있습니다.` : ''}` : good.length ? '이미 모두 들어 있는 사진입니다.' : '파일에 불러올 사진이 없습니다.'));
}
