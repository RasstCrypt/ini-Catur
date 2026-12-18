<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:1a120b,50:5c3d2e,100:b08968&height=190&section=header&text=Ini%20Catur&fontSize=54&fontColor=ffffff&animation=fadeIn&fontAlignY=38&desc=Putih%20jalan%20duluan.%20Jangan%20blunder.&descAlignY=60&descSize=17" width="100%"/>

<a href="https://git.io/typing-svg">
<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=19&duration=2600&pause=900&color=b08968&center=true&vCenter=true&width=640&lines=Engine+catur+ditulis+sendiri;Ada+test-nya.+Bukan+asal+jalan.;Rating+dan+ekonomi+di+dalamnya;Web+di+browser%2C+Android+di+HP" alt="Typing SVG"/>
</a>

<br/>

React
TypeScript
Vite
Tailwind CSS
Supabase
Capacitor

</div>

♟️ Ini catur. Beneran catur.
Bukan papan hiasan yang bidaknya bisa jalan ke mana aja. Aturan mainnya
ditegakkan oleh engine yang ditulis sendiri: pion nggak bisa mundur,
kuda tetap lompat bentuk L, dan langkah yang bikin rajamu tetap kena
skak ditolak mentah-mentah.

Dan engine-nya nggak cuma diklaim jalan. Ada test-nya.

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
🎮 Di dalamnya ada apa
Bagian	Isinya
♟️ Engine aturan	Gerakan legal, skak, skakmat, remis, promosi, rokade, en passant
🧪 Test engine	Aturan main diuji otomatis, bukan dicek pakai perasaan
📈 Rating & ekonomi	Sistem rating dan ekonomi pemain, juga ada test-nya
☁️ Backend Supabase	Data pemain disimpan di cloud, bukan cuma di browser
📱 Android	Dibungkus pakai Capacitor, jalan sebagai aplikasi HP
🎨 Antarmuka	React 19 + Tailwind CSS 4 + ikon Lucide
🧠 Otaknya
Bagian serunya bukan tampilannya. Engine-nya dipisah dari UI, jadi aturan
main bisa diuji tanpa membuka browser sama sekali:

src/engine/
├── rules/            # aturan gerak, skak, skakmat
│   └── rules.test.ts
└── economyRating/    # rating dan ekonomi pemain
    └── economyRating.test.ts
flowchart TD
    A[🖱️ Klik bidak] --> B[Engine menghitung<br/>semua tujuan legal]
    B --> C{Ada langkah yang bikin<br/>raja sendiri tetap skak?}
    C -->|ada| D[🗑️ Buang langkah itu]
    C -->|tidak| E[✨ Tampilkan highlight]
    D --> E
    E --> F[♟️ Langkah dijalankan]
    F --> G{Lawan punya<br/>langkah legal?}
    G -->|punya| H[🔄 Giliran berpindah]
    G -->|tidak + raja diskak| I[🏆 SKAKMAT]
    G -->|tidak + raja aman| J[🤝 REMIS]
    I --> K[📈 Rating & ekonomi diperbarui]
    J --> K
    K --> L[☁️ Tersimpan di Supabase]
Intinya di kotak tengah: setiap langkah calon disimulasikan dulu,
lalu dicek apakah raja sendiri masih dalam bahaya. Kalau iya, langkahnya
dibuang sebelum sempat kamu klik.

🛠️ Stack
<div align="center">

<img src="https://skillicons.dev/icons?i=react,ts,vite,tailwind,supabase,androidstudio,git,github&perline=8" />

</div>

Lapisan	Teknologi
Antarmuka	React 19
Bahasa	TypeScript
Build tool	Vite
Styling	Tailwind CSS 4
Ikon	Lucide React
Backend	Supabase
Android	Capacitor
Test	Node test runner lewat tsx
🚀 Jalanin sendiri
git clone https://github.com/RasstCrypt/ini-Catur.git
cd ini-Catur
npm install
npm run dev
Terus buka http://localhost:3000.

Perintah lain yang kepakai:

npm test          # uji engine aturan + rating/ekonomi
npm run lint      # cek tipe TypeScript, tanpa emit
npm run build     # build produksi
npm run preview   # lihat hasil build
🗺️ Rencana berikutnya
 🤖 Lawan komputer yang lebih pintar
 ⏰ Jam catur — biar nggak ada yang mikir 20 menit per langkah
 💾 Ekspor dan impor game format PGN
 🎨 Tema papan: kayu, hijau turnamen, gelap
 🏆 Papan peringkat publik
<div align="center">

Dibangun oleh RasstCrypt 🇮🇩
<br/>
<sub>Putih jalan duluan. Jangan blunder.</sub>

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:b08968,50:5c3d2e,100:1a120b&height=100&section=footer" width="100%"/>

</div>

