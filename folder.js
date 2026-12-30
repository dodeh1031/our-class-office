// 바탕화면 앱일 때만 되는 일: 노트를 컴퓨터 폴더에 .md 파일로 넣기, 앱 아이콘, 인쇄
// 하는 일은 고른 폴더에 쓰기, 그 파일이 밖에서 바뀌었는지 읽어 보기, 제목이 바뀐 노트의 예전 파일을 휴지통에 넣기, 폴더 열기뿐이다
let desk = null, downloads = null, tts = null, fileQ = Promise.resolve();
const HOME = '~/Documents/우리 반 교무실';
const pref = () => ({ on: false, dir: HOME, ...box.prefs.get('folder') });
const fileBase = t => { const c = cleanTitle(t); return /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(c) ? '_' + c : c; };
const code = e => String(e?.message || '').split(':')[0];

// Obsidian에서도 읽는 모양. 교무실판은 본문이 밖에서 고쳐졌는지 알아보는 표시
function fileText(n) {
  const q = s => JSON.stringify(String(s)), body = n.text.trim(), kids = (n.kids || []).map(i => box.students.get(i)?.alias).filter(Boolean);
  return ['---', `직원: ${q(`[[${staffOf(n.staff).name}]]`)}`, ...(kids.length ? ['학생:', ...kids.map(a => '  - ' + q(`[[${a}]]`))] : []), ...(n.tags?.length ? ['tags:', ...n.tags.map(t => '  - ' + q(t))] : []),
    ...(n.kind === 'hub' ? ['종류: 목차'] : n.kind === 'mem' ? ['종류: 기억'] : []), ...(n.sum ? ['요약: ' + q(n.sum)] : []),
    `만든날: ${new Date(n.at).toLocaleDateString('sv-SE')}`, `교무실: ${n.id}`, `교무실판: ${hash(body)}`, '---', '', body, ''].join('\n');
}
function whose(text, id) {
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text.replace(/\r\n/g, '\n'));
  if (!m || /^교무실: (.+)$/m.exec(m[1])?.[1] !== id) return 'other';
  return /^교무실판: (.+)$/m.exec(m[1])?.[1] === hash(m[2].trim()) ? 'ours' : 'edited';
}
const lookAt = async (path, id) => { try { return whose(await desk.fs.readFile(path, 'utf8'), id); } catch (e) { if (code(e) === 'ENOENT') return 'none'; throw e; } };
async function writeNote(n, before) {
  const dir = pref().dir; await desk.fs.mkdir(dir, { recursive: true });
  let path = `${dir}/${fileBase(n.title)}.md`, st = await lookAt(path, n.id);
  // 다른 파일이거나 밖에서 고친 파일이면 덮어쓰지 않고 번호를 붙인다
  for (let i = 2; st === 'other' || st === 'edited'; i++) { if (i > 50) throw new Error('EEXIST: 같은 이름이 너무 많음'); path = `${dir}/${fileBase(n.title)} (${i}).md`; st = await lookAt(path, n.id); }
  await desk.fs.writeFile(path, fileText(n), 'utf8');
  if (before && fileBase(before) !== fileBase(n.title)) { const old = `${dir}/${fileBase(before)}.md`; if (await lookAt(old, n.id) === 'ours') await desk.shell.trashItem(old).catch(() => {}); }
  return path;
}
function folderErr(e) {
  const c = code(e);
  if (c === 'EPERM' || c === 'EACCES') toast('폴더에 쓰는 것이 허락되지 않았습니다. 앱 안에는 저장되어 있습니다.', '권한 보기', () => desk.permissions.manage().catch(() => {}));
  else toast(c === 'ENOTSUP' ? '창이 가려져 있어 폴더에 넣지 못했습니다. 다시 저장해 주세요.' : '폴더에 넣지 못했습니다. 설정에서 폴더 주소를 확인해 주세요.');
}
// 켜져 있을 때만 쓴다. 한 번에 하나씩
function fileNote(n, before) {
  if (!desk?.fs || !pref().on) return Promise.resolve(false);
  return fileQ = fileQ.then(() => writeNote(n, before)).catch(e => { folderErr(e); return false; });
}
async function fileAll() {
  let ok = 0; const list = rows('saved').filter(n => !n.demo);
  if (!list.length) return toast('아직 저장한 노트가 없습니다. 이제부터 저장하는 노트가 폴더에 들어갑니다.');
  for (const n of list) { try { await writeNote(n); ok++; } catch (e) { folderErr(e); break; } }
  if (ok === list.length) toast(`노트 ${ok}개를 폴더에 넣었습니다.`);
}

