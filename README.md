<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:1a120b,50:5c3d2e,100:b08968&height=190&section=header&text=Ini%20Catur&fontSize=54&fontColor=ffffff&animation=fadeIn&fontAlignY=38&desc=Putih%20jalan%20duluan.%20Jangan%20blunder.&descAlignY=60&descSize=17" width="100%"/>

<a href="https://git.io/typing-svg">
<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=19&duration=2600&pause=900&color=b08968&center=true&vCenter=true&width=620&lines=Main+berdua%2C+satu+layar;Gerakan+ilegal%3F+Ditolak.;Skakmat+terdeteksi+otomatis;Tanpa+library.+Aturannya+ditulis+sendiri." alt="Typing SVG"/>
</a>

<br/>

[Live Demo](https://rasstcrypt.github.io/ini-catur/)
JavaScript
HTML5
CSS3

</div>

♟️ Ini catur. Beneran catur.
Bukan papan hiasan yang bidaknya bisa jalan ke mana aja. Di sini aturan
mainnya ditegakkan: pion nggak bisa mundur, kuda tetap lompat bentuk L,
dan langkah yang bikin rajamu tetap kena skak ditolak mentah-mentah.

Dua pemain, satu layar, gantian jalan. Kayak main di warung kopi,
cuma papannya nggak bisa dibanting pas kalah.

    a   b   c   d   e   f   g   h
  ┌───┬───┬───┬───┬───┬───┬───┬───┐
8 │ ♜ │ ♞ │ ♝ │ ♛ │ ♚ │ ♝ │ ♞ │ ♜ │
  ├───┼───┼───┼───┼───┼───┼───┼───┤
7 │ ♟ │ ♟ │ ♟ │ ♟ │ ♟ │ ♟ │ ♟ │ ♟ │
  ├───┼───┼───┼───┼───┼───┼───┼───┤
6 │   │   │   │   │   │   │   │   │
  ├───┼───┼───┼───┼───┼───┼───┼───┤
5 │   │   │   │   │   │   │   │   │
  ├───┼───┼───┼───┼───┼───┼───┼───┤
4 │   │   │   │ ♙ │   │   │   │   │
  ├───┼───┼───┼───┼───┼───┼───┼───┤
3 │   │   │   │   │   │   │   │   │
  ├───┼───┼───┼───┼───┼───┼───┼───┤
2 │ ♙ │ ♙ │ ♙ │   │ ♙ │ ♙ │ ♙ │ ♙ │
  ├───┼───┼───┼───┼───┼───┼───┼───┤
1 │ ♖ │ ♘ │ ♗ │ ♕ │ ♔ │ ♗ │ ♘ │ ♖ │
  └───┴───┴───┴───┴───┴───┴───┴───┘
              1. e4 — klasik.
🎮 Yang bisa dilakukan
Fitur	Keterangan
🎯 Highlight langkah	Klik bidak, kotak tujuan yang sah langsung menyala
✅ Validasi legal	Langkah ilegal nggak akan pernah kejadian
⚔️ Skak & skakmat	Terdeteksi otomatis, permainan berhenti sendiri
🤝 Remis	Stalemate dikenali sebagai seri, bukan error
👑 Promosi pion	Sampai ujung? Naik jadi menteri, benteng, gajah, atau kuda
🏰 Rokade	Dua sisi, dengan syarat standarnya
👻 En passant	Tangkapan pion paling drama, didukung
📜 Riwayat langkah	Semua langkah tercatat, buat bahan debat
↩️ Undo	Salah jalan? Mundur selangkah, pura-pura nggak terjadi
🔄 Balik papan	Main dari sisi hitam
📱 Responsif	Enak di HP, enak di desktop
🕹️ Cara main
1. Putih jalan duluan. Klik bidakmu.
2. Kotak yang menyala = tujuan yang sah. Klik salah satu.
3. Giliran pindah ke hitam. Ulangi.
4. Skakmat atau remis, game selesai sendiri.
Tombolnya cuma tiga: Baru buat mulai ulang, Undo buat mundur,
Balik buat muter papan. Nggak ada menu berlapis-lapis.

🧠 Di balik papan
Bagian serunya bukan tampilannya, tapi otaknya. Semua ditulis sendiri,
tanpa library catur:

flowchart TD
    A[🖱️ Klik bidak] --> B[Hitung semua tujuan<br/>dari aturan gerak bidak]
    B --> C{Ada langkah yang bikin<br/>raja sendiri tetap skak?}
    C -->|ada| D[🗑️ Buang langkah itu]
    C -->|tidak| E[✨ Tampilkan highlight]
    D --> E
    E --> F[♟️ Langkah dijalankan]
    F --> G{Lawan punya<br/>langkah legal?}
    G -->|punya| H[🔄 Giliran berpindah]
    G -->|tidak + raja diskak| I[🏆 SKAKMAT]
    G -->|tidak + raja aman| J[🤝 REMIS]
Intinya di kotak tengah itu: setiap langkah calon disimulasikan dulu,
lalu dicek apakah raja sendiri masih dalam bahaya. Kalau iya, langkahnya
dibuang sebelum sempat kamu klik. Itu yang bikin game ini catur beneran,
bukan sekadar bidak geser-geseran.

🛠️ Stack
<div align="center">

<img src="https://skillicons.dev/icons?i=html,css,js,git,github,vscode&perline=6" />

</div>

Vanilla semua. Tanpa framework, tanpa build step, tanpa node_modules
seukuran 300 MB buat main catur.

🚀 Jalanin sendiri
git clone https://github.com/RasstCrypt/ini-catur.git
cd ini-catur
Buka index.html, selesai. Atau kalau mau pakai server lokal:

npx serve .
ini-catur/
├── index.html   # papan dan struktur halaman
├── style.css    # warna kayu, highlight, tampilan bidak
├── script.js    # otaknya: aturan gerak, skak, promosi, riwayat
└── README.md
🗺️ Rencana berikutnya
 🤖 Lawan komputer — AI minimax sederhana, biar bisa main sendiri
 ⏰ Jam catur — biar nggak ada yang mikir 20 menit per langkah
 💾 Simpan & muat game format FEN/PGN
 🎨 Tema papan: kayu, hijau turnamen, gelap
 🌐 Main online berdua dari HP masing-masing
<div align="center">

Dibangun oleh RasstCrypt 🇮🇩
<br/>
<sub>Putih jalan duluan. Jangan blunder.</sub>

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:b08968,50:5c3d2e,100:1a120b&height=100&section=footer" width="100%"/>

</div>

