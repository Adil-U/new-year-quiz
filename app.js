{
const $ = (s) => document.querySelector(s);
const main = $('#main'), dlg = $('#dlg'), showEl = $('#show'), toastEl = $('#toast'), statusEl = $('#status'), notice = $('#notice');

// ---------- разметка без innerHTML: весь текст из базы идёт текстом ----------
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'muted') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter((x) => x != null && x !== false));
  return e;
}
const ICONS = {
  up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', left: 'M15 6l-6 6 6 6', right: 'M9 6l6 6-6 6', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', x: 'M6 6l12 12M18 6L6 18',
  arrow: 'M5 12h14M13 6l6 6-6 6', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  text: 'M5 6h14M12 6v13M9 19h6', choice: 'M4 6h2M4 12h2M4 18h2M10 6h10M10 12h10M10 18h10', truth: 'M3 12l4 4 6-7M14 9l6 6M20 9l-6 6', photo: 'M3 5h18v14H3zM3 16l5-5 5 5M13 14l3-3 5 5M15.5 8.5h.01',
  four: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', mute: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM3 3l18 18', audio: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z', video: 'M3 6h12v12H3zM15 10l6-3v10l-6-3', slide: 'M3 4h18v12H3zM12 16v4M8 20h8',
  play: 'M7 4l13 8-13 8z', pause: 'M6 4h4v16H6zM14 4h4v16h-4z', time: 'M12 8v5l3 2M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM9 2h6', blitz: 'M13 2L5 14h6l-1 8 8-12h-6z',
};
function ic(name) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('class', 'i'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', ICONS[name]); s.append(p);
  return s;
}
const ib = (name, label, fn, cls = '', dis = false) => h('button', { type: 'button', class: 'ib ' + cls, 'aria-label': label, title: label, onclick: fn, disabled: dis }, ic(name));
const btn = (cls, fn, ...kids) => h('button', { type: 'button', class: 'btn ' + cls, onclick: fn }, ...kids);
const plural = (n, a, b, c) => { const d = Math.abs(n) % 100, e = d % 10; return n + ' ' + (d > 10 && d < 20 ? c : e === 1 ? a : e > 1 && e < 5 ? b : c); };
const mmss = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const newId = () => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ---------- шаблоны ----------
const TYPES = {
  text: { name: 'Вопрос и ответ', hint: 'Текст, картинка по желанию', slot: 'any', q: '' },
  choice: { name: 'Варианты ответа', hint: 'До 4 вариантов, один верный', slot: 'any', q: '' },
  truth: { name: 'Правда или миф', hint: 'Утверждение и две кнопки', slot: 'any', q: '' },
  photo: { name: 'Угадай по фото', hint: 'Одно фото на весь экран', slot: 'image', need: 1, q: 'Что на фото?' },
  four: { name: 'Что общего?', hint: 'Четыре фото, одна связь', slot: 'image', need: 4, q: 'Что объединяет эти фото?' },
  audio: { name: 'Угадай мелодию', hint: 'Отрывок песни и плеер', slot: 'audio', need: 1, q: 'Что это за песня?' },
  video: { name: 'Вопрос по видео', hint: 'Ролик и вопрос к нему', slot: 'video', need: 1, q: 'Что будет дальше?' },
  slide: { name: 'Заставка', hint: 'Правила, пауза или шутка', slot: 'any', q: '', noAnswer: true },
};
const SUBS = [
  { icon: 'audio', name: 'Угадай мелодию', hint: '5 мест под музыку', type: 'audio', n: 5 },
  { icon: 'photo', name: 'Угадай по фото', hint: '5 мест под фото', type: 'photo', n: 5 },
  { icon: 'video', name: 'Вопросы по видео', hint: '3 места под ролики', type: 'video', n: 3 },
  { icon: 'four', name: 'Что общего?', hint: '3 вопроса по 4 фото', type: 'four', n: 3 },
  { icon: 'text', name: 'Вопрос и ответ', hint: '5 обычных вопросов', type: 'text', n: 5 },
  { icon: 'choice', name: 'Варианты ответа', hint: '5 вопросов с вариантами', type: 'choice', n: 5 },
  { icon: 'truth', name: 'Правда или миф', hint: '5 утверждений', type: 'truth', n: 5 },
  { icon: 'blitz', name: 'Блиц', hint: '10 вопросов по 15 секунд', type: 'text', n: 10, time: 15 },
  { icon: 'plus', name: 'Пустой подраунд', hint: 'Соберёшь сам', type: '', n: 0 },
];
const PICS = ['hero', 'kino', 'music', 'table', 'world', 'cartoon', 'clock', 'gift', 'blitz', 'toast'];
const COLORS = ['#FF8A3D', '#7FA0B5', '#C9472F', '#F0DDB4', '#6F9A6B', '#B58BC4', '#E0C04A', '#5FB3A8'];
const BREAK = { kind: 'break', title: 'Перерыв', text: 'Можно перевести дух и налить чаю', img: 'toast', time: 600 };
const KINDS = { image: 'фото', audio: 'музыка', video: 'видео', youtube: 'видео с YouTube' };
// надписи, которые можно поменять в редакторе; пустое поле возвращает обычный текст
const TEXTS = {
  title: ['Название квиза', 'Новогодний квиз'], teams: ['Заголовок над командами', 'Команды'],
  start: ['Кнопка: начать раунд', 'Начать раунд'], finish: ['Кнопка: завершить раунд', 'Завершить раунд'], next: ['Кнопка: дальше', 'Дальше'], reveal: ['Кнопка: показать ответ', 'Показать ответ'], answers: ['Слайд перед ответами', 'ОТВЕТЫ'],
  timer: ['Кнопка таймера', 'Таймер'], timeup: ['Когда таймер закончился', 'Время вышло'], yes: ['Правда или миф: первый ответ', 'Правда'], no: ['Правда или миф: второй ответ', 'Миф'],
  bstart: ['Кнопка: начать перерыв', 'Начать перерыв'], bfinish: ['Кнопка: завершить перерыв', 'Завершить перерыв'], bpause: ['Перерыв: пауза', 'Пауза'], bgo: ['Перерыв: продолжить', 'Продолжить'], bmore: ['Перерыв: добавить время', 'Ещё минута'], bover: ['Когда перерыв закончился', 'Пора начинать'],
  fstart: ['Кнопка: начать финал', 'Начать финал'], fcount: ['Финал: пока считаются очки', 'Подсчёт очков'], ffinish: ['Кнопка: закончить квиз', 'Конец'],
};
const tx = (k) => String((get('state', 'texts') || pend.get('state/texts') || {})[k] || '').trim() || TEXTS[k][1];
const LETTERS = 'АБВГДЕ';
const blankQ = (type, round, sub, n, extra) => ({ round, sub, n, type, q: TYPES[type].q, a: '', opts: type === 'choice' ? ['', '', '', ''] : [], right: 0, media: [], amedia: [], pts: 1, time: 0, ...extra });

const mediaOf = (q) => (q.plain ? [] : q.media || []); // «Только текст»: файл остаётся в вопросе, но на экран не выводится

// ---------- данные ----------
const COLS = ['rounds', 'subs', 'questions', 'teams', 'state', 'clips'];
const data = Object.fromEntries(COLS.map((c) => [c, new Map()]));
const pend = new Map();      // правки, которые ещё не записаны: path -> поля
const busy = new Set(), timers = new Map();
let db = null, assets = null, loaded = new Set(), saveErr = false;
const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);
const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = isObj(b[k]) && isObj(o[k]) ? merge(o[k], b[k]) : b[k]; return o; };
const get = (col, id) => { const d = data[col].get(id), p = pend.get(col + '/' + id); return d && { id, ...(p ? merge(d, p) : d) }; };
const all = (col) => [...data[col].keys()].map((id) => get(col, id)).sort((a, b) => (a.n || 0) - (b.n || 0));
const rounds = () => all('rounds');
const subsOf = (rid) => all('subs').filter((s) => s.round === rid);
const qsOf = (sid) => all('questions').filter((q) => q.sub === sid);
const isBreak = (r) => !!r && r.kind === 'break';
const numOf = (r) => rounds().filter((x) => !isBreak(x)).findIndex((x) => x.id === r.id) + 1; // перерывы в нумерацию не входят
const pagesOf = (r) => qsOf(r.id); // страницы перерыва лежат в questions с типом slide, вместо подраунда у них сам перерыв
const breakText = (r) => (r.time ? plural(Math.round(r.time / 60), 'минута', 'минуты', 'минут') : 'без таймера');
const teams = () => all('teams');
const game = () => get('state', 'game') || { round: '', done: {}, ...pend.get('state/game') };
const total = (t) => Object.values(t.pts || {}).reduce((a, b) => a + (Number(b) || 0), 0);

function setStatus() {
  statusEl.textContent = saveErr ? 'Не сохранено, пробую ещё раз' : pend.size || busy.size ? 'Сохраняю…' : loaded.size === COLS.length && db ? 'Всё сохранено' : '';
}
function patch(col, id, fields, wait = 0) {
  const p = col + '/' + id;
  pend.set(p, merge(pend.get(p) || {}, fields));
  clearTimeout(timers.get(p)); timers.set(p, setTimeout(() => flush(p), wait));
  setStatus();
}
async function flush(p) {
  if (busy.has(p) || !pend.has(p)) return;
  const [col, id] = p.split('/'), sent = pend.get(p);
  if (!data[col].has(id) && col === 'state') { pend.delete(p); return put(col, id, { ...(id === 'game' ? { round: '', done: {} } : {}), ...sent }).catch(() => {}); }
  if (!data[col].has(id)) { pend.delete(p); return setStatus(); }
  busy.add(p); setStatus();
  try {
    await db.doc(p).update(sent);
    data[col].set(id, merge(data[col].get(id) || {}, sent));
    const now = pend.get(p);
    if (now === sent) pend.delete(p);
    saveErr = false; busy.delete(p);
    if (pend.has(p)) flush(p);
  } catch (e) { busy.delete(p); saveErr = true; if (e && e.code === 'quota_exceeded') say('Место для данных закончилось. Удали лишние песни или вопросы.'); timers.set(p, setTimeout(() => flush(p), 4000)); }
  setStatus();
}
async function put(col, id, body) {
  data[col].set(id, body); busy.add('+' + id); setStatus();
  try { await db.doc(col + '/' + id).set(body); saveErr = false; } catch (e) {
    data[col].delete(id); say('Не получилось сохранить. Проверь интернет и попробуй ещё раз.'); throw e;
  } finally { busy.delete('+' + id); setStatus(); }
}
async function drop(col, id) {
  const p = col + '/' + id; clearTimeout(timers.get(p)); pend.delete(p); data[col].delete(id);
  busy.add('-' + id); setStatus();
  try { await db.doc(p).delete(); } catch (e) { say('Не получилось удалить. Попробуй ещё раз.'); } finally { busy.delete('-' + id); setStatus(); }
}
async function dropWithUndo(text, items) {
  const keep = items.map(([c, id]) => { const { id: _, ...b } = get(c, id); return [c, id, b]; });
  const work = (async () => { for (const [c, id] of items) await drop(c, id); })();
  items.forEach(([c, id]) => data[c].delete(id));
  draw(true);
  say(text, 'Вернуть', async () => { await work; for (const [c, id, b] of keep) await put(c, id, b).catch(() => {}); draw(true); });
}
let toastT;
function say(text, action, fn) {
  toastEl.replaceChildren(h('span', { class: 'grow' }, text), action ? btn('text sm', () => { toastEl.hidden = true; fn(); }, action) : ib('x', 'Закрыть', () => { toastEl.hidden = true; }, 'bare'));
  (dlg.open ? dlg : document.body).append(toastEl);
  toastEl.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { toastEl.hidden = true; }, action ? 9000 : 6000);
}

