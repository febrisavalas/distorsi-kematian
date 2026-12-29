'use strict';
/* Chat dan voice untuk mode HP masing-masing (hanya versi hosting).
   Chat menumpang pada kehadiran room, jadi kiriman yang hilang terkirim ulang sendiri.
   Voice langsung antar-HP (WebRTC): tiap HP tersambung ke semua HP lain yang ikut voice.
   Saksi Kunci tidak bisa menulis atau bicara selama permainan. Pembatasnya juga berlaku di HP penerima. */
window.OBROL = (() => {
  const SIMPAN = 30, KIRIM = 8, PANJANG = 200; /* hanya 30 pesan terakhir: tantangan game ini adalah mengingat */
  const css = document.createElement('style');
  css.textContent = `
.ada-ob .w{padding-bottom:100px}.ada-ob .w:has(.cepat){padding-bottom:176px}
#ob{position:fixed;z-index:6;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));display:grid;justify-items:end;gap:8px;pointer-events:none;max-width:calc(100vw - 24px)}
body:has(.cepat) #ob{bottom:calc(76px + env(safe-area-inset-bottom))}#ob>*{pointer-events:auto}#ob[hidden],#obl[hidden],#ob [hidden],#obl [hidden]{display:none}
.obb{display:flex;gap:8px}.obb button{position:relative;width:54px;height:54px;padding:0;border-radius:50%;display:grid;place-items:center;box-shadow:0 0 0 2px #0a0f0d,0 4px 12px #000a}
.obb svg,.obv svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.obb .hidup{background:#2f7a43;color:#fff}.obb .suara{box-shadow:0 0 0 4px #6dffc8,0 4px 12px #000a}
.obb b{position:absolute;top:-5px;right:-5px;min-width:24px;height:24px;padding:0 6px;border-radius:12px;background:#c9382b;color:#fff;font-size:14px;line-height:24px}
#obt{max-width:min(300px,80vw);padding:8px 12px;border-radius:5px;background:#f3e6c2;color:var(--dark);font-size:16px;line-height:1.25;overflow-wrap:anywhere;text-align:left;min-height:0;font-weight:500;box-shadow:0 0 0 2px #0a0f0d,0 5px 14px #000b}
#ob #obs{pointer-events:none}#obs{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px}#obs span{display:flex;align-items:center;gap:6px;padding:4px 10px 4px 4px;border-radius:5px;background:#0a0f0df2;box-shadow:0 0 0 2px #6dffc8;font-size:15px;font-weight:700;--u:26px}
#obl{position:fixed;z-index:12;right:0;bottom:0;width:min(100%,460px);height:min(78dvh,640px);display:flex;flex-direction:column;background:#111916;border-radius:10px 10px 0 0;box-shadow:0 0 0 1px #ffffff24,0 -8px 40px #000c;padding:12px 14px calc(12px + env(safe-area-inset-bottom))}
#obl .bar{flex-wrap:nowrap}#obl .bar button{min-height:44px}
.obv{margin:8px 0;padding:10px 12px;border-radius:5px;background:#0a0f0d;flex:none;max-height:46%;overflow-y:auto}.obv p{margin:4px 0;font-size:15px}.obv .row{margin:6px 0}.obv .row button{display:flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:8px 6px;flex:1 1 130px;white-space:nowrap}
.obo{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.obo span{display:flex;align-items:center;gap:6px;padding:3px 9px 3px 3px;border-radius:4px;background:var(--up);font-size:15px;font-weight:700;--u:26px}.obo .suara{box-shadow:0 0 0 2px #6dffc8}.obo small{font-weight:500;color:var(--soft)}
#obp{flex:1;overflow-y:auto;overscroll-behavior:contain;margin:4px 0 10px;overflow-wrap:anywhere}.obm{display:flex;gap:9px;margin:10px 0;--u:32px}.obm p{margin:0;font-size:16px;line-height:1.3}.obm b:not(.av){font-size:14px;color:var(--lamp)}.obm.umum{padding:10px;border-radius:5px;box-shadow:0 0 0 2px #f0b13c;background:#17130b}
#obf{display:flex;gap:8px;flex:none}#obf input{flex:1}#obf button{flex:none}
#obe{position:fixed;inset:0;z-index:20;display:grid;place-items:center;padding:16px;background:#050807d9;overflow-y:auto}#obe[hidden]{display:none}#obe .kejadian{width:min(100%,420px);margin:0;animation:obe .25s ease-out}#obe button{width:100%}@keyframes obe{from{transform:scale(.85);opacity:0}to{transform:none;opacity:1}}@media(prefers-reduced-motion:reduce){#obe .kejadian{animation:none}}
@media(min-width:900px){#obl{right:16px;bottom:16px;border-radius:10px}}`;
  document.head.append(css);
  const wadah = document.createElement('div');
  wadah.innerHTML = `<div id="ob" hidden><button id="obt" hidden></button><div id="obs"></div><div class="obb"><button id="obmic"></button><button id="obc"></button></div></div>
<section id="obl" role="dialog" aria-label="Chat dan voice" hidden><div class="bar"><h2>Chat</h2><button id="obx" class="plain">Tutup</button></div><div class="obv" id="obv"></div><div id="obp" role="log" aria-live="off"></div><form id="obf"><input id="obi" maxlength="${PANJANG}" autocomplete="off" enterkeyhint="send" aria-label="Tulis pesan"><button class="go">Kirim</button></form></section><div id="oba" hidden></div><div id="obe" role="alertdialog" aria-modal="true" aria-labelledby="obej" hidden></div>`;
  document.body.append(...wadah.children);
  const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    MATI = MIC.replace('</svg>', '<path d="M4 3l16 18"/></svg>'),
    CHAT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H10l-5 4v-4H4Z"/><path d="M8 9h8M8 12h5"/></svg>';

  let R = null, pesan = [], lihat = new Set(), milik = [], belum = 0, buka = false, tt = 0;
  const ganti = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; return true; } };
  /* id Saksi Kunci selama permainan berjalan; kosong di lobi dan setelah kasus ditutup */
  const bisu = () => { const v = net?.v; return v && v.ph !== 'lobby' && v.ph !== 'akhir' ? v.juru : ''; };
  const akuBisu = () => !!net && bisu() === net.id;
  const idDari = p => typeof p.presence.pub === 'string' ? pidOf(p.presence.pub) : '';
  const orang = (id, p) => { const q = net?.v?.players.find(x => x.id === id); return { n: q?.n || cleanName(p?.n), av: q?.av ?? (p?.a >= 0 && p.a < 15 ? p.a : 0) }; };

  /* ---------- chat ---------- */
  function tambah(m, baru) {
    pesan.push(m); pesan.sort((a, b) => a.urut - b.urut); pesan = pesan.slice(-SIMPAN);
    if (m.aku) return;
    if (!buka) belum++;
    if (m.umum) return;
    if (baru && !buka) { const t = $('obt'); t.innerHTML = `<b>${esc(m.n)}</b><br>${esc(m.t)}`; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 4500); }
  }
  /* pop up event dadakan di layar semua pemain selain Saksi Kunci. Kuncinya diingat supaya tidak muncul lagi setelah halaman dimuat ulang */
  let te = 0;
  const tutupEvent = () => { clearTimeout(te); $('obe').hidden = true; };
  function popEvent(k, kunci, isi) {
    if (store('evl', undefined, 'sessionStorage') === kunci) return; store('evl', kunci, 'sessionStorage');
    const e = $('obe'); e.innerHTML = `<div class="kejadian"><p class="cap">Event dadakan</p>${gambarKejadian(k)}<h2 id="obej">${KEJADIAN[k][0]}</h2><blockquote>${esc(isi)}</blockquote><button class="go">Mengerti</button></div>`;
    e.hidden = false; e.querySelector('button').onclick = tutupEvent; e.querySelector('button').focus({ preventScroll: true }); clearTimeout(te); te = setTimeout(tutupEvent, 15000); getar();
  }
  let awal = 0;
  function terima() {
    const N = net, v = N?.v; if (!v) return;
    for (const p of N.room.peers()) {
      const id = idDari(p), c = p.presence.c; if (p.sameTab || !id || !Array.isArray(c)) continue;
      for (const m of c.slice(-KIRIM)) {
        if (!Array.isArray(m) || !Number.isFinite(m[0])) continue;
        const k = id + ':' + m[0]; if (lihat.has(k)) continue;
        const umum = m[1] === 0;
        if (umum) { if (bisu() !== id || !Object.hasOwn(KEJADIAN, m[2])) continue; }
        else if (typeof m[1] !== 'string' || !m[1].trim() || bisu() === id) continue;
        lihat.add(k); const o = orang(id, p.presence);
        const x = Array.isArray(m[3]) ? m[3].filter(i => v.hands[i]) : [];
        tambah({ urut: Date.now() < awal ? m[0] : Date.now(), ...o, umum, t: umum ? KEJADIAN[m[2]][0] + '. ' + kalimat(v, m[2], x) : m[1].slice(0, PANJANG) }, Date.now() >= awal);
        if (umum) popEvent(m[2], k, kalimat(v, m[2], x));
      }
    }
  }
  function siarkan(isi) { milik.push([Math.max(Date.now(), (milik.at(-1)?.[0] || 0) + 1), ...isi]); milik = milik.slice(-KIRIM); net.room.presence({ c: milik }).catch(() => {}); }
  function kirim(t) {
    t = t.trim().slice(0, PANJANG); if (!t || !net?.v || akuBisu()) return false;
    siarkan([t]); tambah({ urut: Date.now(), ...orang(net.id), aku: 1, t }); segar(); return true;
  }
  /* dipanggil saat Saksi Kunci menekan tombol di kartu kejadian: ia tidak bisa bicara, jadi pengumumannya dikirim ke semua */
  function umumkan([k, x, st]) {
    if (!R || st === 4 || !akuBisu()) return; const l = Array.isArray(x) && k === 'bencana' ? x : [];
    siarkan([0, k, l]); tambah({ urut: Date.now(), ...orang(net.id), aku: 1, umum: 1, t: KEJADIAN[k][0] + '. ' + kalimat(net.v, k, l) }); segar();
  }

  /* ---------- voice ---------- */
  const b64s = u => btoa(String.fromCharCode(...new Uint8Array(u)));
  /* STUN mencari jalan langsung. Open Relay (metered.ca) adalah relai umum gratis, dipakai kalau jaringan menolak jalan langsung */
  async function ice() {
    const I = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }]; if (window.TANPA_RELAI) return [];
    try {
      const username = String((Date.now() / 1000 | 0) + 86400), e = new TextEncoder(), h = 'staticauth.openrelay.metered.ca';
      const k = await crypto.subtle.importKey('raw', e.encode('openrelayprojectsecret'), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
      I.push({ urls: [`turn:${h}:80`, `turn:${h}:443`, `turn:${h}:443?transport=tcp`], username, credential: b64s(await crypto.subtle.sign('HMAC', k, e.encode(username))) });
    } catch {}
    return I;
  }
  const V = { on: false, sibuk: false, sid: '', trk: null, diam: false, pesan: '', ice: [], L: new Map(), ctx: null, an: null, suara: 0, kunci: null };
  const irit = s => s.replace(/useinbandfec=1/g, 'useinbandfec=1;usedtx=1;maxaveragebitrate=24000');
  const akuPeer = () => R.peers().find(p => p.isMe)?.peer || '';
  const buang = L => { const pc = L.pc; L.pc = null; if (pc) { pc.onconnectionstatechange = pc.ontrack = null; pc.close(); } L.el?.remove(); L.el = null; L.st = 'tunggu'; };
  function pcBaru(L) {
    buang(L); const pc = L.pc = new RTCPeerConnection({ iceServers: V.ice, bundlePolicy: 'max-bundle' });
    pc.ontrack = e => { L.rx = e.receiver; const a = L.el = document.createElement('audio'); a.autoplay = true; a.playsInline = true; a.srcObject = new MediaStream([e.track]); $('oba').append(a); a.play().catch(() => {}); atur(); };
    pc.onconnectionstatechange = () => {
      if (L.pc !== pc) return;
      if (pc.connectionState === 'connected') { L.st = 'ok'; L.n = 0; }
      else if (pc.connectionState === 'failed') { L.st = 'tunggu'; L.nanti = Date.now() + 1000; }
      segar();
    };
    return pc;
  }
  const kumpul = (pc, ms) => pc.iceGatheringState === 'complete' ? 0 : new Promise(ok => { const t = setTimeout(ok, ms); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
  async function tawar(L) {
    L.n = (L.n || 0) + 1; L.ke = (L.ke || 0) + 1; const ke = L.ke; L.nanti = Date.now() + (L.n < 4 ? 14000 : 40000);
    const pc = pcBaru(L), tr = pc.addTransceiver('audio', { direction: 'sendrecv' });
    if (V.trk) await tr.sender.replaceTrack(V.trk);
    await pc.setLocalDescription(await pc.createOffer()); await kumpul(pc, L.n < 2 ? 3000 : 7000);
    if (L.pc === pc) R.tell(L.peer, { k: 'o', s: V.sid, r: L.sid, ke, sdp: pc.localDescription.sdp });
  }
  async function dengar(dari, m, ulang = 0) {
    if (!V.on || !m || m.r !== V.sid || typeof m.sdp !== 'string') return;
    const L = V.L.get(dari);
    if (!L || L.sid !== m.s) { if (ulang < 4) setTimeout(() => { sinkron(); dengar(dari, m, ulang + 1); }, 500); return; }
    if (m.k === 'a') { if (m.ke === L.ke && L.pc?.signalingState === 'have-local-offer') await L.pc.setRemoteDescription({ type: 'answer', sdp: irit(m.sdp) }); return; }
    if (m.k !== 'o' || akuPeer() < dari) return;
    const pc = pcBaru(L); await pc.setRemoteDescription({ type: 'offer', sdp: irit(m.sdp) });
    const tr = pc.getTransceivers()[0]; tr.direction = 'sendrecv'; if (V.trk) await tr.sender.replaceTrack(V.trk);
    await pc.setLocalDescription(await pc.createAnswer()); await kumpul(pc, 3000);
    if (L.pc === pc) R.tell(dari, { k: 'a', s: V.sid, r: m.s, ke: m.ke, sdp: pc.localDescription.sdp });
  }
  /* satu sambungan per orang yang ikut voice. Yang id-nya lebih kecil menawarkan duluan, jadi tidak pernah bertabrakan */
  function sinkron() {
    if (!V.on || !R) return; const aku = akuPeer(), kini = Date.now(), ada = new Map(R.peers().filter(p => !p.sameTab).map(p => [p.peer, p]));
    for (const [id, p] of ada) {
      const vo = p.presence.vo, L = V.L.get(id); if (L && L.sid !== vo) { buang(L); V.L.delete(id); }
      if (typeof vo === 'string' && vo && !V.L.has(id) && V.L.size < 20) V.L.set(id, { peer: id, sid: vo, st: 'tunggu', nanti: 0, mulai: kini });
      const B = V.L.get(id); if (B) { B.pid = idDari(p); B.p = p.presence; }
    }
    for (const [id, L] of V.L) {
      if (!ada.has(id)) { if (L.pc?.connectionState !== 'connected') { buang(L); V.L.delete(id); } continue; }
      if (L.st !== 'ok' && aku < id && kini >= L.nanti) tawar(L).catch(e => console.warn('voice', e));
    }
    atur();
  }
  /* pembungkam: mikrofon Saksi Kunci mati di HP-nya, dan suaranya juga dimatikan di HP lain */
  function atur() {
    if (V.trk) V.trk.enabled = !V.diam && !akuBisu();
    const b = bisu(); for (const L of V.L.values()) if (L.el) L.el.muted = !!b && L.pid === b;
  }
  async function mikrofon() {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }), t = s.getAudioTracks()[0];
      if (!V.on) { t.stop(); return; }
      V.trk = t; V.pesan = ''; t.onended = () => { if (V.trk === t) { V.trk = null; V.pesan = 'Mikrofon terputus. Ketuk tombol mikrofon untuk menyalakannya lagi.'; umumMic(); segar(); } };
      try { V.ctx?.close(); V.ctx = new AudioContext(); V.an = V.ctx.createAnalyser(); V.an.fftSize = 512; V.ctx.createMediaStreamSource(s).connect(V.an); } catch { V.an = null; }
      for (const L of V.L.values()) L.pc?.getTransceivers()[0]?.sender.replaceTrack(t).catch(() => {});
    } catch (e) {
      V.trk = null; V.pesan = e?.name === 'NotAllowedError' ? 'Izin mikrofon ditolak, jadi kamu hanya bisa mendengar. Izinkan mikrofon untuk situs ini di setelan browser, lalu ketuk tombol mikrofon.' : 'Mikrofon tidak bisa dipakai, jadi kamu hanya bisa mendengar.';
    }
    atur();
  }
  const umumMic = () => R?.presence({ vo: V.on ? V.sid : '', mu: !V.trk || V.diam ? 1 : 0 }).catch(() => {});
  const nyala = async () => { try { if (V.on && document.visibilityState === 'visible') V.kunci = await navigator.wakeLock?.request('screen'); } catch {} };
  async function masuk() {
    if (V.on || V.sibuk) return; if (!window.RTCPeerConnection || !navigator.mediaDevices || !R?.tell) { V.pesan = 'Browser ini tidak mendukung voice.'; return segar(); }
    const r = R; V.sibuk = true; V.on = true; V.diam = false; V.pesan = ''; V.sid = b64s(crypto.getRandomValues(new Uint8Array(6))); segar();
    V.ice = await ice(); await mikrofon(); V.sibuk = false;
    if (R !== r || !V.on) return; await umumMic(); nyala(); sinkron(); segar();
  }
  function keluar() {
    if (!V.on) return; V.on = false; V.sibuk = false; for (const L of V.L.values()) buang(L); V.L.clear();
    V.trk?.stop(); V.trk = null; V.ctx?.close().catch(() => {}); V.ctx = V.an = null; V.suara = 0; V.pesan = ''; V.kunci?.release().catch(() => {}); V.kunci = null; if (net?.room === R) umumMic(); segar();
  }
  async function tekanMic() {
    if (!V.on) { bukaLembar(true); return masuk(); }
    if (V.sibuk) return; if (akuBisu()) return bukaLembar(true);
    if (!V.trk) { await mikrofon(); V.diam = false; } else V.diam = !V.diam;
    atur(); umumMic(); segar();
  }

  /* ---------- tampilan ---------- */
  function bukaLembar(b) { buka = b; $('obl').hidden = !b; if (b) { belum = 0; $('obt').hidden = true; pas(); } segar(); if (b) $('obp').scrollTop = 1e9; }
  /* papan ketik HP menutupi bagian bawah layar, jadi lembarnya ikut naik */
  function pas() { const w = window.visualViewport, l = $('obl'); if (!w || !buka) return; const k = Math.max(0, innerHeight - w.height - w.offsetTop); l.style.bottom = k > 60 ? k + 'px' : ''; l.style.height = k > 60 ? Math.min(w.height - 8, 640) + 'px' : ''; $('obp').scrollTop = 1e9; }
  function segar() {
    const N = net, r = N?.room && ui.scr === 'online' ? N.room : null;
    if (N?.room !== R && (!N?.room || N.room.tell)) {
      keluar(); R = N?.room || null; pesan = []; lihat = new Set(); milik = []; belum = 0; buka = false; $('obl').hidden = $('obt').hidden = true; awal = Date.now() + 5000;
      if (R) { const q = R; q.onPeers(() => { if (R === q) { sinkron(); segar(); } }); q.onTell((d, m) => { if (R === q) dengar(d, m).catch(e => console.warn('voice', e)); }); }
    }
    const tampil = !!r && r === R && !!N.v; $('ob').hidden = !tampil || buka; document.body.classList.toggle('ada-ob', tampil);
    if (!tampil) { tutupEvent(); if (buka) { buka = false; $('obl').hidden = true; } return; }
    terima(); atur(); const kunci = akuBisu(), hidup = V.on && V.trk && !V.diam && !kunci;
    ganti($('obmic'), hidup ? MIC : MATI); $('obmic').className = hidup ? 'hidup' + (V.suara ? ' suara' : '') : '';
    $('obmic').setAttribute('aria-label', !V.on ? 'Gabung voice' : kunci ? 'Mikrofon dikunci untuk Saksi Kunci' : hidup ? 'Matikan mikrofon' : 'Nyalakan mikrofon');
    ganti($('obc'), CHAT + (belum ? `<b>${belum > 9 ? '9+' : belum}</b>` : '')); $('obc').setAttribute('aria-label', belum ? `Buka chat, ${belum} pesan baru` : 'Buka chat');
    bicara(); if (!buka) return;
    const O = [...V.L.values()], ikut = R.peers().filter(p => !p.sameTab && p.presence.vo).length, chip = (o, x, s) => `<span class="${s ? 'suara' : ''}">${avaKe(o.av)}${esc(o.n)}${x ? `<small>${x}</small>` : ''}</span>`;
    ganti($('obv'), (kunci ? '<p><b>Kamu Saksi Kunci.</b> Chat dan mikrofonmu terkunci sampai kasus ditutup. Kamu tetap bisa membaca dan mendengar.</p>' : '') + (V.on ? `${O.some(L => L.st !== 'ok' && Date.now() - L.mulai > 45000) ? '<p class="soft">Yang belum tersambung terus dicoba. Kalau tetap gagal, coba ganti dari data seluler ke Wi-Fi atau sebaliknya.</p>' : ''}${V.pesan ? `<p class="err">${V.pesan}</p>` : ''}<div class="row">${kunci ? '' : `<button data-o="mic">${hidup ? MIC + 'Matikan mic' : MATI + 'Nyalakan mic'}</button>`}<button data-o="keluar">Keluar voice</button></div><div class="obo">${chip(orang(N.id), kunci ? 'dikunci' : !V.trk ? 'mendengar' : V.diam ? 'mic mati' : 'kamu', hidup && V.suara)}${O.map(L => chip(orang(L.pid, L.p), L.st !== 'ok' ? (Date.now() - L.mulai > 45000 ? 'belum tersambung' : 'menyambung…') : L.pid === bisu() ? 'dikunci' : L.p.mu ? 'mic mati' : '', L.suara)).join('')}</div>`
      : `<div class="row"><button class="go" data-o="masuk">${MIC}Gabung voice${ikut ? ` (${ikut} orang)` : ''}</button></div>${V.pesan ? `<p class="err">${V.pesan}</p>` : '<p class="soft">Untuk yang bermain dari tempat berbeda. Kalau satu ruangan, tidak perlu, karena suaranya bisa bergema.</p>'}`));
    if (ganti($('obp'), pesan.length ? pesan.map(m => `<div class="obm ${m.umum ? 'umum' : ''}">${avaKe(m.av)}<div><b>${m.umum ? 'Pengumuman Saksi Kunci' : esc(m.n)}</b><p>${esc(m.t)}</p></div></div>`).join('') : '<p class="soft">Belum ada pesan. Semua orang di room bisa membaca chat ini.</p>')) $('obp').scrollTop = 1e9;
    $('obi').disabled = $('obf').lastChild.disabled = kunci; $('obi').placeholder = kunci ? 'Saksi Kunci tidak bisa bicara' : 'Tulis pesan';
  }
  function bicara() { const l = [...V.L.values()].filter(L => L.suara); ganti($('obs'), l.slice(0, 4).map(L => { const o = orang(L.pid, L.p); return `<span>${avaKe(o.av)}${esc(o.n)}</span>`; }).join('')); }
  const contoh = new Uint8Array(512);
  setInterval(() => {
    if (!V.on) return; const kini = Date.now(); let ubah = false;
    for (const L of V.L.values()) {
      const s = L.st === 'ok' && !L.el?.muted && L.rx?.getSynchronizationSources?.()[0]; if (s && kini - (performance.timeOrigin + s.timestamp) < 1500 && s.audioLevel > .015) L.akhir = kini;
      const b = kini - (L.akhir || 0) < 700; if (b !== !!L.suara) { L.suara = b; ubah = true; }
    }
    if (V.an) { V.an.getByteTimeDomainData(contoh); let m = 0; for (const x of contoh) m = Math.max(m, Math.abs(x - 128)); if (m > 6) V.akhir = kini; }
    const b = kini - (V.akhir || 0) < 700 ? 1 : 0; if (b !== V.suara) { V.suara = b; ubah = true; }
    if (ubah) segar();
  }, 200);
  setInterval(() => { sinkron(); segar(); }, 1000);
  document.addEventListener('visibilitychange', nyala);
  /* browser bisa menahan suara sampai layar disentuh */
  document.addEventListener('pointerdown', () => { for (const L of V.L.values()) if (L.el?.paused) L.el.play().catch(() => {}); if (V.ctx?.state === 'suspended') V.ctx.resume().catch(() => {}); }, true);
  window.visualViewport?.addEventListener('resize', pas); window.visualViewport?.addEventListener('scroll', pas);
  addEventListener('keydown', e => { if (e.key === 'Escape' && buka) bukaLembar(false); });
  $('obmic').onclick = tekanMic; $('obc').onclick = $('obt').onclick = () => bukaLembar(true); $('obx').onclick = () => bukaLembar(false);
  $('obv').onclick = e => { const a = e.target.closest('[data-o]')?.dataset.o; if (a) ({ masuk, keluar, mic: tekanMic })[a](); };
  $('obf').onsubmit = e => { e.preventDefault(); if (kirim($('obi').value)) $('obi').value = ''; $('obi').focus(); };
  return { segar, umumkan };
})();
