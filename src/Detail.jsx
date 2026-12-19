import { rp, pc, xx, sd } from './lib/calc'

const lv = (v, a, b) => (v >= a ? ['ok', 'Sehat'] : v >= b ? ['warn', 'Waspada'] : ['bad', 'Risiko'])
const lvInv = (v, a, b) => (v >= b ? ['bad', 'Risiko'] : v >= a ? ['warn', 'Waspada'] : ['ok', 'Sehat'])
export const Badge = ({ s }) => <span className={'bd ' + s[0]}>{s[1]}</span>
const Row = ({ l, f, ctx, v, s }) => (
  <div className="row">
    <div className="rl"><div className="l">{l}</div>{f && <div className="f">{f}</div>}</div>
    <div className="rc">{ctx && <span className="ctx">{ctx}</span>}</div>
    <div className="v">{v}{s && <div><Badge s={s} /></div>}</div>
  </div>
)
const Card = ({ h, children }) => <section className="card"><h3>{h}</h3><div className="cb">{children}</div></section>
function Bar({ l, a, b }) {
  const p = sd(a, b) * 100
  const s = p > 100 ? ['bad', 'Melebihi'] : p >= 85 ? ['warn', 'Mepet'] : ['ok', 'Aman']
  return (
    <div className="cap">
      <div className="row2"><span className="l">{l}</span><span className="v">{a} / {b || '?'} <Badge s={s} /></span></div>
      <div className={'bar' + (p > 100 ? ' over' : '')}><i style={{ width: Math.min(p, 100) + '%' }} /></div>
    </div>
  )
}

export function Month1({ c, s }) {
  const cash = c.realCash > 0 ? ['ok', 'Aman'] : c.realCash === 0 ? ['warn', 'Mepet (buffer Rp 0)'] : ['bad', 'Kekurangan kas (nombok)']
  const surplus = c.net >= 0
  const stuck = Math.max(s.ar - s.arCollect, 0)
  return (
    <div className="cards">
      <Card h="Income statement ringkas">
        <Row l="Total revenue" f="(Klien baru × setup) + (klien lama × retainer)" ctx={`${s.newC} setup + ${s.oldC} retainer`} v={rp(c.rev)} />
        <Row l="Total COGS" f="(Klien baru × COGS setup) + (klien lama × COGS retainer)" ctx="Biaya langsung" v={rp(c.cogs)} />
        <Row l="Gross profit" f="Revenue − COGS" ctx={`GM ${pc(c.gm)}`} v={rp(c.gp)} />
        <Row l="Total beban operasional" f="Fixed cost + iklan + (rework × biaya rework)" ctx="Fixed + iklan + rework" v={rp(c.opex)} />
        <Row l="Net profit (sebelum pajak)" f="Gross profit − beban operasional" ctx={`NM ${pc(c.nm)}`} v={rp(c.net)} s={surplus ? ['ok', 'Sehat'] : ['bad', 'Risiko']} />
      </Card>
      <Card h="Likuiditas & risiko kas">
        <Row l="Current ratio" f="(Kas + piutang + stok) / utang lancar" ctx={`Stok ${rp(s.stock)}`} v={xx(c.cur)} s={lv(c.cur, 1.5, 1)} />
        <Row l="Quick ratio" f="(Kas + piutang) / utang lancar" ctx={`Utang ${rp(s.debt)}`} v={xx(c.quick)} s={lv(c.quick, 1.5, 1)} />
        <Row l="Simulasi kas riil" f="Kas + piutang cair − utang lancar" ctx={`Cair ${rp(s.arCollect)} dari ${rp(s.ar)}`} v={rp(c.realCash)} s={cash} />
        {stuck > 0 && <div className="note">Piutang {rp(stuck)} ({pc(sd(stuck, s.ar) * 100)}) belum cair saat utang jatuh tempo, jadi masih tertahan di luar kas.</div>}
        {c.realCash < 0 && <div className="alert">Kekurangan kas {rp(-c.realCash)}. Owner harus menalangi dari dana pribadi bila piutang tidak ditagih lebih banyak.</div>}
      </Card>
      <Card h="Biaya, BEP & surplus / burn rate">
        <Row l="Status bulan ini" f="Net profit > 0 = surplus, < 0 = burn rate" v={(surplus ? 'Surplus ' : 'Burn rate ') + rp(Math.abs(c.net))} s={surplus ? ['ok', 'Surplus'] : ['bad', 'Burn rate']} />
        <Row l="Rata-rata CM / klien aktif" f="Gross profit / (klien baru + klien lama)" ctx={`${c.active} klien aktif`} v={rp(c.avgCM)} />
        <Row l="BEP kasar gabungan" f="Fixed cost / rata-rata CM, dibulatkan ke atas" ctx={`Fixed ${rp(s.fixed)}`} v={c.bep + ' klien'} s={c.active >= c.bep ? ['ok', 'Sudah lewat BEP'] : ['bad', 'Belum BEP']} />
        <Row l="BEP klien setup saja" f="Fixed cost / margin setup" ctx={`Margin ${rp(c.mSetup)}`} v={c.bepSetup + ' klien'} />
        <Row l="BEP klien retainer saja" f="Fixed cost / margin retainer" ctx={`Margin ${rp(c.mRet)}`} v={c.bepRet + ' klien'} />
      </Card>
      <Card h="Bottleneck operasional">
        <Row l="Rework vs klien aktif" f="(Jumlah rework / total klien) × 100%" ctx={`${s.reworkN} dari ${c.active} klien`} v={pc(c.rwPct)} s={lvInv(c.rwPct, 10, 25)} />
        <Row l="Biaya rework vs gross profit" f="Total biaya rework / gross profit" ctx={`GP ${rp(c.gp)}`} v={pc(c.rwGP)} s={lvInv(c.rwGP, 5, 15)} />
        <Row l="Total biaya rework" f="Rework × biaya per rework" ctx={`${rp(s.reworkCost)} / kali`} v={rp(c.rework)} />
        {c.rwPct >= 10 && <div className="note">Pemicu: {s.reworkN} rework dari {c.active} klien aktif. Wajibkan sign-off tertulis sebelum pengerjaan dan rapikan SOP brief.</div>}
      </Card>
    </div>
  )
}

