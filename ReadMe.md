# UnitMetrics — Financial & Pricing Analyzer

![React](https://img.shields.io/badge/React-18-111?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-111?logo=vite&logoColor=white)
![Deploy](https://img.shields.io/badge/Deploy-Vercel-111?logo=vercel&logoColor=white)
![Theme](https://img.shields.io/badge/Theme-Monochrome-111)

Web analyzer monochrome untuk menghitung metrik keuangan dan *unit economics* bisnis jasa digital (web development, data analytics, agency). Paste teks studi kasus, parser mengekstrak angkanya, lalu seluruh rasio **Bulan 1** dan **Bulan 2** terhitung otomatis dan real-time. Tanpa backend dan tanpa database: semua berjalan di browser.

> Live demo: _tambahkan link Vercel di sini_

## Fitur

- **Smart Text Parser** — membaca teks studi kasus (blok A, B, C) berbahasa Indonesia dan mengisi 24 field otomatis. Format angka yang didukung: `Rp 2.200.000`, `2,2jt`, `500k`, `500rb`, `12 jam`, `20%`.
- **Form manual berkelompok** — semua hasil parser bisa diedit langsung dan kalkulasi ikut berubah (reactive).
- **Mulai Riset** — validasi data (menandai field kosong atau janggal), hitung ulang eksplisit, lalu fokus ke hasil.
- **Kanvas hasil** — 4 KPI utama, tab **Bulan 1**, **Bulan 2**, dan **Ringkasan Data Sumber**, masing-masing dengan rumus, konteks angka, dan badge status (Sehat / Waspada / Risiko).
- **Riwayat** — simpan skenario ke `localStorage` (beserta teks mentahnya), lalu Muat, Duplikat, Rename, Hapus, dan Export JSON.
- **Salin Laporan** — ringkasan hasil dalam format teks rapi.
- **Responsif** — split-screen `100vh` di desktop, tab *Input & Riwayat | Hasil Riset* di mobile. Scrollbar disembunyikan, scroll tetap berfungsi.

## Metrik yang Dihitung

| Area | Metrik |
|---|---|
| **Bulan 1: Keuangan dasar** | Revenue, COGS, Gross Profit, Beban Operasional, Net Profit |
| | Current Ratio, Quick Ratio, Simulasi Kas Riil (Aman / Mepet / Nombok) |
| | Surplus atau Burn Rate, rata-rata Contribution Margin, BEP gabungan / setup / retainer |
| | Rework vs klien aktif, biaya rework vs gross profit |
| **Bulan 2: Unit economics** | CAC, Margin Setup, Margin Retainer, LTV, LTV − CAC, rasio LTV : CAC (acuan ≥ 3x), Payback setup |
| | Hourly vs Value-Based Pricing + batas garansi / scope teknis |
| | Gross Margin, Net Margin |
| | Kapasitas aman vs klien aktif, peringatan ekspansi melebihi kapasitas |

Rumus utama:

```
Revenue        = (Klien Baru × Tarif Setup) + (Klien Lama × Tarif Retainer)
COGS           = (Klien Baru × COGS Setup) + (Klien Lama × COGS Retainer)
Net Profit     = Gross Profit − (Fixed Cost + Biaya Iklan + Rework × Biaya Rework)
Quick Ratio    = (Kas + Piutang) / Utang Lancar
Kas Riil       = Kas + Piutang Cair − Utang Lancar
BEP Kasar      = ⌈ Fixed Cost / (Gross Profit / Klien Aktif) ⌉
CAC            = Biaya Iklan / Klien Baru
LTV            = Margin Setup + (Durasi Bertahan × Margin Retainer)
Value-Based    = Persentase × Dampak Bulanan Klien
```

Semua pembagian memakai helper `sd(a, b)` (safe divide), jadi tidak ada `NaN` atau `Infinity`.

## Cara Kerja Parser

Parser (`src/lib/parser.js`) memakai regex dan pencocokan kata kunci berbahasa Indonesia, dengan prinsip:

- Angka hanya dianggap uang jika ada `Rp`, satuan (`jt` / `rb` / `k`), atau nilainya ≥ 1.000, jadi "Quick Ratio B1" atau "3:1" tidak salah terbaca.
- Pencarian dibatasi dalam satu baris dan jarak kata kunci ke angka, supaya tidak tercampur dengan teks ringkasan.
- **Biaya per rework** mendukung beberapa variasi kalimat:
  `biaya Rp 350.000` · `biaya per rework Rp 500.000` · `Rp 350.000/kali` · `@ Rp 400.000` · `senilai 350k` · `total Rp 1.500.000` (otomatis dibagi jumlah rework).
- **Dampak klien per bulan** menangkap `dampak`, `kehilangan`, `kerugian`, atau `kebocoran` yang diikuti nominal.
- Setelah parse, banner menampilkan `N dari 24 field terisi otomatis` dan menandai field yang belum terbaca.

## Menjalankan Lokal

```bash
git clone <url-repo-kamu>
cd unitmetrics
npm install
npm run dev      # development
npm run build    # build production ke /dist
npm run preview  # cek hasil build
```

## Deploy ke Vercel

1. Push project ke GitHub.
2. Di Vercel: **Add New → Project**, lalu import repo ini.
3. Framework terdeteksi otomatis sebagai **Vite** (build `npm run build`, output `dist`), lalu klik **Deploy**.

## Struktur Project

```
unitmetrics/
├── index.html            # entry + favicon SVG inline + font Poppins
├── package.json
├── vite.config.js
└── src/
    ├── main.jsx
    ├── App.jsx           # layout, sidebar (Input / Riwayat), state, parser UI
    ├── Detail.jsx        # kartu Bulan 1, Bulan 2, Ringkasan Data Sumber, laporan
    ├── index.css         # tema monochrome + layout responsif
    └── lib/
        ├── calc.js       # semua rumus + safeDivide + format Rupiah
        └── parser.js     # Smart Text Parser + contoh kasus (ClearPulse Data)
```

## Tech Stack

React 18 · Vite 5 · CSS murni · Poppins (Google Fonts) · `localStorage` untuk riwayat

## Catatan

Hasil perhitungan bersifat alat bantu belajar dan analisis cepat, bukan nasihat keuangan atau akuntansi profesional.

---

# M Raffa Izzel Hendro

**Data Analyst | Web Developer | Accounting & Unit Economics Foundation (Aspiring Business Analyst)**

Siswa **XII RPL 2 (PPLG)** di **SMKN 1 Banjar**, Jawa Barat, dan *freelancer* di bidang Data Analysis & Web Development. Saya menggabungkan analisis data, pengembangan aplikasi web, serta pemahaman akuntansi & *unit economics* untuk membantu bisnis membaca margin, arus kas, *bottleneck* operasional, dan keputusan berbasis angka.

## Links & Contact
- **Project Portfolio:** https://raffaportfolio.vercel.app
- **Personal Portfolio:** https://mraffaizzelh.vercel.app
- **GitHub:** https://github.com/Raffahmii
- **LinkedIn:** https://www.linkedin.com/in/m-raffa-izzel-hendro/
- **Fiverr:** https://pro.fiverr.com/sellers/raffadata
- **Linktree:** https://linktr.ee/mraffaizzelh
- **Email:** 1mraffaizzelh@gmail.com

## Core Capabilities
- **Data & Business Analytics:** Data cleaning, SQL querying, KPI dashboarding, funnel & sales analysis, serta translasi metrik menjadi rekomendasi aksi.
- **Accounting & Unit Economics:** Membaca laporan keuangan dasar, *liquidity / quick ratio*, *gross & net margin*, *break-even point (BEP)*, CAC, LTV, *payback*, serta *value-based pricing*.
- **Web Development:** Membangun *landing page*, *portfolio web* (termasuk untuk lintas jurusan SMK), sistem manajemen, dan *tools* analitik berbasis web.

## Tech Stack
- **Analytics & BI:** Python (Pandas, Jupyter Notebook), SQL, Excel (Pivot Tables, XLOOKUP), Tableau, Power BI
- **Web & Database:** Laravel, PHP, MySQL, PostgreSQL, Tailwind CSS, Bootstrap, Git, VS Code

## Featured Projects
- **E-Commerce Business Analysis** (`retail-analytics-silk.vercel.app`) — Analisis performa ritel *end-to-end* menggunakan Python, SQL, Excel, dan Tableau.
- **Mading Indonesia** — Platform web *multi-tenant* dengan Laravel.
- **RentMoto** — Aplikasi *full-stack* penyewaan motor berbasis Laravel (proyek UKK / BNSP Junior Coder).
- **UnitMetrics** — *Web analyzer* monochrome untuk *parsing* skenario bisnis dan kalkulasi rasio Bulan 1–2.

## Credentials & Experience
- **PKL / Internship:** PT FahmyID Digital Group (Kota Tasikmalaya)
- **Certifications & Programs:** Dicoding (Python, SQL, Data Science), Samsung Innovation Campus (SFT 2026), PRS ITS, STATION 2026 Statistical Competition
