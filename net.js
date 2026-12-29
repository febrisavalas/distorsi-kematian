'use strict';
/* Jalur online untuk versi hosting sendiri: pesan antar-HP lewat broker MQTT, dienkripsi dengan kunci dari kode room. */
window.NET = (() => {
  const BROKER = window.BROKER || 'wss://broker.emqx.io:8084/mqtt';
  const BEAT = 4000, GONE = 14000;
  const te = new TextEncoder(), td = new TextDecoder();
  const peer = [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('');

  async function join(name) {
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode('saksi-bisu/topic/' + name)));
    const topic = 'saksi-bisu/v1/' + [...hash.slice(0, 12)].map(b => b.toString(16).padStart(2, '0')).join('');
    const base = await crypto.subtle.importKey('raw', te.encode(name), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('saksi-bisu/v1'), iterations: 200000 }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    const others = new Map(), handlers = [], tells = [];
    let me = {}, open = true, version = 0;

    const client = mqtt.connect(BROKER, {
      clientId: 'ml-' + peer, clean: true, keepalive: 20, reconnectPeriod: 2000, connectTimeout: 10000, queueQoSZero: false,
      will: { topic: topic + '/' + peer, payload: 'bye', qos: 0, retain: false }
    });
    const snap = () => [{ peer, sameTab: true, isMe: true, kind: 'viewer', presence: me }, ...[...others.values()].map(o => o.view)];
    const fire = () => handlers.forEach(h => h({ peers: snap() }));
    const say = hi => kirim({ hi, v: version, p: me });
    const kirim = async isi => {
      if (!open || !client.connected) return;
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(isi))));
      const out = new Uint8Array(12 + body.length); out.set(iv); out.set(body, 12);
      client.publish(topic + '/' + peer, out);
    };
    client.on('message', async (t, data) => {
      const id = t.split('/').pop();
      if (id === peer || !open) return;
      if (data.length === 3) { if (others.delete(id)) fire(); return; }
      if (data.length > 20000) return;
      let m; try { m = JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, key, data.slice(12)))); } catch { return; }
      /* pesan langsung ke satu HP, dipakai untuk menyambungkan voice */
      if (m.to) { if (m.to === peer) tells.forEach(h => h(id, m.d)); return; }
      if (!m.p || typeof m.p !== 'object') return;
      if (m.hi) say(false);
      const old = others.get(id);
      if (old) { old.at = Date.now(); if (m.v <= old.v) return; }
      else if (others.size > 40) return;
      others.set(id, { at: Date.now(), v: m.v, view: { peer: id, sameTab: false, isMe: false, kind: 'viewer', presence: m.p } });
      fire();
    });
    const beat = setInterval(() => {
      say(false);
      if (!client.connected) return;
      let ch = false;
      for (const [id, o] of others) if (Date.now() - o.at > GONE) { others.delete(id); ch = true; }
      if (ch) fire();
    }, BEAT);
    const wake = () => { if (document.visibilityState !== 'visible') return; for (const o of others.values()) o.at = Date.now(); if (client.connected) say(true); else client.reconnect(); };
    document.addEventListener('visibilitychange', wake);
    const leave = async () => { if (!open) return; open = false; clearInterval(beat); document.removeEventListener('visibilitychange', wake); if (client.connected) client.publish(topic + '/' + peer, 'bye'); client.end(); };
    addEventListener('pagehide', () => { if (open && client.connected) client.publish(topic + '/' + peer, 'bye'); });
    addEventListener('pageshow', e => { if (e.persisted) wake(); });

    try {
      await new Promise((ok, no) => {
        const to = setTimeout(() => no({ code: 'upstream_error' }), 12000);
        client.on('connect', () => client.subscribe(topic + '/+', err => { if (err) return no({ code: 'upstream_error' }); clearTimeout(to); ok(); say(true); }));
        client.on('error', () => {});
      });
    } catch (e) { await leave(); throw e; }
    return {
      peers: snap, leave,
      tell: (to, d) => kirim({ to, d }), onTell: h => { tells.push(h); },
      onPeers: h => { handlers.push(h); setTimeout(fire); },
      presence: async patch => { me = { ...me, ...structuredClone(patch) }; version++; fire(); await say(false); }
    };
  }
  return { use: async n => n === 'room' ? { join } : null };
})();
