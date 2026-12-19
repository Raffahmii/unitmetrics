const MN = '(Rp\\.?\\s*)?(\\d[\\d.,]*\\d|\\d)\\s*(jt|juta|rb|ribu|k)?(?![A-Za-z0-9])'
const MULT = { jt: 1e6, juta: 1e6, rb: 1e3, ribu: 1e3, k: 1e3 }
const toN = (s, suf) => {
  if (suf) {
    let t = s
    if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.')
    return parseFloat(t) * MULT[suf.toLowerCase()]
  }
  return parseFloat(s.replace(/[.,]/g, ''))
}
// angka dianggap uang hanya jika ada "Rp", satuan (jt/rb/k), atau nilainya >= 1000
const val = m => { const v = toN(m[2], m[3]); return !isNaN(v) && (m[1] || m[3] || v >= 1000) ? v : null }
const money = (t, kw, gap = 45) => {
  for (const m of t.matchAll(new RegExp('(?:' + kw + ')[^\\d\\n]{0,' + gap + '}?' + MN, 'gi'))) { const v = val(m); if (v !== null) return v }
  return null
}
const moneyBefore = (t, after) => {
  for (const m of t.matchAll(new RegExp(MN + '\\s*' + after, 'gi'))) { const v = val(m); if (v !== null) return v }
  return null
}
const cnt = (t, re) => { const m = t.match(re); return m ? parseFloat(m[1].replace(',', '.')) : null }

