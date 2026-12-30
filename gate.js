// Вход по паролю. Вопросы, фото и видео лежат в папке data зашифрованными и открываются только здесь, в браузере.
(async () => {
  const $ = (s) => document.querySelector(s), b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const box = $('#gate'), form = $('#gateform'), err = $('#gateerr'), KEY = 'quiz-key', LOCAL = 'quiz-game';
  const keep = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const load = async (p) => { const r = await fetch(p, { cache: 'no-cache' }); if (!r.ok) throw new Error(p); return r; };
  const imp = (raw) => crypto.subtle.importKey('raw', raw, 'AES-GCM', true, ['decrypt']);
  const open = async (key, buf) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12));
  let meta, enc;
  try { meta = await (await load('data/meta.json')).json(); enc = await (await load('data/' + meta.main)).arrayBuffer(); }
  catch (e) { $('#gateform button').disabled = true; err.textContent = 'Не получилось загрузить квиз. Проверь интернет и обнови страницу.'; return; }
  const derive = async (pass) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: b64(meta.salt), iterations: meta.iter },
    await crypto.subtle.importKey('raw', new TextEncoder().encode(pass.trim().toLowerCase()), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, true, ['decrypt']);
  const go = async (key) => {
    const c = JSON.parse(new TextDecoder().decode(await open(key, enc))); // неверный пароль даёт ошибку
    form.hidden = true; let n = 0; const urls = {}, total = Object.keys(c.files).length; err.textContent = 'Загружаю фото и видео…';
    await Promise.all(Object.entries(c.files).map(async ([id, f]) => { const b = await open(key, await (await load('data/' + f.f)).arrayBuffer()); urls[id] = URL.createObjectURL(new Blob([b], { type: f.t })); err.textContent = 'Загружаю фото и видео: ' + ++n + ' из ' + total; }));
    keep.set(KEY, btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.exportKey('raw', key)))));
    run(c.docs, urls); box.remove();
  };
  const saved = keep.get(KEY);
  if (saved) { try { await go(await imp(b64(saved))); return; } catch (e) { form.hidden = false; err.textContent = e.name === 'OperationError' ? 'Введи пароль ещё раз.' : 'Не всё загрузилось. Обнови страницу.'; } }
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); const b = form.querySelector('button'); b.disabled = true; err.textContent = 'Проверяю…';
    try { await go(await derive($('#pass').value)); } catch (x) { form.hidden = false; err.textContent = x.name === 'OperationError' ? 'Пароль не подошёл.' : 'Не всё загрузилось. Проверь интернет и попробуй ещё раз.'; }
    b.disabled = false;
  });

  // Команды и ход игры живут в этом браузере, вопросы приходят с сайта
  function run(base, urls) {
    const mine = (p) => /^(teams|state)\//.test(p), docs = new Map(Object.entries(base));
    try { const l = JSON.parse(keep.get(LOCAL) || 'null'); if (l) { const texts = docs.get('state/texts'); for (const p of [...docs.keys()]) if (mine(p)) docs.delete(p); for (const p in l) docs.set(p, l[p]); if (texts) docs.set('state/texts', texts); } } catch (e) {}
    const save = () => keep.set(LOCAL, JSON.stringify(Object.fromEntries([...docs].filter(([p]) => mine(p) && p !== 'state/texts')))), subs = [];
    const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o), copy = (x) => JSON.parse(JSON.stringify(x));
    const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = isObj(b[k]) && isObj(o[k]) ? merge(o[k], b[k]) : b[k]; return o; };
    const col = (p) => p.split('/').slice(0, -1).join('/'), snap = (p) => ({ id: p.split('/').pop(), exists: docs.has(p), data: () => docs.get(p), metadata: { fromCache: false } });
    const list = (c) => ({ docs: [...docs.keys()].filter((p) => col(p) === c).map(snap), metadata: { fromCache: false } });
    const fire = (p) => { save(); subs.forEach((s) => s.c === col(p) && setTimeout(() => s.f(list(s.c)), 0)); };
    const db = {
      doc: (p) => ({ get: async () => snap(p), set: async (d) => { docs.set(p, copy(d)); fire(p); }, update: async (d) => { docs.set(p, merge(docs.get(p) || {}, copy(d))); fire(p); }, delete: async () => { docs.delete(p); fire(p); } }),
      collection: (c) => ({ onSnapshot: (f) => { subs.push({ c, f }); setTimeout(() => f(list(c)), 0); } }),
    };
    self.quizSite = { url: (id) => urls[id] || '' };
    self.claude = { use: async (n) => (n === 'db' ? db : null) };
    const s = document.createElement('script'); s.src = 'app.js?' + meta.v; document.body.append(s);
  }
})();