export function Month2({ c, s }) {
  const over = s.capNew > 0 && s.expandNew > s.capNew
  return (
    <div className="cards">
      <Card h="CAC, LTV & payback">
        <Row l="Biaya akuisisi total" f="Input iklan / akuisisi bulan ini" ctx={`${s.newC} klien baru`} v={rp(s.adSpend)} />
        <Row l="CAC per klien baru" f="Biaya iklan / klien baru" v={rp(c.cac)} />
        <Row l="Margin setup / klien" f="Tarif setup − COGS setup" ctx={`${rp(s.setupPrice)} − ${rp(s.setupCogs)}`} v={rp(c.mSetup)} />
        <Row l="Margin retainer / bulan" f="Tarif retainer − COGS retainer" ctx={`${rp(s.retPrice)} − ${rp(s.retCogs)}`} v={rp(c.mRet)} />
        <Row l="LTV per klien baru" f="Margin setup + (durasi × margin retainer)" ctx={`Bertahan ${s.retention} bln`} v={rp(c.ltv)} />
        <Row l="Selisih LTV − CAC" f="LTV − CAC" v={rp(c.ltvDiff)} />
        <Row l="Rasio LTV : CAC" f="Acuan sehat ≥ 3,0x" v={xx(c.ratio)} s={c.ratio >= 3 ? ['ok', 'Sehat ≥ 3x'] : c.ratio >= 1 ? ['warn', 'Waspada'] : ['bad', 'Risiko']} />
        <Row l="Payback di setup awal" f="Margin setup − CAC" v={rp(c.payback)} s={c.payback >= 0 ? ['ok', 'Tertutup di awal'] : ['bad', 'Belum tertutup']} />
      </Card>
      <Card h="Hourly vs value-based pricing">
        <div className="cmp">
          <div><small>Hourly</small><b>{rp(c.hFee)}</b><span>{s.hours} jam × {rp(s.hourly)}</span><em>Margin bersih {rp(c.hNet)}</em><span>{pc(sd(c.hNet, s.impact) * 100)} dari dampak</span></div>
          <div className="dark"><small>Value-based {s.vbPct}%</small><b>{rp(c.vFee)}</b><span>{s.vbPct}% × {rp(s.impact)}</span><em>Margin bersih {rp(c.vNet)}</em><span>{pc(sd(c.vNet, s.impact) * 100)} dari dampak</span></div>
        </div>
        <Row l="Selisih value-based − hourly" f="Margin bersih VB − margin bersih hourly" ctx={`Biaya langsung ${rp(s.projCogs)}`} v={rp(c.pDiff)} s={c.pDiff >= 0 ? ['ok', 'VB lebih untung'] : ['warn', 'Hourly lebih untung']} />
        <div className="note"><b>Batas garansi / scope teknis:</b> Kami bertanggung jawab hanya atas deliverables teknis yang disepakati tertulis (misalnya perbaikan tracking dan attribution sesuai brief). Kami tidak menjamin jumlah closing, omzet, atau hasil penjualan klien. Revisi di luar brief dikenakan biaya terpisah.</div>
      </Card>
      <Card h="Gross margin & net margin">
        <Row l="Gross margin" f="(Gross profit / revenue) × 100%" ctx={`GP ${rp(c.gp)}`} v={pc(c.gm)} s={lv(c.gm, 60, 40)} />
        <Row l="Net margin" f="(Net profit / revenue) × 100%" ctx={`NP ${rp(c.net)}`} v={pc(c.nm)} s={lv(c.nm, 15, 5)} />
        <Row l="Revenue" f="Dasar perhitungan margin" v={rp(c.rev)} />
      </Card>
      <Card h="Kapasitas & skalabilitas">
        <Bar l="Klien baru vs kapasitas aman" a={s.newC} b={s.capNew} />
        <Bar l="Klien retainer vs kapasitas aman" a={s.oldC} b={s.capRet} />
        {s.expandNew > 0 && <Bar l="Skenario ekspansi klien baru" a={s.expandNew} b={s.capNew} />}
        {over && <div className="alert">Target {s.expandNew} klien baru melebihi kapasitas aman ({s.capNew}). Risiko: kualitas turun, rework naik, retensi turun, dan fixed cost bertambah. Naikkan bertahap.</div>}
      </Card>
    </div>
  )
}