// ---------- музыка хранится кусочками в базе, а с пометкой file — обычным файлом, как видео ----------
const songUrl = (m) => m.file ? Promise.resolve(blobUrl(m.id)) : clipUrl(m.id);
const clipUrls = new Map(), BG_STD = { std: 'snd/hard.mp3', std2: 'snd/dnb.mp3', std3: 'snd/phonk.mp3', std4: 'snd/psy.mp3' };
async function saveClip(blob, name, dur) {
  const id = newId(), bytes = new Uint8Array(await blob.arrayBuffer()), size = 170000, n = Math.ceil(bytes.length / size);
  for (let i = 0; i < n; i++) {
    const part = bytes.subarray(i * size, (i + 1) * size); let s = '';
    for (let j = 0; j < part.length; j += 8192) s += String.fromCharCode(...part.subarray(j, j + 8192));
    const body = { i, b: btoa(s) }, ref = db.doc('clips/' + id + '/parts/p' + i);
    try { await ref.set(body); } catch (e) { if (e && e.code === 'quota_exceeded') throw e; await new Promise((r) => setTimeout(r, 1500)); await ref.set(body); }
  }
  await put('clips', id, { name, dur, parts: n });
  clipUrls.set(id, URL.createObjectURL(blob));
  return id;
}
async function clipUrl(id) {
  if (BG_STD[id]) return BG_STD[id];
  if (clipUrls.has(id)) return clipUrls.get(id);
  if (self.quizSite) { const u = self.quizSite.url(id); if (u) return u; throw new Error('no clip'); }
  const c = get('clips', id); if (!c) throw new Error('no clip');
  const bufs = [];
  for (let i = 0; i < c.parts; i++) {
    const s = await db.doc('clips/' + id + '/parts/p' + i).get();
    if (!s.exists) throw new Error('part');
    bufs.push(Uint8Array.from(atob(s.data().b), (ch) => ch.charCodeAt(0)));
  }
  const u = URL.createObjectURL(new Blob(bufs, { type: 'audio/mpeg' })); clipUrls.set(id, u); return u;
}
const blobUrl = (id) => self.quizSite ? self.quizSite.url(id) : /^[\w-]+$/.test(String(id)) ? '/_blob/' + id : '';
const ytId = (t) => (/(?:youtube(?:-nocookie)?\.com\/(?:embed\/|shorts\/|live\/|watch\?(?:[^"'\s]*&)?v=)|youtu\.be\/)([\w-]{11})/.exec(t) || [])[1] || '';
async function store(file, kind, range, onProgress) {
  if (kind === 'audio') {
    const { blob, dur } = await Media.audio(file, range[0], range[1], (p) => onProgress(p * 0.7));
    onProgress(0.75);
    return { kind, id: await saveClip(blob, file.name || 'Песня', dur), name: (file.name || 'Песня').replace(/\.\w+$/, ''), dur };
  }
  if (!assets) throw Media.fail('В этом окне нельзя загружать файлы. Открой страницу на claude.ai под своим аккаунтом.');
  const blob = kind === 'image' ? await Media.image(file) : await Media.video(file, range && range[0], range && range[1], (p) => onProgress(p * 0.8));
  onProgress(0.85);
  const up = () => assets.upload(blob, { type: blob.type });
  let r; try { r = await up(); } catch (e) { if (e && e.code === 'store_unavailable') r = await up(); else throw e; }
  return { kind, id: r.id, name: file.name || KINDS[kind] };
}
const errText = (e) => e && e.human ? e.message : e && e.code === 'too_large' ? 'Файл больше 32 МБ. Возьми отрывок короче.' : e && (e.code === 'quota_or_state' || e.code === 'quota_exceeded') ? 'Место для файлов закончилось. Удали лишнее внизу редактора.'
  : e && e.code === 'unsupported_type' ? 'Такой формат не подходит: ' + e.message : 'Файл не загрузился. Проверь интернет и попробуй ещё раз.';

// ---------- вид ----------
const view = { tab: 'game', rid: '', teamsEdit: false, sure: false, gap: -1, picker: '', pics: false };
const pic = (r, cls = '') => r && r.photo ? h('img', { src: blobUrl(r.photo), alt: '', class: cls + ' photo' }) : h('img', { src: 'img/' + (PICS.includes(r && r.img) ? r.img : 'hero') + '.webp', alt: '', class: cls });
let lastSig = '', dirty = false;
const sig = () => JSON.stringify([view, get('state', 'texts'), view.tab === 'admin' ? [rounds(), all('subs'), all('questions')] : [rounds(), all('questions').map((q) => q.round), teams(), game()]]);
const typing = (root) => { const a = document.activeElement; return a && root.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'file'; };
function draw(force) {
  if (loaded.size < COLS.length) return;
  $('.top h1').textContent = tx('title');
  if (!showEl.hidden) { drawAwards(); }
  const s = sig();
  if (!force && s === lastSig) return;
  if (!force && typing(main)) { dirty = true; return; }
  lastSig = s; dirty = false;
  const y = scrollY, sx = main.querySelector('.strip')?.scrollLeft || 0;
  main.replaceChildren(view.tab === 'admin' ? drawAdmin() : drawGame());
  scrollTo(0, y);
  const st = main.querySelector('.strip');
  if (st) { st.scrollLeft = sx; const c = st.querySelector('[aria-current=step]'); if (c && (c.offsetLeft < st.scrollLeft || c.offsetLeft + c.offsetWidth > st.scrollLeft + st.clientWidth)) st.scrollLeft = c.offsetLeft - (st.clientWidth - c.offsetWidth) / 2; }
}
const typed = () => { lastSig = sig(); };
main.addEventListener('focusout', () => setTimeout(() => { if (dirty && !typing(main)) draw(true); }, 350));
function route() {
  const m = location.hash.slice(1);
  view.tab = m.startsWith('admin') && !self.quizSite ? 'admin' : 'game'; // на сайте только игра
  view.rid = m.startsWith('admin-') ? m.slice(6) : '';
  view.picker = ''; view.pics = false; view.gap = -1;
  for (const t of ['game', 'admin']) view.tab === t ? $('#tab-' + t).setAttribute('aria-current', 'page') : $('#tab-' + t).removeAttribute('aria-current');
  draw(true); scrollTo(0, 0);
}
addEventListener('hashchange', route);
const go = (hash) => { if (location.hash === '#' + hash) route(); else location.hash = hash; };

// ---------- игра ----------
function drawGame() {
  const rs = rounds(), g = game(), done = g.done || {}, cur = rs.find((x) => x.id === g.round) || rs[0];
  if (!cur) return h('div', { class: 'empty' }, h('p', {}, 'Раундов пока нет.'), h('p', {}, btn('main', () => go('admin'), 'Собрать первый раунд')));
  const i = rs.indexOf(cur), rest = isBreak(cur), real = rs.filter((r) => !isBreak(r)), count = all('questions').filter((q) => q.round === cur.id).length, n = real.filter((r) => done[r.id]).length;
  const pick = (r) => { patch('state', 'game', { round: r.id }); draw(); };
  const isDone = !!done[cur.id];
  return h('div', {},
    h('div', { class: 'strip', role: 'group', 'aria-label': 'Раунды' }, rs.map((r) => h('button', { type: 'button', class: 'rc' + (isBreak(r) ? ' rest' : '') + (done[r.id] ? ' done' : ''), 'aria-current': r === cur ? 'step' : null, onclick: () => pick(r) },
      pic(r), h('span', { class: 'n' }, isBreak(r) ? (r.final ? 'финал' : done[r.id] ? 'прошёл' : 'перерыв') : [numOf(r), h('i', {}, done[r.id] ? 'сыгран' : '')]), h('b', {}, r.title || 'Без названия')))),
    h('div', { class: 'stagerow' },
      h('section', { class: 'panel stage', 'aria-label': 'Текущий раунд' }, pic(cur),
        h('div', { class: 'in' },
          h('p', { class: 'mono' }, (rest ? (cur.final ? 'Финал' : 'Перерыв · ' + breakText(cur)) + (count ? ' · ' + plural(count, 'страница', 'страницы', 'страниц') : '') : 'Раунд ' + numOf(cur) + ' из ' + real.length + ' · ' + (count ? plural(count, 'вопрос', 'вопроса', 'вопросов') : 'пока пустой')) + (n ? ' · сыграно ' + n : '')),
          h('h2', {}, cur.title || 'Без названия'), cur.text && h('p', { class: 'lead' }, cur.text),
          h('div', { class: 'row wr' },
            rest ? btn('main', () => openShow(cur.id), tx(cur.final ? 'fstart' : 'bstart'), ic('arrow')) : count ? btn('main', () => openShow(cur.id), tx('start'), ic('arrow')) : !self.quizSite && btn('main', () => go('admin-' + cur.id), 'Добавить вопросы', ic('plus')),
            btn('', () => { const nx = rs[i + 1]; patch('state', 'game', { done: { [cur.id]: !isDone }, ...(!isDone && nx ? { round: nx.id } : {}) }); draw(); }, isDone ? 'Вернуть в игру' : tx(cur.final ? 'ffinish' : rest ? 'bfinish' : 'finish')),
            h('div', { class: 'row end' }, ib('left', 'Предыдущий раунд', () => pick(rs[(i - 1 + rs.length) % rs.length]), 'round'), ib('right', 'Следующий раунд', () => pick(rs[(i + 1) % rs.length]), 'round'))))),
      drawTeams(cur, n === real.length)));
}
function drawTeams(cur, over) {
  const ts = teams(), top = Math.max(0, ...ts.map(total)), best = ts.filter((t) => total(t) === top), ed = view.teamsEdit;
  const word = plural(top, 'очко', 'очка', 'очков');
  return h('section', { class: 'panel teams', 'aria-label': 'Команды и очки' },
    h('div', { class: 'row' }, h('h2', { class: 'grow' }, tx('teams')), btn('text sm', () => { view.teamsEdit = !ed; view.sure = false; draw(true); }, ed ? 'Готово' : 'Изменить')),
    h('ul', { class: 'ql' }, ts.map((t, k) => {
      const lead = top > 0 && total(t) === top, here = (t.pts || {})[cur.id] || 0;
      const add = (d) => { if (here + d < 0) return; patch('teams', t.id, { pts: { [cur.id]: here + d } }, 250); draw(); };
      return h('li', { class: 'team' + (lead ? ' lead' : '') }, ed ? h('button', { type: 'button', class: 'ib', title: 'Сменить цвет', 'aria-label': 'Сменить цвет: ' + t.name, onclick: () => { patch('teams', t.id, { c: ((t.c || 0) + 1) % COLORS.length }); draw(true); } }, h('span', { class: 'bulb', style: 'background:' + COLORS[(t.c || 0) % COLORS.length] }))
        : h('span', { class: 'bulb', style: 'background:' + COLORS[(t.c || 0) % COLORS.length] }),
        ed ? [h('input', { type: 'text', value: t.name || '', maxlength: 24, 'aria-label': 'Название команды ' + (k + 1), oninput: (e) => { patch('teams', t.id, { name: e.target.value }, 600); typed(); } }),
          ib('trash', 'Удалить команду ' + t.name, () => dropWithUndo('Команда удалена', [['teams', t.id]]))]
          : [h('div', { class: 'grow' }, h('b', {}, t.name || 'Без названия'), h('small', {}, (here ? '+' + here : '0') + (cur.final ? ' в финале' : isBreak(cur) ? ' в перерыве' : ' в раунде ' + numOf(cur)))),
            ib('minus', 'Снять очко: ' + t.name, () => add(-1), '', !here), h('span', { class: 'sc' }, total(t)), ib('plus', 'Добавить очко: ' + t.name, () => add(1))]);
    })),
    ed && h('div', { class: 'row wr' },
      ts.length < 8 && btn('sm grow', async () => { const n = Math.max(0, ...ts.map((t) => t.n || 0)) + 1; const used = ts.map((t) => t.c); const c = COLORS.findIndex((_, k) => !used.includes(k)); await put('teams', newId(), { n, name: 'Команда ' + (ts.length + 1), c: Math.max(0, c), pts: {} }).catch(() => {}); draw(true); }, 'Добавить команду'),
      btn('sm grow', async () => {
        if (!view.sure) { view.sure = true; return draw(true); }
        view.sure = false;
        for (const t of ts) { const { id, ...b } = get('teams', t.id); clearTimeout(timers.get('teams/' + id)); pend.delete('teams/' + id); await put('teams', id, { ...b, pts: {}, aw: {} }).catch(() => {}); }
        pend.delete('state/game'); await put('state', 'game', { round: rounds()[0]?.id || '', done: {} }).catch(() => {});
        draw(true);
      }, view.sure ? 'Точно начать с нуля?' : 'Начать игру с нуля')),
    h('p', { class: 'mute', style: 'margin-top:auto;padding:8px 8px 0', 'aria-live': 'polite' }, !ts.length ? 'Нажми «Изменить» и добавь команды.' : !top ? 'Счёт пока не открыт' : (over ? (best.length > 1 ? 'Ничья: ' : 'Победа: ') : best.length > 1 ? 'Впереди вместе: ' : 'Впереди: ') + best.map((t) => t.name).join(', ') + ', ' + word));
}

// ---------- редактор ----------
const problems = (q) => {
  const T = TYPES[q.type] || TYPES.text, m = q.media || [], out = [];
  if (T.need && !q.plain && m.length < T.need) out.push(T.need > 1 ? 'фото ' + m.length + ' из ' + T.need : 'нужно ' + (T.slot === 'audio' ? 'музыку' : T.slot === 'video' ? 'видео' : 'фото'));
  if (!q.q && !(T.noAnswer && mediaOf(q).length)) out.push(T.noAnswer ? 'пустая' : 'нет вопроса');
  if (q.type === 'choice' ? (q.opts || []).filter((x) => x.trim()).length < 2 : !T.noAnswer && q.type !== 'truth' && !q.a) out.push(q.type === 'choice' ? 'нет вариантов' : 'нет ответа');
  return out;
};
function move(col, list, i, d) { const a = list[i], b = list[i + d]; if (!a || !b) return; list.splice(i, 1); list.splice(i + d, 0, a); list.forEach((x, k) => { if (x.n !== k + 1) patch(col, x.id, { n: k + 1 }); }); draw(true); }
const listName = (x, title = x.title) => (isBreak(x) ? '' : numOf(x) + '. ') + (title || 'Без названия');
function drawAdmin() {
  const rs = rounds(), r = rs.find((x) => x.id === view.rid) || (innerWidth > 820 ? rs[0] : null);
  const add = async (at, kind) => {
    const a = rs[at - 1], b = rs[at], id = newId();
    let n = a && b ? (a.n + b.n) / 2 : a ? (a.n || 0) + 1 : b ? (b.n || 0) - 1 : 1;
    if (a && b && !(n > a.n && n < b.n)) { rs.forEach((x, k) => patch('rounds', x.id, { n: k < at ? k + 1 : k + 2 })); n = at + 1; } // между соседями нет места
    try { await put('rounds', id, { n, text: '', photo: '', ...(kind === 'break' ? BREAK : { title: 'Новый раунд', img: PICS[(rs.length + 1) % PICS.length] }) }); go('admin-' + id); } catch (e) {}
  };
  const choose = (at) => h('div', { class: 'row addto' }, btn('sm grow', () => add(at, 'round'), ic('plus'), 'Раунд'), btn('sm grow', () => add(at, 'break'), ic('time'), 'Перерыв'));
  const gap = (at) => h('li', { class: 'gap' }, h('button', { type: 'button', 'data-gap': at, 'aria-expanded': view.gap === at ? 'true' : 'false', 'aria-label': !at ? 'Вставить в начало' : 'Вставить после «' + (rs[at - 1].title || 'Без названия') + '»', title: 'Вставить сюда', onclick: () => { view.gap = view.gap === at ? -1 : at; draw(true); main.querySelector('[data-gap="' + at + '"]')?.focus({ preventScroll: true }); } }, ic(view.gap === at ? 'x' : 'plus')), view.gap === at && choose(at));
  return h('div', { class: 'adm' + (r && view.rid ? ' open' : '') },
    h('aside', {}, h('h2', {}, 'Раунды'),
      h('ul', { class: 'rl' }, rs.map((x, i) => { const ss = subsOf(x.id), n = all('questions').filter((q) => q.round === x.id).length;
        return [gap(i), h('li', {}, h('button', { type: 'button', class: 'ri' + (isBreak(x) ? ' rest' : ''), 'aria-current': r && x.id === r.id ? 'true' : null, onclick: () => go('admin-' + x.id) }, pic(x),
          h('span', {}, h('b', { 'data-t': x.id }, listName(x)), h('small', {}, isBreak(x) ? (x.final ? 'финал с подсчётом очков' : 'перерыв, ' + breakText(x)) + (n ? ', ' + plural(n, 'страница', 'страницы', 'страниц') : '') : ss.length ? plural(ss.length, 'подраунд', 'подраунда', 'подраундов') + ', ' + plural(n, 'вопрос', 'вопроса', 'вопросов') : 'пока пустой'))))]; })),
      h('p', { class: 'lab', style: 'margin-bottom:6px' }, 'Добавить в конец'), choose(rs.length), btn('sm', editTexts, ic('text'), 'Название и надписи'), h('div', { id: 'storage', style: 'margin-top:20px' })),
    r ? drawRound(r, rs) : h('div', { class: 'empty back', style: 'justify-self:stretch' }, 'Выбери раунд, чтобы открыть его вопросы.'));
}
function drawRound(r, rs) {
  const i = rs.findIndex((x) => x.id === r.id), ss = subsOf(r.id), rest = isBreak(r), word = rest ? 'Перерыв' : 'Раунд';
  const setKind = (kind) => { patch('rounds', r.id, kind === 'break' ? { kind, time: r.time || BREAK.time, ...(r.title === 'Новый раунд' ? { title: BREAK.title, img: BREAK.img, text: r.text || BREAK.text } : {}) } : { kind, ...(r.title === BREAK.title ? { title: 'Новый раунд' } : {}), ...(r.text === BREAK.text ? { text: '' } : {}) }); draw(true); };
  const press = (on, fn, text, dis) => h('button', { type: 'button', 'aria-pressed': on ? 'true' : 'false', disabled: dis, onclick: fn }, text);
  const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async (e) => { const f = e.target.files[0]; if (!f) return; say('Загружаю фото…'); try { const m = await store(f, 'image', null, () => {}); patch('rounds', r.id, { photo: m.id }); view.pics = false; toastEl.hidden = true; draw(true); } catch (er) { say(errText(er)); } } });
  const song = h('input', { type: 'file', accept: 'audio/*,.mp3,.m4a,.wav,.ogg,.aac', hidden: true, onchange: async (e) => { const f = e.target.files[0]; if (!f) return; say('Загружаю музыку…'); try { const m = await store(f, 'audio', [0, 120], () => {}); patch('rounds', r.id, { bg: m }); toastEl.hidden = true; draw(true); } catch (er) { say(errText(er)); } } });
  return h('div', { class: 'edit' },
    btn('text back', () => go('admin'), ic('left'), 'Все раунды'),
    h('section', { class: 'panel rhead' },
      h('div', { class: 'two' },
        h('button', { type: 'button', class: 'rpic', onclick: () => { view.pics = !view.pics; draw(true); } }, pic(r), h('span', {}, view.pics ? 'Скрыть картинки' : 'Сменить картинку')),
        h('div', { style: 'display:grid;gap:12px' },
          h('label', { class: 'field' }, h('span', {}, rest ? 'Название перерыва' : 'Название раунда'), h('input', { type: 'text', value: r.title || '', maxlength: 60, oninput: (e) => { patch('rounds', r.id, { title: e.target.value }, 600); const b = main.querySelector('[data-t="' + r.id + '"]'); if (b) b.textContent = listName(r, e.target.value); typed(); } })),
          h('label', { class: 'field' }, h('span', {}, 'Описание'), h('input', { type: 'text', value: r.text || '', maxlength: 140, placeholder: 'Одна строка под названием', oninput: (e) => { patch('rounds', r.id, { text: e.target.value }, 600); typed(); } })))),
      view.pics && h('div', { class: 'pics' }, PICS.map((p) => h('button', { type: 'button', 'aria-label': 'Картинка ' + p, 'aria-pressed': !r.photo && r.img === p ? 'true' : 'false', onclick: () => { patch('rounds', r.id, { img: p, photo: '' }); draw(true); } }, h('img', { src: 'img/' + p + '.webp', alt: '' })))),
      view.pics && h('div', { class: 'row' }, file, btn('sm', () => file.click(), ic('photo'), 'Своё фото')),
      h('div', { class: 'cols' },
        h('div', { class: 'field', role: 'group', 'aria-label': 'Тип' }, h('span', {}, 'Тип'), h('div', { class: 'seg' }, press(!rest, () => rest && setKind('round'), 'Раунд', rest && pagesOf(r).length > 0), press(rest, () => !rest && setKind('break'), 'Перерыв', !rest && ss.length > 0)),
          !rest && ss.length > 0 && h('small', { class: 'mute' }, 'Чтобы сделать перерывом, сначала удали подраунды.'),
          rest && pagesOf(r).length > 0 && h('small', { class: 'mute' }, 'Чтобы сделать раундом, сначала удали страницы.')),
        !rest && h('div', { class: 'field', role: 'group', 'aria-label': 'Когда показывать ответы' }, h('span', {}, 'Когда показывать ответы'), h('div', { class: 'seg' },
          [['end', 'После всех вопросов'], ['sub', 'После подраунда'], ['now', 'Сразу']].map(([k, t]) => press((r.answers || 'end') === k, () => { patch('rounds', r.id, { answers: k }); draw(true); }, t)))),
        !rest && h('div', { class: 'field', role: 'group', 'aria-label': 'Музыка, пока идёт вопрос' }, h('span', {}, 'Музыка, пока идёт вопрос'), h('div', { class: 'seg' },
          press(!r.bg, () => { patch('rounds', r.id, { bg: null }); draw(true); }, 'Без музыки'), Object.keys(BG_STD).map((id, k) => press(r.bg && r.bg.id === id, () => { patch('rounds', r.id, { bg: { kind: 'audio', id, name: '' } }); draw(true); }, 'Трек ' + (k + 1))), press(r.bg && !BG_STD[r.bg.id], () => song.click(), r.bg && !BG_STD[r.bg.id] ? 'Своя: ' + r.bg.name : 'Своя'), song),
          h('small', { class: 'mute' }, 'Играет по кругу на вопросах и ответах. Из своего файла возьму первые 2 минуты.')),
        rest && h('div', { class: 'field', role: 'group', 'aria-label': 'Чем закончить' }, h('span', {}, 'После страниц'), h('div', { class: 'seg' }, press(!r.final, () => { patch('rounds', r.id, { final: false }); draw(true); }, 'Продолжить игру'), press(r.final, () => { patch('rounds', r.id, { final: true, time: 0 }); draw(true); }, 'Подсчёт очков и конец'))),
        rest && !r.final && h('div', { class: 'field', role: 'group', 'aria-label': 'Сколько минут' }, h('span', {}, 'Сколько минут'), h('div', { class: 'seg' },
          [0, 5, 10, 15, 20].map((m) => press((r.time || 0) === m * 60, () => { patch('rounds', r.id, { time: m * 60 }); draw(true); }, m || 'Без таймера')),
          h('input', { type: 'number', min: 1, max: 180, inputmode: 'numeric', 'aria-label': 'Своё число минут', placeholder: 'Своё', value: r.time && ![5, 10, 15, 20].includes(r.time / 60) ? r.time / 60 : '', onchange: (e) => { const m = Math.min(180, Math.round(+e.target.value)); if (m >= 1) patch('rounds', r.id, { time: m * 60 }); draw(true); } })))),
      h('div', { class: 'row wr' }, ib('up', word + ' выше', () => move('rounds', rs, i, -1), '', i === 0), ib('down', word + ' ниже', () => move('rounds', rs, i, 1), '', i === rs.length - 1),
        btn('sm', () => openShow(r.id, '', true), ic('play'), 'Предпросмотр'), !rest && ss.length > 0 && btn('sm', () => editScreen('rounds', r.id), ic('slide'), 'Экран итогов'),
        btn('text sm end', () => { const items = [...(rest ? pagesOf(r).map((q) => ['questions', q.id]) : []), ...ss.flatMap((s) => [...qsOf(s.id).map((q) => ['questions', q.id]), ['subs', s.id]]), ['rounds', r.id]]; dropWithUndo(word + ' «' + r.title + '» удалён', items); if (view.rid) go('admin'); }, rest ? 'Удалить перерыв' : 'Удалить раунд'))),
    ss.map((s, k) => drawSub(r, s, ss, k)),
    rest && drawPages(r),
    !rest && h('section', { class: 'panel sub' }, h('h3', {}, ss.length ? 'Добавить подраунд' : 'С чего начнём? Выбери шаблон подраунда'),
      h('div', { class: 'tpl' }, SUBS.map((t) => h('button', { type: 'button', onclick: (e) => addSub(r, t, e.currentTarget) }, ic(t.icon), h('span', {}, h('b', {}, t.name), h('small', {}, t.hint)))))));
}
async function addSub(r, t, b) {
  b.disabled = true;
  const sid = newId();
  try {
    await put('subs', sid, { round: r.id, n: Math.max(0, ...subsOf(r.id).map((s) => s.n || 0)) + 1, title: t.n ? t.name : 'Новый подраунд' });
    for (let i = 0; i < t.n; i++) await put('questions', newId(), blankQ(t.type, r.id, sid, i + 1, t.time ? { time: t.time } : {}));
  } catch (e) {}
  draw(true); main.querySelector('[data-sub="' + sid + '"]')?.scrollIntoView({ block: 'start' });
}
function drawPages(r) {
  const ps = pagesOf(r), many = h('input', { type: 'file', multiple: true, accept: 'image/*,audio/*,video/*,.mp3,.m4a,.wav', hidden: true, onchange: (e) => bulk(r, r, [...e.target.files]) });
  const add = async () => { const id = newId(); try { await put('questions', id, blankQ('slide', r.id, r.id, Math.max(0, ...ps.map((q) => q.n || 0)) + 1)); draw(true); editQ(id); } catch (e) { draw(true); } };
  return h('section', { class: 'panel sub' }, h('h3', {}, 'Страницы перерыва'),
    h('ul', { class: 'ql' },
      h('li', { class: 'qi fixed' }, h('span', { class: 'th' }, ic('time')), h('span', { class: 'grow' }, h('span', { class: 't' }, r.time ? '1. Отсчёт и счёт команд' : r.final ? '1. Заголовок' : '1. Счёт команд'), h('small', {}, 'Всегда первая'))),
      ps.map((q, i) => { const m = mediaOf(q)[0], bad = problems(q);
        return h('li', {}, h('button', { type: 'button', class: 'qi', onclick: () => editQ(q.id) }, h('span', { class: 'th' }, m && m.kind === 'image' ? h('img', { src: blobUrl(m.id), alt: '' }) : ic(m ? m.kind : 'slide')),
          h('span', { class: 'grow' }, h('span', { class: 't' }, (i + 2) + '. ' + (q.q || (m && m.name) || 'Новая страница')), h('small', {}, m ? { image: 'Фото', audio: 'Музыка', video: 'Видео' }[m.kind] : 'Текст')),
          bad.length ? h('span', { class: 'warn' }, bad.join(', ')) : null)); })),
    h('div', { class: 'row wr' }, many, btn('sm', add, ic('plus'), 'Страница'), btn('sm', () => many.click(), ic('photo'), 'Загрузить сразу несколько файлов')),
    h('p', { class: 'mute' }, 'На странице может быть видео, фото, музыка или текст.'));
}
function drawSub(r, s, ss, k) {
  const qs = qsOf(s.id);
  const many = h('input', { type: 'file', multiple: true, accept: 'image/*,audio/*,video/*,.mp3,.m4a,.wav', hidden: true, onchange: (e) => bulk(r, s, [...e.target.files]) });
  return h('section', { class: 'panel sub', 'data-sub': s.id },
    h('div', { class: 'shead' }, h('input', { type: 'text', value: s.title || '', maxlength: 60, 'aria-label': 'Название подраунда', oninput: (e) => { patch('subs', s.id, { title: e.target.value }, 600); typed(); } }),
      qs.length > 0 && ib('play', 'Предпросмотр подраунда', () => openShow(r.id, '', true, s.id), 'bare'),
      ib('up', 'Подраунд выше', () => move('subs', ss, k, -1), 'bare', k === 0), ib('down', 'Подраунд ниже', () => move('subs', ss, k, 1), 'bare', k === ss.length - 1),
      ib('copy', 'Дублировать подраунд', async () => { const sid = newId(); try { const { id, ...b } = s; await put('subs', sid, { ...b, title: (s.title || '') + ' (копия)', n: (s.n || 0) + 0.5 }); for (const q of qs) { const { id: _, ...c } = q; await put('questions', newId(), { ...c, sub: sid }); } } catch (e) {} draw(true); }, 'bare'),
      ib('trash', 'Удалить подраунд', () => dropWithUndo('Подраунд «' + s.title + '» удалён', [...qs.map((q) => ['questions', q.id]), ['subs', s.id]]), 'bare')),
    qs.length ? h('ul', { class: 'ql' }, h('li', {}, h('button', { type: 'button', class: 'qi fixed', onclick: () => editScreen('subs', s.id) }, h('span', { class: 'th' }, pic(s.photo || s.img ? s : r)),
      h('span', { class: 'grow' }, h('span', { class: 't' }, 'Заставка'), h('small', {}, s.hide ? 'Скрыта, сразу первый вопрос' : [s.title, s.note ?? countText(qs.length)].filter(Boolean).join(' · '))))), qs.map((q, i) => {
      const T = TYPES[q.type] || TYPES.text, im = mediaOf(q).find((m) => m.kind === 'image'), bad = problems(q), song = mediaOf(q).find((m) => m.kind !== 'image');
      return h('li', {}, h('button', { type: 'button', class: 'qi', onclick: () => editQ(q.id) }, h('span', { class: 'th' }, im ? h('img', { src: blobUrl(im.id), alt: '' }) : ic(TYPES[q.type] && !q.plain ? q.type : 'text')),
        h('span', { class: 'grow' }, h('span', { class: 't' }, (i + 1) + '. ' + (q.q || T.name)), h('small', {}, [q.type === 'truth' ? tx(q.right ? 'no' : 'yes') : q.type === 'choice' ? (q.opts || [])[q.right] : q.a, song && song.name].filter(Boolean).join(' · ') || T.name)),
        bad.length ? h('span', { class: 'warn' }, bad.join(', ')) : null));
    })) : h('p', { class: 'mute' }, 'Вопросов пока нет.'),
    h('div', { class: 'row wr' }, many, btn('sm', () => { view.picker = view.picker === s.id ? '' : s.id; draw(true); }, ic(view.picker === s.id ? 'x' : 'plus'), view.picker === s.id ? 'Закрыть' : 'Вопрос'),
      btn('sm', () => many.click(), ic('photo'), 'Загрузить сразу несколько файлов')),
    view.picker === s.id && h('div', { class: 'tpl' }, Object.entries(TYPES).map(([type, t]) => h('button', { type: 'button', onclick: async () => { const id = newId(); view.picker = ''; try { await put('questions', id, blankQ(type, r.id, s.id, Math.max(0, ...qs.map((q) => q.n || 0)) + 1)); draw(true); editQ(id); } catch (e) { draw(true); } } }, ic(type), h('span', {}, h('b', {}, t.name), h('small', {}, t.hint))))));
}
async function bulk(r, s, files) {
  let ok = 0; const bad = [];
  for (const [i, f] of files.entries()) {
    const kind = Media.kindOf(f); if (!kind) { bad.push(f.name); continue; }
    say('Загружаю ' + (i + 1) + ' из ' + files.length + '. Не закрывай страницу.');
    clearTimeout(toastT);
    try {
      const m = await store(f, kind, kind === 'audio' ? [0, 30] : null, () => {});
      const type = isBreak(r) ? 'slide' : kind === 'image' ? 'photo' : kind, qs = qsOf(s.id), free = qs.find((q) => q.type === type && !q.plain && !(q.media || []).length && !(isBreak(r) && q.q));
      if (free) { patch('questions', free.id, { media: [m] }); } else await put('questions', newId(), blankQ(type, r.id, s.id, Math.max(0, ...qs.map((q) => q.n || 0)) + 1, { media: [m] }));
      ok++; draw(true);
    } catch (e) { bad.push(f.name + ': ' + errText(e)); }
  }
  say((ok ? 'Готово: ' + plural(ok, 'файл', 'файла', 'файлов') + '. ' : '') + (bad.length ? 'Не загрузились: ' + bad.join('; ') : isBreak(r) ? '' : 'Осталось вписать ответы.'));
}
async function drawStorage() {
  const box = $('#storage'); if (!box || !assets) return;
  try {
    const { assets: list, usage } = await assets.list(), used = new Set(), clips = new Set();
    all('questions').forEach((q) => [...(q.media || []), ...(q.amedia || []), ...(q.sound || [])].forEach((m) => (m.kind === 'audio' && !m.file ? clips : used).add(m.id))); rounds().forEach((r) => { if (r.photo) used.add(r.photo); if (r.bg) clips.add(r.bg.id); });
    all('subs').forEach((x) => x.photo && used.add(x.photo));
    const old = list.filter((a) => !used.has(a.id)), oldClips = all('clips').filter((c) => !clips.has(c.id)), n = old.length + oldClips.length;
    box.replaceChildren(h('p', { class: 'mute' }, 'Фото и видео занимают ' + Math.round(usage.bytes / 1048576) + ' МБ из ' + Math.round(usage.maxBytes / 1048576) + ' МБ.'),
      n ? btn('text sm', async (e) => { e.currentTarget.disabled = true; toastEl.hidden = true;
        try { for (const a of old) await assets.delete(a.id); for (const c of oldClips) { for (let i = 0; i < c.parts; i++) await db.doc('clips/' + c.id + '/parts/p' + i).delete(); await drop('clips', c.id); } say('Лишние файлы удалены.'); } catch (er) { say('Удалились не все файлы. Попробуй ещё раз.'); } drawStorage(); },
        'Удалить ненужные файлы: ' + n) : '');
  } catch (e) { box.replaceChildren(); }
}

// ---------- окно вопроса ----------
let working = 0;
// экран 1280×720 из тех же блоков, что на показе, уменьшенный до ширины окна
function miniScreen() {
  const frame = h('div', { class: 'screen', inert: true }), box = h('div', { class: 'mini', role: 'img', 'aria-label': 'Как это выглядит на экране' }, frame);
  new ResizeObserver(() => { frame.style.transform = 'scale(' + box.clientWidth / 1280 + ')'; }).observe(box);
  return { frame, box };
}
const sizeOf = (o) => (o.size === 's' || o.size === 'l' ? ' size-' + o.size : '');
const chip = (on, fn, text) => h('button', { type: 'button', 'aria-pressed': on ? 'true' : 'false', onclick: fn }, text);
const segNum = (label, list, cur, min, max, fn) => h('div', { class: 'field', role: 'group', 'aria-label': label }, h('span', {}, label), h('div', { class: 'seg' }, list.map((n) => chip(cur === n, () => fn(n), n || 'Нет')),
  h('input', { type: 'number', min, max, inputmode: 'numeric', placeholder: 'Своё', 'aria-label': label + ': своё число', value: list.includes(cur) ? '' : cur, onchange: (e) => { const n = Math.round(+e.target.value); if (n > 0) fn(Math.min(max, Math.max(min, n))); } })));
const sizeField = (cur, fn) => h('div', { class: 'field', role: 'group', 'aria-label': 'Размер текста' }, h('span', {}, 'Размер текста'), h('div', { class: 'seg' }, [['s', 'Мельче'], ['', 'Обычный'], ['l', 'Крупнее']].map(([k, t]) => chip((cur || '') === k, () => fn(k), t))));
function openDialog(title, look, form) {
  const close = () => dlg.close();
  dlg.onpaste = null; dlg.oncancel = null;
  dlg.onclose = () => { dlg.replaceChildren(); document.body.append(toastEl); for (const p of pend.keys()) flush(p); draw(true); };
  dlg.replaceChildren(h('div', { class: 'in' }, h('div', { class: 'dh' }, h('h2', {}, title), ib('x', 'Закрыть', close, 'bare')),
    h('div', { class: 'db' + (look && innerWidth > 1080 ? ' wide' : '') }, look, form), h('div', { class: 'df' }, h('div', { class: 'row end' }, btn('main sm', close, 'Готово')))));
  if (!dlg.open) { dlg.showModal(); dlg.scrollTop = 0; }
}
// заставка подраунда (subs) и экран итогов раунда (rounds)
function editScreen(col, id) {
  const intro = col === 'subs', { frame, box } = miniScreen(), o = () => get(col, id), off = intro ? 'hide' : 'noEnd';
  const paint = () => { const c = o(); if (!c) return; frame.replaceChildren(h('div', { class: 'sb' + sizeOf(intro ? c : { size: c.endSize }) }, intro ? introOf(get('rounds', c.round) || {}, c, qsOf(id).length) : endOf(c))); };
  const set = (f, wait = 0) => { patch(col, id, f, wait); paint(); };
  const text = (label, value, key, std) => h('label', { class: 'field' }, h('span', {}, label), h('input', { type: 'text', maxlength: 120, value, oninput: (e) => set({ [key]: std != null && e.target.value === std ? null : e.target.value }, 500) }));
  const build = () => {
    const c = o(); if (!c) return dlg.close();
    const r = intro ? get('rounds', c.round) || {} : c, n = intro ? qsOf(id).length : 0, own = c.photo || c.img;
    const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async (e) => { const f = e.target.files[0]; if (!f) return; say('Загружаю фото…'); try { const m = await store(f, 'image', null, () => {}); set({ photo: m.id }); toastEl.hidden = true; if (dlg.open) build(); } catch (er) { say(errText(er)); } } });
    openDialog(intro ? 'Заставка подраунда' : 'Экран итогов раунда', h('div', { class: 'look' }, box), h('div', { class: 'form' },
      h('div', { class: 'field', role: 'group', 'aria-label': 'Показывать' }, h('span', {}, 'Показывать этот экран'), h('div', { class: 'seg' }, chip(!c[off], () => { set({ [off]: false }); build(); }, 'Да'), chip(c[off], () => { set({ [off]: true }); build(); }, 'Нет, пропускать'))),
      intro ? [text('Строка над заголовком', c.kick ?? (r.title || ''), 'kick', r.title || ''), text('Заголовок', c.title || '', 'title'), text('Описание мелким шрифтом', c.desc ?? descStd(r, c), 'desc', descStd(r, c)), text('Строка под заголовком', c.note ?? countText(n), 'note', countText(n))]
        : text('Заголовок', c.end ?? endText(c), 'end', endText(c)),
      sizeField(intro ? c.size : c.endSize, (v) => { set({ [intro ? 'size' : 'endSize']: v }); build(); }),
      intro && h('div', { class: 'field', role: 'group', 'aria-label': 'Картинка' }, h('span', {}, 'Картинка'), h('div', { class: 'seg' },
        chip(!own && !c.noPic, () => { set({ img: '', photo: '', noPic: false }); build(); }, 'Как у раунда'), chip(c.noPic, () => { set({ noPic: true }); build(); }, 'Без картинки'), chip(c.photo && !c.noPic, () => file.click(), 'Своё фото'), file),
        h('div', { class: 'pics' }, PICS.map((p) => h('button', { type: 'button', 'aria-label': 'Картинка ' + p, 'aria-pressed': !c.noPic && !c.photo && c.img === p ? 'true' : 'false', onclick: () => { set({ img: p, photo: '', noPic: false }); build(); } }, h('img', { src: 'img/' + p + '.webp', alt: '' })))))));
    paint();
  };
  build();
}
function editTexts() {
  const cur = get('state', 'texts') || {};
  openDialog('Название и надписи', null, h('div', { class: 'form' }, h('p', { class: 'mute' }, 'Пустое поле вернёт обычную надпись.'),
    h('div', { class: 'cols' }, Object.entries(TEXTS).map(([k, [label, std]]) => h('label', { class: 'field' }, h('span', {}, label), h('input', { type: 'text', maxlength: 60, value: cur[k] || '', placeholder: std, oninput: (e) => patch('state', 'texts', { [k]: e.target.value }, 500) }))))));
}
function editQ(id) {
  const q = () => get('questions', id);
  const set = (f, wait = 500) => { patch('questions', id, f, wait); paintSoon(); };
  const list = () => qsOf(q().sub);
  const close = () => { if (working) return say('Файл ещё загружается, подожди немного.'); dlg.close(); };
  const { frame, box } = miniScreen();
  let rev = false, key = '', shown = null, paintT;
  const keep = (m, mode) => { const k = JSON.stringify([m, mode]); if (k !== key) { key = k; shown = media(m, mode.play ? {} : mode); if (shown && shown.tagName === 'VIDEO') { shown.controls = false; shown.muted = true; } } return shown; }; // при наборе текста фото и видео не перезагружаются
  const paint = () => { const c = q(); if (!c) return; const { body, cls } = screenOf(c, rev, keep), empty = !body.flat(9).some(Boolean);
    frame.replaceChildren(h('div', { class: 'sb ' + cls + sizeOf(c) }, empty ? h('p', { class: 'txt' }, 'Впиши текст или вставь файл') : body)); };
  const paintSoon = () => { clearTimeout(paintT); paintT = setTimeout(paint, 120); };
  const build = () => {
    const c = q(); if (!c) return dlg.close();
    const T = TYPES[c.type] || TYPES.text, page = isBreak(get('rounds', c.round)), L = list(), i = L.findIndex((x) => x.id === id), top = dlg.scrollTop, rows = Array.from({ length: Math.max(4, (c.opts || []).length) }, (_, k) => k);
    const jump = (d) => { if (working) return say('Файл ещё загружается, подожди немного.'); editQ(L[i + d].id); };
    dlg.replaceChildren(h('div', { class: 'in' },
      h('div', { class: 'dh' }, h('h2', {}, page ? 'Страница ' + (i + 2) + ' из ' + (L.length + 1) : 'Вопрос ' + (i + 1) + ' из ' + L.length), ib('left', page ? 'Предыдущая страница' : 'Предыдущий вопрос', () => jump(-1), 'bare', i === 0), ib('right', page ? 'Следующая страница' : 'Следующий вопрос', () => jump(1), 'bare', i === L.length - 1), ib('x', 'Закрыть', close, 'bare')),
      h('div', { class: 'db' + (innerWidth > 1080 ? ' wide' : '') },
        h('div', { class: 'look' }, box, h('div', { class: 'row wr' },
          !T.noAnswer && h('div', { class: 'seg', role: 'group', 'aria-label': 'Что показать' }, ['Вопрос', 'Ответ'].map((x, k) => h('button', { type: 'button', 'aria-pressed': rev === !!k ? 'true' : 'false', onclick: (e) => { rev = !!k; [...e.currentTarget.parentNode.children].forEach((b, z) => b.setAttribute('aria-pressed', z === k ? 'true' : 'false')); paint(); } }, x))),
          btn('sm end', () => { if (working) return say('Файл ещё загружается, подожди немного.'); dlg.close(); openShow(q().round, id); }, ic('full'), 'На весь экран'))),
        h('div', { class: 'form' },
        !page && h('label', { class: 'field' }, h('span', {}, 'Шаблон'), h('select', { onchange: (e) => { const t = e.target.value, N = TYPES[t]; const cur = q(), std = Object.values(TYPES).some((x) => x.q === cur.q); set({ type: t, plain: false, ...(std ? { q: N.q } : {}), right: 0, ...(t === 'choice' && !(cur.opts || []).length ? { opts: ['', '', '', ''] } : {}), media: N.slot === 'any' ? cur.media : (cur.media || []).filter((m) => m.kind === N.slot).slice(0, N.need) }, 0); build(); } },
          Object.entries(TYPES).map(([k, t]) => h('option', { value: k, selected: k === c.type }, t.name + ': ' + t.hint.toLowerCase())))),
        h('label', { class: 'field' }, h('span', {}, T.noAnswer ? 'Текст на экране' : c.type === 'truth' ? 'Утверждение' : 'Вопрос'), h('textarea', { rows: 2, placeholder: page ? 'Можно оставить пустым' : c.type === 'truth' ? 'Например: первую ёлку украсили яблоками' : 'Что увидят команды', value: c.q || '', oninput: (e) => set({ q: e.target.value }) })),
        (T.need || c.plain || (c.media || []).length > 0) && h('div', { class: 'field', role: 'group', 'aria-label': 'Что на экране' }, h('span', {}, 'Что на экране'), h('div', { class: 'seg' },
          [{ image: 'С фото', audio: 'С музыкой', video: 'С видео', any: 'С файлом' }[T.slot], 'Только текст'].map((x, k) => h('button', { type: 'button', 'aria-pressed': !!c.plain === !!k ? 'true' : 'false', onclick: () => { const t = q().q || ''; set({ plain: !!k, ...(k && T.q && t === T.q ? { q: '' } : !k && !t.trim() ? { q: T.q } : {}) }, 0); build(); } }, x))),
          c.plain && (c.media || []).length > 0 && h('small', { class: 'mute' }, 'Файл сохранён, на экране его не будет.')),
        !c.plain && slot(c, 'media', T.slot, T.need || 1, build, page ? 'Видео, фото или музыка' : T.slot === 'any' ? 'Фото, видео или музыка, если нужно' : ''),
        !c.plain && !T.noAnswer && (T.slot === 'video' || (c.media || []).some((m) => m.kind === 'video')) && h('div', { class: 'field', role: 'group', 'aria-label': 'Видео в вопросе' }, h('span', {}, 'Видео в вопросе'), h('div', { class: 'seg' },
          chip(c.still == null, () => { set({ still: null }, 0); build(); }, 'Играть ролик'), chip(c.still != null, () => { set({ still: q().still ?? 0 }, 0); build(); }, 'Только кадр')),
          c.still != null && h('label', { class: 'row' }, h('span', {}, 'Кадр на секунде'), h('input', { type: 'number', min: 0, max: 3600, step: 0.1, inputmode: 'decimal', style: 'width:110px', value: c.still, onchange: (e) => { const n = +e.target.value; set({ still: n > 0 ? n : 0 }, 0); paintSoon(); } })),
          c.still != null && h('small', { class: 'mute' }, 'С ответом видео включится само, целиком и со звуком.')),
        c.type === 'choice' && h('div', { class: 'field', role: 'group', 'aria-label': 'Варианты' }, h('span', {}, 'Варианты: отметь верный'), rows.map((k) => h('div', { class: 'opt' },
          h('input', { type: 'radio', name: 'right', checked: c.right === k, 'aria-label': 'Верный вариант ' + (k + 1), onchange: () => set({ right: k }, 0) }),
          h('input', { type: 'text', value: (c.opts || [])[k] || '', placeholder: 'Вариант ' + (k + 1), 'aria-label': 'Вариант ' + (k + 1), oninput: (e) => { const o = rows.map((z) => (q().opts || [])[z] || ''); o[k] = e.target.value; set({ opts: o }); } }))),
          rows.length < LETTERS.length && btn('text sm', () => { set({ opts: [...rows.map((z) => (q().opts || [])[z] || ''), ''] }, 0); build(); }, ic('plus'), 'Ещё вариант')),
        c.type === 'truth' && h('div', { class: 'field' }, h('span', {}, 'Верный ответ'), h('div', { class: 'seg' }, [tx('yes'), tx('no')].map((x, k) => h('button', { type: 'button', 'aria-pressed': c.right === k ? 'true' : 'false', onclick: () => { set({ right: k }, 0); build(); } }, x)))),
        !T.noAnswer && h('label', { class: 'field' }, h('span', {}, c.type === 'choice' || c.type === 'truth' ? 'Пояснение к ответу, если нужно' : 'Ответ'), h('input', { type: 'text', value: c.a || '', placeholder: c.type === 'audio' ? 'Исполнитель и название' : 'Появится по кнопке «Показать ответ»', oninput: (e) => set({ a: e.target.value }) })),
        c.type !== 'audio' && slot(c, 'sound', 'audio', 1, build, page ? 'Аудио к странице, если нужно' : 'Аудио к вопросу, если нужно'),
        !T.noAnswer && slot(c, 'amedia', 'any', 1, build, 'Показать вместе с ответом, если нужно'),
        !T.noAnswer && h('div', { class: 'cols' },
          segNum('Очки за ответ', [1, 2, 3, 5], c.pts || 1, 1, 100, (n) => { set({ pts: n }, 0); build(); }),
          segNum('Таймер, секунд', [0, 15, 30, 60], c.time || 0, 5, 900, (n) => { set({ time: n }, 0); build(); })),
        sizeField(c.size, (size) => { set({ size }, 0); build(); }))),
      h('div', { class: 'df' },
        ib('up', page ? 'Страница выше' : 'Вопрос выше', () => { move('questions', L, i, -1); build(); }, '', i === 0), ib('down', page ? 'Страница ниже' : 'Вопрос ниже', () => { move('questions', L, i, 1); build(); }, '', i === L.length - 1),
        ib('copy', page ? 'Дублировать страницу' : 'Дублировать вопрос', async () => { const { id: _, ...b } = q(), nid = newId(); try { await put('questions', nid, { ...b, n: (b.n || 0) + 0.5 }); draw(true); editQ(nid); } catch (e) {} }),
        ib('trash', page ? 'Удалить страницу' : 'Удалить вопрос', () => { if (working) return; dlg.close(); dropWithUndo(page ? 'Страница удалена' : 'Вопрос удалён', [['questions', id]]); }),
        h('div', { class: 'row end' }, btn('main sm', close, 'Готово')))));
    dlg.scrollTop = top; paint();
  };
  dlg.onpaste = (e) => { const f = [...(e.clipboardData?.files || [])][0]; if (!f) return; const s = dlg.querySelector('.slot'); if (s && s.take) { e.preventDefault(); s.take([f]); } };
  dlg.oncancel = (e) => { if (working) { e.preventDefault(); close(); } };
  dlg.onclose = () => { dlg.querySelectorAll('audio,video').forEach((m) => m.pause()); dlg.replaceChildren(); document.body.append(toastEl); for (const p of pend.keys()) flush(p); draw(true); };
  build();
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
function slot(c, field, want, max, rebuild, label) {
  const items = c[field] || [], box = h('div', { class: 'slot' + (items.length ? ' full' : '') });
  const words = want === 'image' ? 'фото' : want === 'audio' ? 'аудио' : want === 'video' ? 'видео' : 'файл';
  const accept = { image: 'image/*', audio: 'audio/*,.mp3,.m4a,.wav,.ogg,.aac', video: 'video/*', any: 'image/*,video/*,audio/*,.mp3,.m4a,.wav' }[want];
  const save = (add) => { const cur = (get('questions', c.id) || {})[field] || []; patch('questions', c.id, { [field]: max > 1 ? [...cur, ...add].slice(0, max) : add.slice(0, 1) }); };
  const run = async (jobs) => {
    const bar = h('progress', { max: 1, value: 0 }), txt = h('p', { role: 'status' }, 'Готовлю файл…');
    box.replaceChildren(txt, bar); working++;
    const add = [];
    try {
      for (const [k, [f, kind, range]] of jobs.entries()) { txt.textContent = jobs.length > 1 ? 'Загружаю ' + (k + 1) + ' из ' + jobs.length : kind === 'video' ? 'Обрабатываю и загружаю видео. Не закрывай страницу.' : 'Загружаю…'; add.push(await store(f, kind, range, (p) => { bar.value = p; })); }
      if (add.length) save(add);
      working--; if (dlg.open) rebuild();
    } catch (e) { working--; if (add.length) save(add); box.replaceChildren(h('p', { class: 'err', role: 'alert' }, errText(e)), btn('sm', rebuild, 'Попробовать снова')); }
  };
  box.take = (files) => {
    const list = files.map((f) => [f, Media.kindOf(f)]).filter(([, k]) => k && (want === 'any' || k === want));
    if (!list.length) return say('Сюда подойдёт только ' + (want === 'any' ? 'фото, видео или музыка' : KINDS[want]) + '.');
    if (list[0][1] === 'image') return run(list.filter(([, k]) => k === 'image').slice(0, Math.max(1, max - (max > 1 ? items.length : 0))));
    trim(box, list[0][0], list[0][1], (range) => run([[list[0][0], list[0][1], range]]), rebuild);
  };
  const picker = (title) => h('label', { class: 'pick' }, h('input', { type: 'file', accept, multiple: max > 1, 'aria-label': title, onchange: (e) => e.target.files.length && box.take([...e.target.files]) }), ic(want === 'any' ? 'photo' : want === 'image' ? 'photo' : want), h('span', {}, h('b', {}, title), h('small', {}, 'С телефона или компьютера. На компьютере можно перетащить сюда.')));
  box.addEventListener('dragover', (e) => { e.preventDefault(); box.classList.add('over'); });
  box.addEventListener('dragleave', () => box.classList.remove('over'));
  box.addEventListener('drop', (e) => { e.preventDefault(); box.classList.remove('over'); if (e.dataTransfer.files.length) box.take([...e.dataTransfer.files]); });
  if (max > 1) {
    if (items.length) box.append(h('div', { class: 'phs' }, items.map((m, k) => h('div', {}, h('img', { src: blobUrl(m.id), alt: 'Фото ' + (k + 1) }), ib('x', 'Убрать фото ' + (k + 1), () => { patch('questions', c.id, { [field]: items.filter((_, z) => z !== k) }); rebuild(); })))));
    if (items.length < max) box.append(picker('Добавить фото: ' + items.length + ' из ' + max));
  } else if (items[0]) {
    const m = items[0];
    if (m.kind === 'youtube') box.append(h('p', {}, 'Видео с YouTube, играет только на сайте квиза. ', h('a', { href: 'https://www.youtube.com/watch?v=' + encodeURIComponent(m.id), target: '_blank', rel: 'noopener' }, 'Открыть')), h('div', { class: 'seg' }, [false, true].map((v) => chip(!!m.mute === v, () => { patch('questions', c.id, { [field]: [{ ...m, mute: v }] }); rebuild(); }, v ? 'Без звука' : 'Со звуком')), [false, true].map((v) => chip(!!m.native === v, () => { patch('questions', c.id, { [field]: [{ ...m, native: v }] }); rebuild(); }, v ? 'Плеер YouTube, видно название' : 'Плеер без названия'))));
    else if (m.kind === 'image') box.append(h('img', { class: 'pv', src: blobUrl(m.id), alt: 'Загруженное фото' }));
    else if (m.kind === 'video') box.append(h('video', { src: blobUrl(m.id), controls: true, playsinline: true, preload: 'metadata' }));
    else { const a = h('audio', { controls: true }); box.append(h('p', {}, (m.name || 'Песня') + (m.dur ? ', ' + mmss(m.dur) : '')), a); songUrl(m).then((u) => { a.src = u; }).catch(() => a.replaceWith(h('p', { class: 'err' }, 'Музыка не открылась. Загрузи её ещё раз.'))); }
    const again = h('input', { type: 'file', accept, hidden: true, onchange: (e) => e.target.files.length && box.take([...e.target.files]) });
    box.append(h('div', { class: 'row' }, again, btn('sm', () => again.click(), 'Заменить'), btn('text sm', () => { patch('questions', c.id, { [field]: [] }); rebuild(); }, 'Убрать')));
  } else {
    box.append(picker('Вставить ' + words));
    if (want === 'any' || want === 'video') box.append(h('input', { type: 'text', placeholder: 'Или вставь ссылку на YouTube', 'aria-label': 'Ссылка на YouTube', oninput: (e) => { const id = ytId(e.target.value); if (!id) return; patch('questions', c.id, { [field]: [{ kind: 'youtube', id, name: 'YouTube' }] }); rebuild(); say('Видео с YouTube добавлено. Играть оно будет на сайте квиза.'); } }));
  }
  const wrap = label ? h('div', { class: 'field' }, h('span', {}, label), box) : box;
  return wrap;
}
function trim(box, file, kind, done, cancel) {
  const url = URL.createObjectURL(file), MAX = kind === 'audio' ? 120 : 420;
  const el = h(kind, { controls: true, playsinline: true, src: url, preload: 'auto' });
  let dur = 0, a = 0, b = 0;
  const ra = h('input', { type: 'range', min: 0, step: 0.1, 'aria-label': 'Начало' }), rb = h('input', { type: 'range', min: 0, step: 0.1, 'aria-label': 'Конец' }), oa = h('output'), ob = h('output'), len = h('p', { class: 'mute' });
  const go = btn('main sm', () => { el.pause(); done([a, b]); URL.revokeObjectURL(url); }, 'Вставить');
  const upd = () => { ra.value = a; rb.value = b; oa.textContent = mmss(a); ob.textContent = mmss(b); len.textContent = 'Отрывок: ' + mmss(b - a); };
  const setA = (v) => { a = Math.max(0, Math.min(v, dur - 0.5)); if (b <= a + 0.5) b = Math.min(dur, a + (kind === 'audio' ? 30 : MAX)); if (b - a > MAX) b = a + MAX; upd(); };
  const setB = (v) => { b = Math.min(dur, Math.max(v, 0.5)); if (a >= b - 0.5) a = Math.max(0, b - 30); if (b - a > MAX) a = b - MAX; upd(); };
  ra.oninput = () => { setA(+ra.value); el.currentTime = a; }; rb.oninput = () => { setB(+rb.value); el.currentTime = Math.max(a, b - 2); };
  el.ontimeupdate = () => { if (dur && !el.paused && el.currentTime >= b && el.currentTime < b + 1) el.pause(); };
  const ready = () => { if (!isFinite(el.duration)) { el.ondurationchange = () => { if (isFinite(el.duration)) { el.ondurationchange = null; el.currentTime = 0; ready(); } }; el.currentTime = 1e7; return; } dur = el.duration; ra.max = rb.max = dur; b = Math.min(dur, kind === 'audio' ? 30 : MAX); upd(); go.disabled = false; ctl.hidden = false; };
  el.onloadedmetadata = ready;
  el.onerror = () => { go.disabled = false; ctl.hidden = true; len.textContent = 'Просмотр в этом браузере недоступен, но файл можно вставить' + (kind === 'audio' ? ': возьму первые 30 секунд.' : ' целиком.'); a = 0; b = kind === 'audio' ? 30 : 0; };
  go.disabled = true;
  const ctl = h('div', { hidden: true, style: 'display:grid;gap:10px' }, h('div', { class: 'rng' }, h('span', {}, 'Начало'), ra, oa, h('span', {}, 'Конец'), rb, ob),
    h('div', { class: 'row wr' }, btn('sm', () => setA(el.currentTime), 'Начать с этого места'), btn('sm', () => setB(el.currentTime), 'Закончить здесь'), btn('sm', () => { el.currentTime = a; el.play().catch(() => {}); }, ic('play'), 'Отрывок')));
  box.replaceChildren(h('p', {}, h('b', {}, file.name || 'Файл')), el, ctl, len, h('div', { class: 'row' }, go, btn('text sm', () => { el.pause(); URL.revokeObjectURL(url); cancel(); }, 'Отмена')));
}

// ---------- показ ----------
let S = null, tick = 0;
const clocks = new Map(); // перерыв -> { till } пока идёт или { left } на паузе; закрытый показ время не сбрасывает
function openShow(rid, qid, look, sid) {
  const r = get('rounds', rid), list = [];
  // ask: круг вопросов без ответов; chk: второй круг, где ответ открывается следующим нажатием
  const when = r && r.answers || 'end', check = [];
  const flushCheck = () => { if (check.length) list.push({ t: 'answers' }, ...check.splice(0)); }; // перед ответами свой слайд
  subsOf(rid).forEach((s) => {
    const qs = qsOf(s.id); if (!qs.length) return;
    if (!s.hide) list.push({ t: 'sub', id: s.id, k: qs.length });
    qs.forEach((q, i) => {
      const it = { t: 'q', id: q.id, sub: s.id, i, k: qs.length }, later = when !== 'now' && !(TYPES[q.type] || TYPES.text).noAnswer;
      list.push(later ? { ...it, ask: true } : it);
      if (later) check.push({ ...it, chk: true });
    });
    if (when === 'sub') flushCheck();
  });
  flushCheck();
  const preview = !!qid || !!look; let clock = null;
  if (isBreak(r)) {
    const ps = pagesOf(r); list.splice(0, list.length, { t: 'break' }, ...ps.map((q, i) => ({ t: 'q', id: q.id, sub: rid, i: i + 1, k: ps.length + 1 })), ...(r.final ? [{ t: 'final' }] : []));
    clock = preview ? null : clocks.get(rid);
    if (!clock && r.time) { clock = { till: Date.now() + r.time * 1000 }; if (!preview) clocks.set(rid, clock); }
  }
  else if (list.length && !r.noEnd) list.push({ t: 'end' });
  if (!r || !list.length) return say('Здесь пока нечего показать. Добавь вопросы.');
  S = { rid, list, at: qid || sid ? Math.max(0, list.findIndex((x) => (qid ? x.id === qid && !x.ask : x.id === sid || x.sub === sid))) : 0, qid, rev: false, preview, clock, rest: isBreak(r), back: document.activeElement };
  bg.off = false; if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch (e) {} // иначе iPad в беззвучном режиме глушит музыку
  toastEl.hidden = true; showEl.hidden = false; document.body.style.overflow = 'hidden'; drawShow();
}
// ---------- музыка на фоне вопросов раунда ----------
const bg = { a: new Audio(), id: '', off: false, to: 0, t: 0, ctx: null, gain: null, tries: 0, plain: false }; bg.a.loop = true;
const bgVol = (v) => { if (v == null) return bg.gain ? bg.gain.gain.value : bg.a.volume; if (bg.gain) bg.gain.gain.value = v; else bg.a.volume = v; };
// на iPad и iPhone громкость самого плеера не меняется, поэтому там на сайте звук идёт через усилитель; на компьютере играет обычный плеер
const fixedVolume = (() => { const a = new Audio(); a.volume = 0.5; return a.volume !== 0.5 || (navigator.maxTouchPoints > 1 && /Mac|iPad|iPhone/.test(navigator.platform)); })();
// браузер мог не пустить звук или усыпить его после другой вкладки: следующее нажатие будит музыку, а если усилитель не проснулся, она играет без него
function bgWake() {
  if (!S || !bg.to || !bg.id) return;
  const stuck = bg.ctx && bg.ctx.state !== 'running';
  if (stuck && ++bg.tries > 2) { const src = bg.a.src; bg.a.pause(); bg.a = new Audio(src); bg.a.loop = true; bg.ctx.close().catch(() => {}); bg.ctx = bg.gain = null; bg.plain = true; bg.a.volume = bg.to; }
  else if (stuck) bg.ctx.resume().catch(() => {}); else bg.tries = 0;
  if (bg.a.paused && bg.a.src) bg.a.play().catch(() => {});
}
for (const e of ['pointerup', 'keydown']) addEventListener(e, () => setTimeout(bgWake, 0));
document.addEventListener('visibilitychange', () => { if (!document.hidden) bgWake(); });
function bgWire() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (self.quizSite && AC && !bg.ctx && !bg.plain && fixedVolume) { try { bg.ctx = new AC(); const src = bg.ctx.createMediaElementSource(bg.a); bg.gain = bg.ctx.createGain(); bg.gain.gain.value = 0; src.connect(bg.gain); bg.gain.connect(bg.ctx.destination); } catch (e) {} }
  if (bg.ctx && bg.ctx.state !== 'running') bg.ctx.resume().catch(() => {});
}
function bgSet(track, level = 0.55) { // null — плавно замолчать
  const a = bg.a; clearInterval(bg.t); bg.to = track && !bg.off ? level : 0;
  const fade = (end) => { clearInterval(bg.t); const d = (bg.to - bgVol()) / 14; let n = 0; bg.t = setInterval(() => { if (++n >= 14) { bgVol(bg.to); clearInterval(bg.t); end && end(); } else bgVol(Math.min(1, Math.max(0, bgVol() + d))); }, 30); };
  if (!bg.to) { if (!a.paused) fade(() => a.pause()); return; }
  bgWire();
  const go = () => { if (!bg.to || bg.id !== track.id) return; if (a.paused) bgVol(0); a.play().catch(() => {}); fade(); };
  if (bg.id === track.id) return go();
  a.pause(); bg.id = track.id;
  if (BG_STD[track.id]) { a.src = BG_STD[track.id]; go(); } else clipUrl(track.id).then((u) => { if (bg.id === track.id) { a.src = u; go(); } }).catch(() => { bg.id = ''; });
}
// у вопроса со своим звуком фон молчит
const ownSound = (q) => (q.sound || []).length > 0 || (!q.plain && q.still == null && (q.media || []).some((m) => m.kind !== 'image' && !m.mute));
function bgToggle() { bg.off = !bg.off; drawShow(); }
function closeShow() { bgSet(null); showEl.querySelectorAll('.player').forEach((p) => p.audio && p.audio.pause()); clearInterval(tick); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); showEl.replaceChildren(); showEl.hidden = true; document.body.style.overflow = ''; const back = S.qid; S = null; draw(true); if (back && data.questions.has(back)) editQ(back); }
function step(d) {
  const it = S.list[S.at], q = it.t === 'q' && get('questions', it.id), T = q && TYPES[q.type];
  if (d > 0) { if (q && T && !T.noAnswer && !it.ask && !S.rev) S.rev = true; else if (S.at < S.list.length - 1) { S.at++; S.rev = false; } else return; }
  else if (S.rev) S.rev = false; else if (S.at > 0) { S.at--; S.rev = false; } else return;
  drawShow();
}
// Вертикальное видео бывает и настоящим, и с чёрными полями по бокам: широкий плеер по центру показывает целиком оба.
// YouTube со своей полосой перемотки: родная срезана вместе с названием. Команды идут плееру сообщениями.
// hd: YouTube выбирает качество по размеру плеера, поэтому плеер в 2,5 раза больше рамки и уменьшен обратно
const fsOn = (el) => (el.requestFullscreen || el.webkitRequestFullscreen), fsNow = () => document.fullscreenElement || document.webkitFullscreenElement;
function ytNative(id, play, mute) { // родной плеер со всеми кнопками YouTube: там видно название, поэтому только где это не подсказка
  return h('div', { class: 'yt own' }, h('iframe', { src: 'https://www.youtube.com/embed/' + id + '?origin=' + encodeURIComponent(location.origin) + '&rel=0&playsinline=1' + (play ? '&autoplay=1' : '') + (mute ? '&mute=1' : ''), title: 'Видео с YouTube', allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture', referrerpolicy: 'strict-origin-when-cross-origin', allowfullscreen: true }));
}
function ytBox(id, r, play, mute, hd) {
  const host = 'https://www.youtube.com', f = h('iframe', { src: host + '/embed/' + id + '?enablejsapi=1&origin=' + encodeURIComponent(location.origin) + '&rel=0&playsinline=1&controls=0&iv_load_policy=3' + (play ? '&autoplay=1' : '') + (mute ? '&mute=1' : ''), title: 'Видео с YouTube', allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture', referrerpolicy: 'strict-origin-when-cross-origin', allowfullscreen: true });
  let dur = 0, on = false, held = 0, tries = 0;
  const post = (o) => f.contentWindow && f.contentWindow.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...o }), host), cmd = (func, ...args) => post({ event: 'command', func, args });
  const toggle = () => cmd(on ? 'pauseVideo' : 'playVideo');
  const b = h('button', { type: 'button', class: 'ib', 'aria-label': 'Включить видео', onclick: toggle }, ic('play')), lab = h('span', { class: 'mono' }, '0:00');
  const show = (t) => { lab.textContent = mmss(Math.floor(t)) + ' / ' + mmss(Math.floor(dur)); range.setAttribute('aria-valuetext', lab.textContent); };
  const range = h('input', { type: 'range', min: 0, max: 1, step: 0.1, value: 0, 'aria-label': 'Перемотка видео', oninput: () => { held = Date.now(); cmd('seekTo', +range.value, true); show(+range.value); }, onpointerup: () => setTimeout(() => range.blur(), 0) }); // без фокуса стрелки снова листают слайды
  const box = h('div', { class: 'ytb' }, h('div', { class: 'yt' + (r < 1 ? ' tall' : '') + (hd ? ' hd' : ''), style: '--r:' + r, onclick: () => box.classList.contains('on') && toggle() }, f), h('div', { class: 'seek' }, b, range, lab, fsOn(document.documentElement) && (document.fullscreenEnabled || document.webkitFullscreenEnabled) && ib('full', 'Видео на весь экран', () => { if (fsNow() === box) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { const p = fsOn(box).call(box); p && p.catch && p.catch(() => {}); } })));
  const hear = (e) => {
    if (!box.isConnected) return removeEventListener('message', hear);
    if (e.source !== f.contentWindow || e.origin !== host) return;
    let i; try { i = JSON.parse(e.data).info; } catch (x) { return; }
    if (!i || typeof i !== 'object') return;
    if (i.duration > 0) { dur = i.duration; range.max = dur; box.classList.add('on'); }
    if (mute && i.muted === false) cmd('mute'); // звук выключен в вопросе насовсем
    if (typeof i.playerState === 'number') { on = i.playerState === 1 || i.playerState === 3; b.replaceChildren(ic(on ? 'pause' : 'play')); b.setAttribute('aria-label', on ? 'Пауза' : 'Включить видео'); }
    if (typeof i.currentTime === 'number' && dur && Date.now() - held > 800) { range.value = i.currentTime; show(i.currentTime); }
  };
  addEventListener('message', hear);
  const ask = setInterval(() => { if (box.classList.contains('on') || ++tries > 60 || (tries > 2 && !box.isConnected)) return clearInterval(ask); post({ event: 'listening' }); }, 500);
  return box;
}
// mode: { still: секунда } — неподвижный кадр без кнопок, { play: true } — включается сам
function media(items, mode = {}) {
  const im = items.filter((m) => m.kind === 'image');
  if (im.length > 1) return h('div', { class: 'four' }, im.map((m, i) => h('img', { src: blobUrl(m.id), alt: 'Фото ' + (i + 1) })));
  const m = items[0]; if (!m) return null;
  if (m.kind === 'image') return h('img', { class: 'big', src: blobUrl(m.id), alt: 'Фото к вопросу' });
  if (m.kind === 'youtube') { // плеер разрешён только на отдельном сайте, на claude.ai чужие плееры закрыты
    if (mode.still != null || !/^[\w-]{11}$/.test(m.id)) return null;
    // рамка плеера выше самого видео, а лишнее сверху и снизу срезано: там YouTube пишет название и кнопки
    const r = m.ratio > 0.3 && m.ratio < 3 ? m.ratio : 16 / 9;
    return self.quizSite && m.native ? ytNative(m.id, mode.play, m.mute) : self.quizSite ? ytBox(m.id, r, mode.play, m.mute, m.hd)
      : h('p', { class: 'txt' }, 'Здесь будет видео с YouTube. Оно играет только на сайте квиза.');
  }
  if (m.kind === 'video') {
    const still = mode.still != null, v = h('video', { class: 'big', src: blobUrl(m.id) + (still ? '#t=' + Math.max(0.001, mode.still) : ''), controls: !still, playsinline: true, preload: 'auto' });
    if (still) { v.muted = true; v.tabIndex = -1; v.style.pointerEvents = 'none'; v.setAttribute('aria-label', 'Кадр из видео'); }
    if (mode.play) setTimeout(() => v.isConnected && v.play().catch(() => {}), 0); // если браузер не дал включить, остаются кнопки
    return v;
  }
  // from: с какой секунды песни вырезан отрывок, время в плеере идёт от неё
  // с показом ответа на страницу возвращается тот же плеер: новый грузил бы песню заново, и она запиналась бы
  const old = S && S.song; if (old && old.song === m.id) { S.song = null; old.classList.remove('slim'); if (mode.play && old.audio.paused) old.audio.play().catch(() => {}); return old; }
  const a = new Audio(), from = m.from || 0, lab = h('span', { class: 'mono' }, mmss(from)), bar = h('input', { type: 'range', min: 0, max: 1, step: 0.1, value: 0, 'aria-label': 'Перемотка песни', oninput: () => { a.currentTime = +bar.value; }, onpointerup: () => setTimeout(() => bar.blur(), 0) }), b = h('button', { type: 'button', class: 'play', 'aria-label': 'Включить музыку', disabled: true, onclick: () => { a.paused ? a.play().catch(() => {}) : a.pause(); } }, ic('play'));
  const sync = () => { b.replaceChildren(ic(a.paused ? 'play' : 'pause')); b.setAttribute('aria-label', a.paused ? 'Включить музыку' : 'Пауза'); };
  a.onplay = a.onpause = a.onended = sync; a.onloadedmetadata = () => { bar.max = a.duration || 1; a.ontimeupdate(); }; a.ontimeupdate = () => { bar.value = a.currentTime; lab.textContent = mmss(Math.floor(a.currentTime) + from) + ' / ' + mmss(Math.round(a.duration || 0) + from); bar.setAttribute('aria-valuetext', lab.textContent); };
  const box = h('div', { class: 'player' }, b, h('div', { class: 'bar' }, bar, lab)); box.audio = a; box.song = m.id;
  const start = (u) => { a.src = u; b.disabled = false; if (S && (mode.play || mode.auto)) a.play().catch(() => {}); }; // если браузер не дал включить, остаётся кнопка
  if (m.file) start(blobUrl(m.id)); else songUrl(m).then((u) => box.isConnected && start(u)).catch(() => box.replaceChildren(h('p', { class: 'txt' }, 'Музыка не загрузилась. Проверь интернет.')));
  return box;
}
const descStd = (r, s) => ((subsOf(r.id)[0] || {}).id === s.id ? r.text || '' : ''); // описание раунда само встаёт только на первую заставку
const countText = (n) => plural(n, 'вопрос', 'вопроса', 'вопросов');
const endText = (r) => 'Раунд «' + (r.title || '') + '» сыгран';
// в предпросмотре на весь экран текст правится прямо на месте
function ed(tag, props, value, save, ph = 'Текст') {
  const e = h(tag, props, value || '');
  if (!S || !S.preview) return e;
  try { e.contentEditable = 'plaintext-only'; } catch (x) { e.contentEditable = 'true'; }
  e.classList.add('ed'); e.dataset.ph = ph; e.spellcheck = false; e.setAttribute('role', 'textbox'); e.setAttribute('aria-label', ph);
  e.addEventListener('input', () => { const t = e.innerText.replace(/\n$/, ''); if (!t) e.replaceChildren(); save(t); });
  e.addEventListener('keydown', (k) => { k.stopPropagation(); if (k.key === 'Escape' || (k.key === 'Enter' && !k.shiftKey)) { k.preventDefault(); e.blur(); } });
  return e;
}
const live = () => !!(S && S.preview);
function introOf(r, s, n) {
  const save = (key, std) => (t) => patch('subs', s.id, { [key]: t === std ? null : t }, 500), kick = s.kick ?? (r.title || ''), note = s.note ?? countText(n), std = descStd(r, s), desc = s.desc ?? std;
  return [!s.noPic && h('div', {}, pic(s.photo || s.img ? s : r, 'art')), (kick || live()) && ed('p', { class: 'mono' }, kick, save('kick', r.title || ''), 'Строка над заголовком'),
    (s.title || live()) && ed('h2', {}, s.title, save('title'), 'Заголовок'), (desc || (live() && std)) && ed('p', { class: 'txt desc' }, desc, save('desc', std), 'Описание'), (note || live()) && ed('p', { class: 'txt' }, note, save('note', countText(n)), 'Строка под заголовком')];
}
function endOf(r) {
  const ts = teams().sort((a, b) => total(b) - total(a)), t0 = r.end ?? endText(r);
  return [(t0 || live()) && ed('h2', {}, t0, (t) => patch('rounds', r.id, { end: t === endText(r) ? null : t }, 500), 'Заголовок'),
    h('ol', { class: 'fin', style: 'margin:0;padding:0;list-style:none' }, ts.map((t) => h('li', {}, h('span', { class: 'bulb', style: 'background:' + COLORS[(t.c || 0) % COLORS.length] }), ed('span', {}, t.name, (v) => patch('teams', t.id, { name: v }, 500), 'Команда'), h('b', {}, total(t)))))];
}
// первая строка с двоеточием на конце — маленький заголовок, дальше сам вопрос; без двоеточия первая строка — вопрос, остальное — подсказка
function splitQ(t) {
  const l = String(t || '').split('\n').map((x) => x.trim()), i = l.findIndex(Boolean); if (i < 0) return { lead: '', main: '', hint: '' };
  const rest = l.slice(i + 1).join('\n').trim();
  return !rest ? { lead: '', main: l[i], hint: '' } : /:$/.test(l[i]) ? { lead: l[i], main: rest, hint: '' } : { lead: '', main: l[i], hint: rest };
}
function askOf(q, ph) {
  const p = splitQ(q.q), save = (k) => (t) => { p[k] = t; patch('questions', q.id, { q: [p.lead, p.main, p.hint].filter((x) => x.trim()).join('\n') }, 500); };
  return h('div', { class: 'qt' }, p.lead && ed('p', { class: 'lead' }, p.lead, save('lead'), 'Заголовок'), ed('h2', {}, p.main, save('main'), ph), p.hint && ed('p', { class: 'hint' }, p.hint, save('hint'), 'Подсказка'));
}
// аудио, добавленное к вопросу отдельно от фото и видео; с ответом молчит, если у ответа свой звук
function soundOf(q, m, am) {
  const a = q.type === 'audio' || am.some((x) => x.kind !== 'image') ? null : (q.sound || [])[0]; if (!a) return null;
  const box = media([a]); if (m.length) box.classList.add('slim'); return box;
}
function screenOf(q, rev, view) {
  const T = TYPES[q.type] || TYPES.text;
  const am = rev ? q.amedia || [] : [], m = am.length ? am : mediaOf(q), frozen = q.still != null && !T.noAnswer;
  const mode = !rev ? (frozen ? { still: q.still } : q.type === 'audio' ? { auto: true } : {}) : am.length || frozen ? { play: true } : {};
  const cls = m.length ? 'media' : '';
  const save = (key) => (t) => patch('questions', q.id, { [key]: t }, 500);
  const body = [(q.q || (live() && !(T.noAnswer && m.length))) && askOf(q, T.noAnswer ? 'Текст' : 'Вопрос'), (view || media)(m, mode), soundOf(q, m, am)];
  if (q.type === 'choice') body.push(h('ul', { class: 'opts' + (rev ? ' rev' : '') }, (q.opts || []).map((o, k) => o.trim() && h('li', { class: rev && k === q.right ? 'ok' : null }, LETTERS[k] + '. ', ed('span', {}, o, (t) => { const l = [...(get('questions', q.id).opts || [])]; l[k] = t; patch('questions', q.id, { opts: l }, 500); }, 'Вариант')))));
  if (q.type === 'truth') body.push(h('ul', { class: 'opts' + (rev ? ' rev' : '') }, [tx('yes'), tx('no')].map((o, k) => h('li', { class: rev && k === q.right ? 'ok' : null, style: 'text-align:center' }, o))));
  if (rev && !(q.type === 'choice' || q.type === 'truth')) body.push(ed('p', { class: 'ans', role: 'status' }, live() ? q.a : q.a || 'Ответ не вписан', save('a'), 'Ответ'));
  else if (rev && q.a) body.push(ed('p', { class: 'txt' }, q.a, save('a'), 'Пояснение'));
  return { body, cls };
}
function drawShow() {
  clearInterval(tick);
  showEl.querySelectorAll('video').forEach((v) => v.pause()); S.song = [...showEl.querySelectorAll('.player')].find((p) => p.audio) || null;
  // ответ появляется с анимацией только в момент показа, а не при каждой перерисовке из-за очков
  const pop = S.rev && !(S.was && S.was.at === S.at && S.was.rev), before = pop ? [...showEl.querySelectorAll('.sb>*')].map((e) => [e.className, e.getBoundingClientRect().top]) : []; S.was = { at: S.at, rev: S.rev };
  const r = get('rounds', S.rid) || {}, it = S.list[S.at], last = S.at === S.list.length - 1;
  const S0 = S.rid, q = it.t === 'q' ? get('questions', it.id) : null, T = q && (TYPES[q.type] || TYPES.text), sub = get('subs', it.sub || it.id) || {};
  let body = [], cls = '';
  if (it.t === 'sub') { body = introOf(r, sub, it.k); cls = sizeOf(sub); }
  else if (it.t === 'break') { body = drawBreak(r); cls = 'pause'; }
  else if (it.t === 'answers') { body = [ed('p', { class: 'mono' }, r.title, (t) => patch('rounds', r.id, { title: t }, 500), 'Название раунда'), ed('h2', {}, tx('answers'), (t) => patch('state', 'texts', { answers: t }, 500), 'Слайд перед ответами')]; cls = 'answers'; }
  else if (it.t === 'final') { body = finalOf(); cls = 'total'; }
  else if (it.t === 'end') { body = endOf(r); cls = sizeOf({ size: r.endSize }); }
  else {
    ({ body, cls } = screenOf(q, S.rev)); cls += sizeOf(q);
    if (q.time && !S.rev && !T.noAnswer && !it.chk) {
      const b = btn('', () => { clearInterval(tick); const till = Date.now() + q.time * 1000; const f = () => { const s = Math.max(0, Math.ceil((till - Date.now()) / 1000)); lab.textContent = s ? mmss(s) : tx('timeup'); b.classList.toggle('main', !s); if (!s) clearInterval(tick); }; f(); tick = setInterval(f, 200); }, ic('time')), lab = h('span', { class: 'mono', style: 'font-size:20px;color:inherit' }, tx('timer') + ' ' + q.time + ' с'); b.append(lab); body.push(b);
    }
  }
  if (S.song) { S.song.audio.pause(); S.song = null; } // на новом экране этой песни нет
  const reveal = q && !T.noAnswer && !it.ask && !S.rev;
  const track = !S.rest && r.bg; // если у вопроса или ответа свой звук, музыка молчит
  bgSet(track && q && !T.noAnswer && !ownSound(q) && !(S.rev && (q.amedia || []).some((m) => m.kind !== 'image')) ? track : null);
  const finish = () => { if (!S.preview) { const rs = rounds(), i = rs.findIndex((x) => x.id === S.rid); clocks.delete(S.rid); patch('state', 'game', { done: { [S.rid]: true }, ...(rs[i + 1] ? { round: rs[i + 1].id } : {}) }); } closeShow(); };
  const fin = last && !reveal; // итоги могут быть скрыты, тогда последний экран — вопрос
  const next = fin ? btn('main', finish, S.preview ? 'Закрыть' : tx(r.final ? 'ffinish' : S.rest ? 'bfinish' : 'finish')) : btn('main', () => step(1), tx(reveal ? 'reveal' : 'next'), reveal ? null : ic('arrow'));
  const mini = S.rest && S.clock && it.t === 'q' && h('span', { class: 'mono', role: 'timer' });
  if (mini) { const f = () => { const s = Math.ceil(leftOf(S.clock) / 1000); mini.textContent = s ? mmss(s) : tx('bover'); mini.classList.toggle('over', !s); }; f(); tick = setInterval(f, 200); }
  const fs = document.documentElement.requestFullscreen && document.fullscreenEnabled;
  showEl.replaceChildren(
    h('div', { class: 'sh' }, h('p', {}, it.t === 'q' ? (it.chk ? 'Ответы · ' : '') + (sub.title || r.title) + ', ' + (it.i + 1) + ' из ' + it.k + (T.noAnswer ? '' : ' · ' + plural(q.pts || 1, 'очко', 'очка', 'очков')) : r.title),
      mini, track && ib(bg.off ? 'mute' : 'audio', bg.off ? 'Включить музыку' : 'Выключить музыку', bgToggle, 'bare'), fs && ib('full', 'На весь экран', () => (document.fullscreenElement ? document.exitFullscreen() : showEl.requestFullscreen()).catch(() => {}), 'bare'), ib('x', 'Закрыть показ', closeShow, 'bare')),
    h('div', { class: 'sb ' + cls + (pop ? ' pop' : '') }, body),
    h('div', { class: 'sf' }, S.preview ? h('div', { class: 'grow row' }, it.t !== 'answers' && it.t !== 'final' && btn('sm', () => { S.qid = ''; closeShow(); if (q) editQ(q.id); else if (it.t === 'break') go('admin-' + S0); else editScreen(it.t === 'sub' ? 'subs' : 'rounds', it.t === 'sub' ? it.id : S0); }, 'Настроить экран'), h('p', { class: 'mute' }, 'Нажми на текст, чтобы изменить. Очки не считаются.')) : q && !T.noAnswer && !it.ask ? h('div', { class: 'aw', role: 'group', 'aria-label': 'Кто ответил верно' }) : h('div', { class: 'grow' }, S.rest && !r.final && !last && !S.preview && btn('text sm', finish, tx('bfinish'))), h('div', { class: 'row nav' }, ib('left', 'Назад', () => step(-1), 'round', S.at === 0 && !S.rev), next)));
  drawAwards(); next.focus({ preventScroll: true });
  // вопрос плавно отъезжает вверх, освобождая место ответу; с фото и видео высота ещё не известна, там без этого
  if (before.length && !showEl.querySelector('.sb img,.sb video,.sb iframe') && !matchMedia('(prefers-reduced-motion:reduce)').matches) [...showEl.querySelectorAll('.sb>*')].forEach((e, i) => { const o = before[i], d = o && o[0] === e.className.replace(' rev', '') ? o[1] - e.getBoundingClientRect().top : 0; if (d && !e.classList.contains('ans')) e.animate([{ transform: 'translateY(' + d + 'px)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
}
const leftOf = (c) => (c.till ? Math.max(0, c.till - Date.now()) : c.left);
function drawBreak(r) {
  const ts = teams().sort((a, b) => total(b) - total(a)), c = S.clock, out = [h('div', {}, pic(r, 'art')), ed('h2', {}, live() ? r.title : r.title || 'Перерыв', (t) => patch('rounds', r.id, { title: t }, 500), 'Название'), (r.text || live()) && ed('p', { class: 'txt' }, r.text, (t) => patch('rounds', r.id, { text: t }, 500), 'Описание')];
  if (c) {
    const lab = h('p', { class: 'clock', role: 'timer' }), left = () => leftOf(c), hold = btn('', () => { if (c.till) { c.left = left(); c.till = 0; } else { c.till = Date.now() + c.left; } show(); });
    const show = () => { const s = Math.ceil(left() / 1000); lab.textContent = s ? mmss(s) : tx('bover'); lab.classList.toggle('over', !s); hold.hidden = !s; hold.textContent = tx(c.till ? 'bpause' : 'bgo'); };
    const more = btn('', () => { if (c.till) c.till = Date.now() + left() + 60000; else c.left += 60000; show(); }, tx('bmore'));
    show(); tick = setInterval(show, 200);
    out.push(lab, h('div', { class: 'row' }, hold, more));
  }
  if (ts.length && !r.final) out.push(h('ul', { class: 'mid', 'aria-label': 'Счёт команд' }, ts.map((t) => h('li', {}, h('span', { class: 'bulb', style: 'background:' + COLORS[(t.c || 0) % COLORS.length] }), t.name, h('b', {}, total(t))))));
  return out;
}
// последний экран квиза: очки набегают от нуля, потом встаёт победитель
function finalOf() {
  const ts = teams(), top = Math.max(0, ...ts.map(total)), best = ts.filter((t) => total(t) === top), head = h('h2', { role: 'status' }, tx('fcount')), list = h('ol', { class: 'fin' });
  const row = (t, n, win) => h('li', { class: win ? 'win' : null }, h('span', { class: 'bulb', style: 'background:' + COLORS[(t.c || 0) % COLORS.length] }), h('span', {}, t.name), h('b', {}, n));
  const done = () => {
    clearInterval(tick); const sorted = [...ts].sort((a, b) => total(b) - total(a)), names = best.map((t) => '«' + t.name + '»');
    head.textContent = !top ? 'Очков пока нет' : best.length > 1 ? 'Ничья: ' + names.slice(0, -1).join(', ') + ' и ' + names[names.length - 1] : 'Победили ' + names[0] + '!';
    list.replaceChildren(...sorted.map((t) => row(t, total(t), top > 0 && total(t) === top)));
  };
  if (!top || matchMedia('(prefers-reduced-motion:reduce)').matches) done();
  else {
    const rows = ts.map((t) => row(t, 0)), t0 = Date.now(), ms = 3500; list.replaceChildren(...rows);
    // все идут с одной скоростью: кто набрал меньше, останавливается раньше
    tick = setInterval(() => { const k = Math.min(1, (Date.now() - t0) / ms), now = Math.round(top * (1 - (1 - k) ** 2)); rows.forEach((r, i) => { r.lastChild.textContent = Math.min(total(ts[i]), now); }); if (k === 1) { clearInterval(tick); tick = setTimeout(done, 700); } }, 50);
  }
  return [head, list];
}
function drawAwards() {
  const box = showEl.querySelector('.aw'); if (!box || !S) return;
  const q = get('questions', S.list[S.at].id); if (!q) return;
  box.replaceChildren(...teams().map((t) => {
    const got = (t.aw || {})[q.id] || 0;
    return h('button', { type: 'button', 'aria-pressed': got ? 'true' : 'false', 'aria-label': t.name + ': ' + (got ? 'снять ' + got : 'дать ' + (q.pts || 1)), onclick: () => { const c = get('teams', t.id), had = (c.aw || {})[q.id] || 0, d = had ? -had : q.pts || 1; patch('teams', t.id, { aw: { [q.id]: had ? 0 : d }, pts: { [q.round]: Math.max(0, ((c.pts || {})[q.round] || 0) + d) } }); drawAwards(); } },
      h('span', { class: 'bulb', style: 'background:' + COLORS[(t.c || 0) % COLORS.length] }), t.name, h('b', {}, got ? '+' + got : total(t)));
  }));
}
addEventListener('keydown', (e) => {
  if (!S || showEl.hidden || e.ctrlKey || e.metaKey || e.altKey || e.target.isContentEditable || /^(VIDEO|INPUT)$/.test(e.target.tagName)) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); step(1); }
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); step(-1); }
  else if (e.key === 'Escape' && !document.fullscreenElement) { e.preventDefault(); closeShow(); } // иначе тот же Esc закроет и вернувшееся окно вопроса
});

// ---------- запуск ----------
const warn = (t) => { notice.textContent = t; notice.hidden = !t; };
async function start(saved) {
  if (saved && saved.hash && !location.hash) location.hash = saved.hash;
  route();
  const use = async (n) => { try { return await window.claude.use(n); } catch (e) { return null; } };
  const slow = setTimeout(() => warn('Данные пока не загрузились. Проверь интернет, страница продолжает пробовать.'), 10000);
  db = await use('db');
  if (!db) { clearTimeout(slow); main.replaceChildren(); return warn('Здесь нельзя загрузить сохранённый квиз. Открой страницу на claude.ai под своим аккаунтом.'); }
  use('assets').then((a) => { assets = a; storageSoon(); });
  for (const col of COLS) db.collection(col).onSnapshot((snap) => {
    const m = new Map(); snap.docs.forEach((d) => m.set(d.id, d.data())); data[col] = m;
    if (!snap.metadata.fromCache || snap.docs.length) loaded.add(col);
    if (loaded.size === COLS.length) { clearTimeout(slow); warn(''); }
    setStatus(); draw(); storageSoon();
  }, () => { clearTimeout(slow); warn('Связь с сохранёнными данными пропала. Обнови страницу.'); });
}
let stT; const storageSoon = () => { clearTimeout(stT); stT = setTimeout(() => view.tab === 'admin' && drawStorage(), 1200); };
addEventListener('hashchange', storageSoon);
new MutationObserver(() => { const b = $('#storage'); if (b && !b.childNodes.length) storageSoon(); }).observe(main, { childList: true });
addEventListener('pagehide', () => { for (const p of pend.keys()) flush(p); });
window.claude?.hot?.snapshot?.(() => ({ hash: location.hash.slice(1) }));
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
}