export function parse(raw) {
  const t = raw.replace(/[*_`$\\{}]/g, '').replace(/\u00a0/g, ' ')
  const lines = t.split(/\n+/)
  const ln = (...r) => lines.find(l => r.every(x => x.test(l))) || ''
  const o = {}
  const put = (k, v) => { if (v != null && !isNaN(v)) o[k] = v }

  const lNew = ln(/klien\s*baru/i, /@/) || ln(/klien\s*baru/i, /paket|tarif|harga/i, /rp|jt|rb/i)
  const lOld = ln(/klien\s*(?:lama|retainer|reporting|aktif)/i, /@/) || ln(/klien\s*(?:lama|retainer|reporting|aktif)/i, /paket|tarif|harga/i, /rp|jt|rb/i)
  put('newC', cnt(lNew, /(\d+)\s*klien\s*baru/i) ?? cnt(t, /klien\s*baru\D{0,20}?(\d{1,3})(?![\d.,]|\s*(?:jt|rb))/i))
  put('setupPrice', money(lNew, '@|tarif|harga|seharga', 20))
  put('setupCogs', money(lNew, 'biaya\\s*langsung|cogs|hpp|biaya\\s*produksi', 25))
  put('oldC', cnt(lOld, /(\d+)\s*klien\s*(?:lama|retainer|reporting|aktif)/i) ?? cnt(lOld, /klien\s*(?:lama|retainer|reporting|aktif)\D{0,10}?(\d+)/i))
  put('retPrice', money(lOld, '@|tarif|harga|seharga', 20))
  put('retCogs', money(lOld, 'biaya\\s*langsung|cogs|hpp|biaya\\s*produksi', 25))
  put('retention', cnt(t, /(?:bertahan|retensi|durasi|lama\s*langganan)\D{0,30}?(\d+(?:[.,]\d+)?)\s*bulan/i))
  put('adSpend', money(t, 'akuisisi|iklan|ads|marketing', 40))
  const lRw = ln(/rework/i, /\d+\s*(?:kali|x)\b|\d+\s*rework/i) || ln(/rework/i, /rp|jt|rb|\d{4}/i)
  const rwN = cnt(lRw, /(\d+)\s*(?:kali|x)\b/i) ?? cnt(lRw, /(\d+)\s*rework/i)
  put('reworkN', rwN)
  // biaya per rework: coba "per unit" dulu, lalu "biaya ...", terakhir "total" dibagi jumlah rework
  const tot = money(lRw, 'total(?:\\s*biaya)?(?:\\s*rework)?|biaya\\s*total', 25)
  const per = moneyBefore(lRw, '(?:\\/|per)\\s*(?:kali|rework)')
    ?? money(lRw, 'biaya\\s*per\\s*rework|per\\s*rework|@|masing-masing|tiap\\s*(?:kali|rework)|setiap\\s*(?:kali|rework)|senilai|seharga|sebesar', 20)
  const rest = lRw.replace(/\(?\s*total[^)\n]*\)?/gi, ' ').replace(/biaya\s*total.*$/i, ' ')
  const gen = money(rest, 'biaya|ongkos|nilai', 25) ?? money(rest, '', 60)
  put('reworkCost', per ?? gen ?? (tot != null && rwN ? tot / rwN : tot))
  put('capNew', cnt(t, /kapasitas[^\n]{0,70}?(\d+)\s*klien\s*baru/i))
  put('capRet', cnt(t, /kapasitas[^\n]{0,90}?(\d+)\s*klien\s*(?:reporting|retainer|lama|monthly)/i))
  put('fixed', money(t, 'fixed\\s*cost|biaya\\s*tetap'))
  put('cash', money(t, '\\bkas\\b(?!\\s*(?:riil|aman|buffer))', 15))
  put('ar', money(t, 'piutang(?!\\s*(?:yang\\s*)?(?:cair|tertagih|terbayar))(?:\\s*lancar|\\s*usaha)?', 15))
  put('stock', money(t, 'stok|stock|inventaris|persediaan'))
  put('debt', money(t, '\\b(?:h?utang)\\s*lancar'))
  put('arCollect', money(t, 'piutang[^\\d\\n]{0,25}?(?:cair|tertagih|terbayar|ditagih)', 20))
  put('impact', money(t, 'dampak', 80) ?? money(t, 'kehilangan|kerugian|kebocoran|merugi|rugi', 80))
  const lJam = ln(/\d+\s*jam(?!\s*\/)/i)
  put('hours', cnt(t, /estimasi\s*kerja\D{0,15}?(\d+(?:[.,]\d+)?)\s*jam/i) ?? cnt(lJam, /(\d+(?:[.,]\d+)?)\s*jam(?!\s*\/)/i))
  put('hourly', moneyBefore(t, '\\/\\s*jam') ?? money(t, 'hourly\\s*rate|tarif\\s*per\\s*jam', 20))
  put('projCogs', money(lJam, 'biaya\\s*langsung|cogs', 25))
  put('vbPct', cnt(t, /value[- ]?based[^\n]{0,60}?(\d+(?:[.,]\d+)?)\s*%/i) ?? cnt(t, /(\d+(?:[.,]\d+)?)\s*%\s*(?:dari\s*)?dampak/i))
  put('expandNew', cnt(t, /(?:upspend|ekspansi|tawaran|mengejar)[^\n]{0,80}?(\d+)\s*klien\s*baru/i))
  return o
}

export const SAMPLE = `A. Penjualan, Biaya Variabel, Akuisisi & Operasional
* Klien baru closing: 6 klien baru paket implementasi tracking & dashboard @ Rp 2.200.000, biaya langsung Rp 500.000/klien.
* Klien lama aktif: 3 klien lama paket monthly reporting @ Rp 800.000/bulan, biaya langsung Rp 200.000/bulan. Rata-rata bertahan 2 bulan setelah implementasi.
* Biaya akuisisi bulan ini: Rp 4.200.000 (untuk 6 klien baru).
* Rework: 3 kali akibat schema data berubah tanpa sign-off, biaya Rp 350.000/kali (total Rp 1.050.000).
* Kapasitas maksimal aman tim: 6 klien baru + 3 klien reporting per bulan.

B. Fixed Cost & Neraca Akhir Bulan
* Fixed cost: Rp 4.800.000/bulan.
* Posisi akhir bulan: Kas Rp 2.400.000, Piutang lancar Rp 4.800.000, Stok hardware/lisensi Rp 1.600.000, Utang lancar jatuh tempo bulan depan Rp 6.000.000.
* Piutang cair bulan depan Rp 2.600.000.

C. Peluang Proyek Baru & Ekspansi
* Satu calon klien minta fix attribution yang bikin mereka kehilangan Rp 12.000.000/bulan. Estimasi kerja 12 jam, hourly rate Rp 160.000/jam, biaya langsung Rp 300.000.
* Value-based pricing: 20% dari dampak.
* Ada tawaran upspend iklan bulan depan untuk mengejar 10 klien baru (kapasitas aman tetap 6 klien baru).`