export function Source({ c, s }) {
  const G = [
    ['Akuisisi / iklan', [['Biaya akuisisi total', rp(s.adSpend)], ['Klien baru', s.newC], ['CAC per klien', rp(c.cac)]]],
    ['COGS', [['COGS setup / klien', rp(s.setupCogs)], ['COGS retainer / bulan', rp(s.retCogs)], ['Total COGS', rp(c.cogs)]]],
    ['Fixed cost & rework', [['Fixed cost', rp(s.fixed)], ['Jumlah rework', s.reworkN + ' kali'], ['Biaya per rework', rp(s.reworkCost)], ['Total rework', rp(c.rework)]]],
    ['Neraca akhir bulan', [['Kas', rp(s.cash)], ['Piutang lancar', rp(s.ar)], ['Stok / lisensi', rp(s.stock)], ['Utang jatuh tempo', rp(s.debt)], ['Piutang cair bulan depan', rp(s.arCollect)]]],
    ['Klien & kapasitas', [['Klien retainer', s.oldC], ['Tarif setup / retainer', `${rp(s.setupPrice)} / ${rp(s.retPrice)}`], ['Rata-rata bertahan', s.retention + ' bulan'], ['Kapasitas baru / retainer', `${s.capNew} / ${s.capRet}`], ['Target ekspansi', s.expandNew + ' klien']]],
    ['Asumsi proyek baru', [['Dampak klien / bulan', rp(s.impact)], ['Estimasi jam kerja', s.hours + ' jam'], ['Hourly rate', rp(s.hourly)], ['Biaya langsung proyek', rp(s.projCogs)], ['Value-based', s.vbPct + '%']]],
  ]
  return <div className="cards">{G.map(g => <Card key={g[0]} h={g[0]}>{g[1].map(r => <Row key={r[0]} l={r[0]} v={r[1]} />)}</Card>)}</div>
}

export const report = (c, s) => `UNITMETRICS — RINGKASAN LAPORAN
BULAN 1
Revenue: ${rp(c.rev)}
COGS: ${rp(c.cogs)}
Gross profit: ${rp(c.gp)} (GM ${pc(c.gm)})
Beban operasional: ${rp(c.opex)}
Net profit: ${rp(c.net)} (NM ${pc(c.nm)}) — ${c.net >= 0 ? 'Surplus' : 'Burn rate'}
Current ratio: ${xx(c.cur)} | Quick ratio: ${xx(c.quick)}
Kas riil: ${rp(c.realCash)}
BEP kasar: ${c.bep} klien | BEP setup: ${c.bepSetup} | BEP retainer: ${c.bepRet}
Rework: ${pc(c.rwPct)} klien aktif, ${pc(c.rwGP)} dari gross profit

BULAN 2
CAC: ${rp(c.cac)}
LTV: ${rp(c.ltv)} | LTV − CAC: ${rp(c.ltvDiff)} | LTV : CAC: ${xx(c.ratio)}
Payback setup awal: ${rp(c.payback)}
Hourly: ${rp(c.hFee)} (bersih ${rp(c.hNet)})
Value-based ${s.vbPct}%: ${rp(c.vFee)} (bersih ${rp(c.vNet)})
Selisih VB − hourly: ${rp(c.pDiff)}
Kapasitas: ${s.newC}/${s.capNew} klien baru, ${s.oldC}/${s.capRet} retainer`

