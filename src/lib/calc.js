export const sd = (a, b) => (b ? a / b : 0)
export const rp = n => (n < 0 ? '-' : '') + 'Rp ' + Math.round(Math.abs(n)).toLocaleString('id-ID')
export const pc = n => n.toFixed(1).replace('.', ',') + '%'
export const xx = n => n.toFixed(2).replace('.', ',') + 'x'

export function calc(s) {
  const c = {}
  c.rev = s.newC * s.setupPrice + s.oldC * s.retPrice
  c.cogs = s.newC * s.setupCogs + s.oldC * s.retCogs
  c.gp = c.rev - c.cogs
  c.rework = s.reworkN * s.reworkCost
  c.opex = s.fixed + s.adSpend + c.rework
  c.net = c.gp - c.opex
  c.cur = sd(s.cash + s.ar + s.stock, s.debt)
  c.quick = sd(s.cash + s.ar, s.debt)
  c.realCash = s.cash + s.arCollect - s.debt
  c.active = s.newC + s.oldC
  c.avgCM = sd(c.gp, c.active)
  c.bep = Math.ceil(sd(s.fixed, c.avgCM))
  c.mSetup = s.setupPrice - s.setupCogs
  c.mRet = s.retPrice - s.retCogs
  c.bepSetup = Math.ceil(sd(s.fixed, c.mSetup))
  c.bepRet = Math.ceil(sd(s.fixed, c.mRet))
  c.rwPct = sd(s.reworkN, c.active) * 100
  c.rwGP = sd(c.rework, c.gp) * 100
  c.cac = sd(s.adSpend, s.newC)
  c.ltv = c.mSetup + s.retention * c.mRet
  c.ltvDiff = c.ltv - c.cac
  c.ratio = sd(c.ltv, c.cac)
  c.payback = c.mSetup - c.cac
  c.hFee = s.hours * s.hourly
  c.hNet = c.hFee - s.projCogs
  c.vFee = (s.vbPct / 100) * s.impact
  c.vNet = c.vFee - s.projCogs
  c.pDiff = c.vNet - c.hNet
  c.gm = sd(c.gp, c.rev) * 100
  c.nm = sd(c.net, c.rev) * 100
  return c
}

export const verdict = c =>
  c.net < 0 ? ['bad', `Rugi ${rp(-c.net)} bulan ini.`]
  : c.realCash < 0 ? ['warn', `Untung ${rp(c.net)} di atas kertas, tapi kas bulan depan kurang ${rp(-c.realCash)}.`]
  : ['ok', `Sehat: surplus ${rp(c.net)} dan kas bulan depan aman.`]

export function insights(c, s) {
  const o = [], add = (lv, t, tip = '') => o.push({ lv, t, tip })
  c.net >= 0
    ? add('ok', `Net profit ${rp(c.net)} (net margin ${pc(c.nm)}). Bulan ini surplus.`)
    : add('bad', `Burn rate ${rp(-c.net)}: beban operasional lebih besar dari gross profit.`, 'Naikkan harga atau jumlah klien, atau tekan fixed cost dan iklan.')
  if (s.debt > 0) {
    c.realCash < 0
      ? add('bad', `Kas riil bulan depan kurang ${rp(-c.realCash)}: kas ${rp(s.cash)} + piutang cair ${rp(s.arCollect)} tidak menutup utang ${rp(s.debt)}.`, 'Tagih piutang lebih cepat atau minta DP. Kalau tidak, owner harus nombok.')
      : add(c.realCash === 0 ? 'warn' : 'ok', `Kas riil bulan depan ${rp(c.realCash)} setelah bayar utang ${rp(s.debt)}.`)
  }
  if (c.rwPct >= 10) add(c.rwPct >= 25 ? 'bad' : 'warn', `Rework terjadi di ${pc(c.rwPct)} klien aktif dan memakan ${pc(c.rwGP)} gross profit.`, 'Wajibkan sign-off tertulis sebelum pengerjaan dan rapikan SOP brief.')
  if (c.cac > 0) add(c.ratio >= 3 ? 'ok' : c.ratio >= 1 ? 'warn' : 'bad', `LTV : CAC ${xx(c.ratio)} (acuan ≥ 3x). Setup awal ${c.payback >= 0 ? 'langsung menutup CAC, sisa ' + rp(c.payback) : 'belum menutup CAC, kurang ' + rp(-c.payback)}.`, c.ratio < 3 ? 'Turunkan CAC atau perpanjang durasi retainer.' : '')
  const fx = sd(s.fixed, c.rev) * 100
  if (fx >= 30) add('warn', `Fixed cost memakan ${pc(fx)} dari revenue.`, 'Tinjau biaya tetap yang bisa diturunkan.')
  if (s.impact > 0 && s.hours > 0) add(c.pDiff >= 0 ? 'ok' : 'warn', `Value-based ${rp(c.vFee)} vs hourly ${rp(c.hFee)}: selisih margin bersih ${rp(c.pDiff)}.`, 'Tulis batas scope teknis di kontrak.')
  if (s.capNew > 0 && s.expandNew > s.capNew) add('bad', `Target ${s.expandNew} klien baru melebihi kapasitas aman (${s.capNew}).`, 'Naikkan bertahap dan pantau rework serta retensi.')
  return o
}
