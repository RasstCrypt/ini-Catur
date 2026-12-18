<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:1a120b,50:5c3d2e,100:b08968&height=190&section=header&text=Ini%20Catur&fontSize=54&fontColor=ffffff&animation=fadeIn&fontAlignY=38&desc=Putih%20jalan%20duluan.%20Jangan%20blunder.&descAlignY=60&descSize=17" width="100%"/>

<a href="https://git.io/typing-svg">
  <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=19&duration=2600&pause=900&color=b08968&center=true&vCenter=true&width=640&lines=Engine+catur+ditulis+sendiri;Ada+test-nya.+Bukan+asal+jalan.;Rating+ELO+%2B+koin+buat+taruhan;Web+di+browser%2C+Android+di+HP" alt="Typing SVG"/>
</a>

<br/>

![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Capacitor](https://img.shields.io/badge/Capacitor-119EFF?style=for-the-badge&logo=capacitor&logoColor=white)
[![Download APK](https://img.shields.io/badge/⬇%20Download_APK-v1.0_debug-3DDC84?style=for-the-badge&logo=android&logoColor=white)](https://github.com/RasstCrypt/ini-Catur/releases/tag/v.1.0)

</div>

---

## ♟️ Ini catur. Beneran catur.

Bukan papan hiasan yang bidaknya bisa jalan ke mana aja. Aturan mainnya
ditegakkan oleh engine yang ditulis sendiri: pion nggak bisa mundur,
kuda tetap lompat bentuk L, dan langkah yang bikin rajamu tetap kena
skak **ditolak mentah-mentah**.

Dan engine-nya nggak cuma diklaim jalan. Ada test-nya.

```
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
```

## 🎮 Di dalamnya ada apa

| Bagian | Isinya |
|---|---|
| ♟️ **Engine aturan** | Gerakan legal, skak, skakmat, remis, promosi, rokade, en passant |
| 🧪 **Test engine** | Aturan main diuji otomatis, bukan dicek pakai perasaan |
| 📈 **Rating ELO** | Menang lawan kuat naik banyak, kalah dari yang lemah turun banyak |
| 🪙 **Ekonomi koin** | Koin buat taruhan antar pemain dan belanja kosmetik, ada test-nya |
| ☁️ **Backend Supabase** | Data pemain disimpan di cloud, bukan cuma di browser |
| 📱 **Android** | APK debug sudah jadi lewat Capacitor, lagi tahap pengujian |
| 🎨 **Antarmuka** | React 19 + Tailwind CSS 4 + ikon Lucide |

## 🧠 Otaknya

Bagian serunya bukan tampilannya. Engine-nya dipisah dari UI, jadi aturan
main bisa diuji tanpa membuka browser sama sekali:

```
src/engine/
├── rules/            # aturan gerak, skak, skakmat
│   └── rules.test.ts
└── economyRating/    # rating dan ekonomi pemain
    └── economyRating.test.ts
```

```mermaid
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
```

Intinya di kotak tengah: setiap langkah calon **disimulasikan dulu**,
lalu dicek apakah raja sendiri masih dalam bahaya. Kalau iya, langkahnya
dibuang sebelum sempat kamu klik.

## 📈 Rating ELO, 🪙 koin buat taruhan

Dua sistem jalan barengan tiap pertandingan selesai, dan dua-duanya
diuji di `economyRating.test.ts`.

**Rating** pakai ELO. Ngalahin pemain yang ratingnya jauh di atasmu
naiknya gede. Kalah dari yang jauh di bawahmu turunnya juga gede.
Rating itu cerminan skill, nggak bisa dibeli.

**Koin** itu mata uang di dalam game, dipakai buat dua hal:

- 🎲 **Taruhan antar pemain** — sebelum main, dua-duanya pasang koin.
  Yang menang ambil potnya. Kalah ya koinmu pindah ke lawan.
- 🛍️ **Belanja kosmetik** — tema, set bidak, dan papan. Murni tampilan,
  nggak ada yang bikin bidakmu jalan lebih jauh.

```mermaid
flowchart LR
    A[🎮 Grinding main] --> D[🪙 Saldo koin]
    B[📺 Nonton ads<br/><i>rencana</i>] -.-> D
    D --> E[🎲 Taruhan lawan pemain]
    E -->|menang| D
    E -->|kalah| F[👤 Koin pindah ke lawan]
    D --> G[🛍️ Tema · bidak · papan]
```

Yang sengaja dibikin beda: **koin nggak dijual bebas.** Sumber utamanya
grinding main, nanti ditambah rewarded ads buat yang mau nambah koin
tanpa taruhan. Topup pun cuma paket kecil, sedikit koin plus papan,
bukan jalan pintas buat jadi kaya koin.

Jadi saldo koin seseorang itu nunjukin jam terbangnya, bukan isi
dompetnya. Mau koin banyak? Main yang banyak. Atau berani taruhan
lawan yang ratingnya di atasmu.


## 🛠️ Stack

<div align="center">

<img src="https://skillicons.dev/icons?i=react,ts,vite,tailwind,supabase,androidstudio,git,github&perline=8" />

</div>

| Lapisan | Teknologi |
|---|---|
| Antarmuka | React 19 |
| Bahasa | TypeScript |
| Build tool | Vite |
| Styling | Tailwind CSS 4 |
| Ikon | Lucide React |
| Backend | Supabase |
| Android | Capacitor |
| Test | Node test runner lewat `tsx` |

## 🚀 Jalanin sendiri

```bash
git clone https://github.com/RasstCrypt/ini-Catur.git
cd ini-Catur
npm install
npm run dev
```

Terus buka **http://localhost:3000**.

Perintah lain yang kepakai:

```bash
npm test          # uji engine aturan + rating/ekonomi
npm run lint      # cek tipe TypeScript, tanpa emit
npm run build     # build produksi
npm run preview   # lihat hasil build
```

## 📱 Status Android

APK-nya **sudah jadi dan bisa diinstall**, tapi masih build debug.
Artinya buat pengujian, belum ditandatangani buat rilis dan belum
masuk Play Store.

**[⬇ Download APK v1.0 (debug)](https://github.com/RasstCrypt/ini-Catur/releases/tag/v.1.0)**

Build sendiri dari source:

```bash
npm run build
npx cap sync android
npx cap open android
```

Dari Android Studio, jalankan ke HP atau emulator. APK debug hasil
build ada di:

```
android/app/build/outputs/apk/debug/app-debug.apk
```


## 🗺️ Rencana berikutnya

- [ ] 🔐 Build rilis bertanda tangan (AAB) buat Play Store
- [ ] 📺 Rewarded ads — nonton iklan, dapat koin
- [ ] 🤖 Lawan komputer yang lebih pintar
- [ ] ⏰ Jam catur — biar nggak ada yang mikir 20 menit per langkah
- [ ] 💾 Ekspor dan impor game format PGN
- [ ] 🛍️ Koleksi tema, bidak, dan papan yang lebih banyak
- [ ] 🏆 Papan peringkat publik

---

<div align="center">

**Dibangun oleh [RasstCrypt](https://github.com/RasstCrypt)** 🇮🇩
<br/>
<sub>Putih jalan duluan. Jangan blunder.</sub>

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:b08968,50:5c3d2e,100:1a120b&height=100&section=footer" width="100%"/>

</div>
