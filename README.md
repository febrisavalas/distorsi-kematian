# DISTORSI KEMATIAN

Game pesta deduksi pembunuhan berbahasa Indonesia untuk 4 sampai 15 pemain, dimainkan di browser tanpa akun.

- **Satu HP:** satu HP dioper bergantian.
- **HP masing-masing:** satu orang membuat room, yang lain bergabung lewat tautan undangan. Di dalam room ada chat dan voice.

Main di: https://febrisavalas.github.io/distorsi-kematian/

## Berkas

- `index.html`: tampilan dan aturan game
- `cards.js`: gambar kartu
- `net.js`: sambungan antar-HP lewat broker MQTT publik `broker.emqx.io`, terenkripsi dengan kunci dari kode room
- `obrol.js`: chat dan voice. Suara dikirim langsung antar-HP (WebRTC), dan lewat relai umum [Open Relay](https://www.metered.ca/tools/openrelay/) kalau jaringan tidak mengizinkan jalan langsung
- `mqtt.min.js`: pustaka [MQTT.js](https://github.com/mqttjs/MQTT.js) (lisensi MIT)

Kredit gambar tercantum di halaman depan game.
