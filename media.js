// Подготовка файлов в браузере: фото уменьшаем, музыку режем в MP3, видео приводим к MP4.
const Media = (() => {
  const MB = 1024 * 1024, LIMIT = 32 * MB;
  const fail = (text) => Object.assign(new Error(text), { human: true });
  const kindOf = (f) => {
    const t = f.type || '', n = (f.name || '').toLowerCase();
    if (t.startsWith('image/') || /\.(jpe?g|png|webp|gif|heic|heif)$/.test(n)) return 'image';
    if (t.startsWith('audio/') || /\.(mp3|m4a|wav|ogg|aac|flac|opus)$/.test(n)) return 'audio';
    if (t.startsWith('video/') || /\.(mp4|mov|webm|m4v|mkv)$/.test(n)) return 'video';
    return '';
  };

  async function image(file) {
    if (file.type === 'image/gif' && file.size < LIMIT) return file;
    let src;
    try { src = await createImageBitmap(file); } catch (e) {
      const url = URL.createObjectURL(file);
      try { src = new Image(); src.src = url; await src.decode(); } catch (e2) {
        throw fail('Не получилось открыть это фото. Сохрани его как JPG или PNG и попробуй ещё раз.');
      } finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
    }
    const w = src.width, h = src.height, k = Math.min(1, 1920 / Math.max(w, h));
    if (k === 1 && file.size < 1.5 * MB && /^image\/(jpeg|png|webp)$/.test(file.type)) return file;
    const c = document.createElement('canvas');
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(src, 0, 0, c.width, c.height);
    const out = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.86));
    if (!out) throw fail('Не получилось обработать фото. Попробуй другое.');
    return out;
  }

  async function audio(file, start, end, onProgress) {
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC();
    let buf;
    try { buf = await ctx.decodeAudioData(await file.arrayBuffer()); } catch (e) {
      throw fail('Не получилось прочитать музыку. Подойдут MP3, M4A или WAV.');
    } finally { ctx.close(); }
    end = Math.min(end || buf.duration, buf.duration);
    start = Math.min(start || 0, Math.max(0, end - 0.5));
    const len = end - start, rate = 44100;
    const off = new OfflineAudioContext(2, Math.ceil(len * rate), rate);
    const src = off.createBufferSource(), g = off.createGain();
    src.buffer = buf; src.connect(g); g.connect(off.destination);
    g.gain.setValueAtTime(1, Math.max(0, len - 0.4)); g.gain.linearRampToValueAtTime(0, len);
    src.start(0, start, len);
    const pcm = await off.startRendering();
    const toInt = (f) => { const o = new Int16Array(f.length); for (let i = 0; i < f.length; i++) { const s = Math.max(-1, Math.min(1, f[i])); o[i] = s < 0 ? s * 32768 : s * 32767; } return o; };
    const l = toInt(pcm.getChannelData(0)), r = toInt(pcm.getChannelData(1));
    const enc = new lamejs.Mp3Encoder(2, rate, 128), out = [];
    for (let i = 0, n = 0; i < l.length; i += 1152, n++) {
      const b = enc.encodeBuffer(l.subarray(i, i + 1152), r.subarray(i, i + 1152));
      if (b.length) out.push(new Uint8Array(b));
      if (n % 150 === 0) { onProgress && onProgress(i / l.length); await new Promise((q) => setTimeout(q)); }
    }
    const tail = enc.flush(); if (tail.length) out.push(new Uint8Array(tail));
    return { blob: new Blob(out, { type: 'audio/mpeg' }), dur: len };
  }

  async function video(file, start, end, onProgress) {
    let M, input, track, dur, codec = '';
    const plain = /^video\/(mp4|webm)$/.test(file.type);
    try {
      M = await import(new URL('vendor/mediabunny.min.js', document.baseURI));
      input = new M.Input({ source: new M.BlobSource(file), formats: M.ALL_FORMATS });
      track = await input.getPrimaryVideoTrack();
      dur = await input.computeDuration();
      codec = track ? track.codec : '';
    } catch (e) { track = null; }
    const cut = track && ((start || 0) > 0.05 || (end && end < dur - 0.05));
    if (plain && !cut && file.size < LIMIT && (!track || /^(avc|vp8|vp9)$/.test(codec))) return file;
    if (!track) throw fail('Не получилось прочитать видео. Подойдут MP4, MOV или WebM.');
    const s = start || 0, e = Math.min(end || dur, dur), len = Math.max(0.5, e - s);
    const bitrate = Math.min(3.5e6, Math.floor((26 * MB * 8) / len) - 140000);
    if (bitrate < 350000) throw fail('Видео слишком длинное. Обрежь его до 7 минут или короче.');
    const w = track.displayWidth, h = track.displayHeight, k = Math.min(1, 1280 / Math.max(w, h));
    const even = (n) => Math.max(2, Math.round(n / 2) * 2);
    const light = codec === 'avc' && Math.max(w, h) <= 1920 && file.size * (len / dur) < 24 * MB; // уже подходит: не пережимаем
    const output = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() });
    let conv;
    try {
      conv = await M.Conversion.init({ input, output, tracks: 'primary', showWarnings: false, trim: { start: s, end: e },
        video: light ? {} : { codec: 'avc', width: even(w * k), height: even(h * k), fit: 'contain', bitrate, forceTranscode: true } });
    } catch (err) { conv = null; }
    if (!conv || !conv.isValid || conv.discardedTracks.some((d) => d.track.type === 'video'))
      throw fail('Этот браузер не умеет сжимать такое видео. Попробуй через Chrome на компьютере или загрузи MP4 до 32 МБ.');
    const mute = conv.discardedTracks.some((d) => d.track.type === 'audio');
    if (mute) throw fail('Браузер не смог сохранить звук этого видео. Попробуй через Chrome или Safari на другом устройстве.');
    conv.onProgress = (p) => onProgress && onProgress(p);
    await conv.execute();
    const blob = new Blob([output.target.buffer], { type: 'video/mp4' });
    if (blob.size >= LIMIT) throw fail('Видео получилось больше 32 МБ. Сделай отрывок короче.');
    return blob;
  }
  return { kindOf, image, audio, video, fail };
})();