function paintSet() {
  const p = pref(), app = !!desk?.fs;
  $('setApp').innerHTML = `<h3>바탕화면 앱</h3>` + (app ? '<p>지금 바탕화면 앱으로 쓰고 있습니다.</p>'
    : '<p>Claude 데스크톱 앱에서 이 페이지를 열고, 위쪽 메뉴의 <b>앱으로 설치(Install as app)</b>를 누르면 바탕화면 앱이 됩니다. 앱으로 열면 폴더 저장도 쓸 수 있습니다.</p>');
  if ($('setFolder').contains(document.activeElement) && document.activeElement.id === 'fDir') return;
  $('setFolder').innerHTML = `<h3>내 컴퓨터 폴더에 저장</h3><p class="sub">지식그물에 저장한 노트를 파일(.md)로도 넣어 둡니다. Obsidian에서 이 폴더를 열면 노트와 연결이 그대로 보입니다.</p>` + (app ? `
    <label class="f" for="fDir">폴더 주소<input id="fDir" value="${esc(p.dir)}" spellcheck="false"></label>
    <div class="row">${p.on ? '<button type="button" class="main" data-f="open">폴더 열기</button><button type="button" class="line" data-f="save">주소 바꾸기</button><button type="button" class="line" data-f="all">모든 노트 다시 넣기</button><button type="button" class="line" data-f="off">끄기</button>' : '<button type="button" class="main" data-f="on">폴더 저장 켜기</button>'}</div>
    <p class="small">처음 켤 때 이 앱이 컴퓨터의 파일을 바꾸고 프로그램을 실행할 수 있다는 넓은 권한을 묻습니다. 교무실은 위 폴더에 노트를 넣고, 그 파일이 밖에서 바뀌었는지 읽어 보고, 폴더를 여는 데만 씁니다. 밖에서 고친 파일은 덮어쓰지 않고, 앱에서 노트를 지워도 파일은 남습니다. 노트 제목을 바꾸면 예전 제목의 파일은 휴지통으로 옮깁니다.</p>` : '<p>바탕화면 앱에서만 쓸 수 있습니다. 지금은 앱 안의 지식그물에만 저장합니다.</p>');
}
$('setFolder').onclick = async e => {
  const f = e.target.dataset.f; if (!f || !ready()) return;
  const dir = $('fDir').value.trim().replace(/^["']|["']$/g, '').replace(/[\\/]+$/, '') || HOME;
  const keep = on => { document.activeElement?.blur(); put('prefs', { on, dir }, 'folder'); };
  if (f === 'off') { keep(false); return toast('폴더 저장을 껐습니다. 이미 넣은 파일은 그대로 있습니다.'); }
  try {
    if (f === 'on' || f === 'save') { await desk.fs.mkdir(dir, { recursive: true }); keep(true); await fileAll(); }
    if (f === 'all') await fileAll();
    if (f === 'open') { const real = await desk.fs.realpath(pref().dir); await desk.shell.openPath(real).catch(() => desk.shell.showItemInFolder(real)); }
  } catch (x) { folderErr(x); }
};

const printOut = (title, text) => printPage(title, cleanHtml(text.replace(/^\s*관련\s*:.*$/gm, '')));
// 그림판, 낱말 카드, 그림 순서표의 인쇄 모양
const PCSS = `.sn{display:inline-block}.pb{display:grid}.pb div{border:1.5pt solid #333;margin:0 -1.5pt -1.5pt 0;padding:8pt;text-align:center;break-inside:avoid;display:grid;align-content:center;justify-items:center;gap:4pt}.pb img{width:100%;max-width:46mm;height:auto}.pb b{font-size:20pt;line-height:1.2}.pb.cut{grid-template-columns:repeat(2,80mm);justify-content:center}.pb.cut div{border:1pt dashed #777;height:80mm}.pb.cut b{font-size:26pt}.pp>div{display:grid;grid-template-columns:72mm 1fr;gap:8mm;align-items:center;break-inside:avoid;border-bottom:1pt solid #999;padding:4mm 0}.pp img{width:72mm;height:auto;border:1pt solid #333}.pp p{display:grid;grid-template-columns:auto minmax(0,1fr);gap:3.5mm;font-size:20pt;line-height:1.4;margin:0;text-wrap:balance}.pp .nopic{border:1pt dashed #777;min-height:40mm;display:grid;place-items:center;text-align:center;padding:4mm;color:#555}`;
// 문장이 끝나는 곳에서 먼저 줄을 바꾼다
const bySent = t => String(t).replace(/([.?!])\s+/g, '$1\n').split('\n').map(s => `<span class="sn">${esc(s)}</span>`).join(' ');
async function printPage(title, body, head = title, css = '') { // head: 종이에 찍히는 제목. 파일 이름에는 늘 별칭을 쓴다
  if (!css.includes('@page')) css += '@page{size:A4;margin:12mm}';
  const html = ((head ? `<h1>${esc(head)}</h1>` : '') + body).replace(/([’”)])(?=[가-힣])/g, '$1\u2060'); // 닫는 따옴표와 조사 사이에서 줄이 바뀌지 않게 한다
  if (desk?.window?.print) { $('print').innerHTML = `<style>@media print{${PCSS}${css}}</style>` + html; await Promise.all([...$('print').querySelectorAll('img')].map(i => i.decode().catch(() => {}))); try { await desk.window.print(); return true; } catch { toast('인쇄 창을 열지 못했습니다. 화면을 한 번 누른 뒤 다시 해 주세요.'); } return; }
  if (!downloads) return toast('여기서는 인쇄 파일을 만들 수 없습니다. 복사해서 문서에 붙여 넣어 주세요.');
  const page = `<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><title>${esc(title)}</title><style>*{box-sizing:border-box}body{font:17px/1.7 "Malgun Gothic","Apple SD Gothic Neo",sans-serif;max-width:720px;margin:32px auto;padding:0 16px;word-break:keep-all;overflow-wrap:anywhere;text-wrap:pretty}h1{font-size:22pt;line-height:1.3;margin:0 0 5mm}p{margin:0 0 2mm}ul,ol{margin:0 0 3mm;padding-left:1.4em}table{border-collapse:collapse;width:100%}td,th{border:1.5px solid #333;padding:10px;text-align:left;vertical-align:top}h3{margin:6mm 0 2mm;break-after:avoid}tr,li{break-inside:avoid}${PCSS}${css}.hl :is(h2,h3){font-weight:700}@media print{body{margin:0;padding:0;max-width:none;font-size:12.5pt;line-height:1.6}}</style><body>${html}</body></html>`;
  try { await downloads.save({ filename: fileBase(title) + '.html', data: page }); toast('받은 파일을 열고 Ctrl+P를 누르면 인쇄할 수 있습니다.'); return true; } catch (e) { if (e?.code !== 'declined') toast('파일로 저장하지 못했습니다. 복사해서 문서에 붙여 넣어 주세요.'); }
}
let speaking = false;
async function readOut(text, btn) {
  if (speaking) return tts?.stop();
  const t = plainText(text).replace(/^\s*\|?[\s:|-]+\|?\s*$/gm, '').replace(/[|#]/g, ' ').trim();
  speaking = true; const was = btn.textContent; btn.textContent = '그만 듣기'; if (t.length > 2000) toast('앞부분 2,000자까지만 읽습니다.');
  try { await tts.speak(t.slice(0, 2000), { language: 'ko', rate: 0.9 }); } catch {}
  speaking = false; btn.textContent = was;
}

async function appIcon() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), i = new Image();
  i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#ffd43b"/><rect x="14" y="20" width="100" height="62" rx="5" fill="#1f5c47" stroke="#c27b42" stroke-width="7"/><svg x="34" y="24" width="62" height="62" viewBox="0 0 96 96">${ART.pencil}</svg><path d="M8 82h112v14H8z" fill="#dc9c63"/><path d="M16 96h96v32H16z" fill="#99592b"/></svg>`);
  await i.decode(); g.drawImage(i, 0, 0, 256, 256); return c.toDataURL('image/png');
}
async function openDesk() {
  use('tts').then(x => { tts = x && maskedVoice(x); paintNet(); paintClass(); }); use('downloads').then(x => { downloads = x; paintBackup(); });
  const d = await use('desktop');
  if (d?.fs) {
    desk = d;
    appIcon().then(p => d.app.dock.setIcon(p)).catch(() => {});
    d.window.setOptions({ width: 1360, height: 860, minWidth: 380, minHeight: 560 }).catch(() => {}); // 값을 바꾸면 창이 다시 열리므로 늘 같은 값
  } else if (d?.install) {
    const b = $('inst'), show = st => { if (st === 'opened' || st === 'cancelled') return; const open = st === 'installed' && d.install.open; b.hidden = !(open || st === 'available'); b.textContent = open ? '앱 열기' : '앱으로 설치'; b.onclick = () => d.install[open ? 'open' : 'request']().then(r => { if (r === 'failed') toast('설치하지 못했습니다. Claude 앱의 메뉴에서 다시 해 주세요.'); show(r); }).catch(() => {}); };
    d.install.state().then(show).catch(() => {});
  }
  paintSet();
}
