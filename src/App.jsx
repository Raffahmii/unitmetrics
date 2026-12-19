import { useEffect, useMemo, useRef, useState } from 'react'
import { parse, SAMPLE } from './lib/parser'
import { calc, rp, pc, xx } from './lib/calc'
import { Month1, Month2, Source, Badge, report } from './Detail'

// [id, label, tipe (m = rupiah, n = angka), satuan, keterangan]
const SECTIONS = [
  ['A. Penjualan, COGS, Akuisisi & Rework', [
    ['Klien baru (paket setup)', [['newC', 'Jumlah klien baru', 'n', 'klien'], ['setupPrice', 'Tarif setup per klien', 'm', 'Rp'], ['setupCogs', 'COGS setup per klien', 'm', 'Rp', 'Biaya langsung mengerjakan setup']]],
    ['Klien lama (retainer)', [['oldC', 'Jumlah klien retainer', 'n', 'klien'], ['retPrice', 'Tarif per bulan', 'm', 'Rp'], ['retCogs', 'COGS retainer per bulan', 'm', 'Rp'], ['retention', 'Rata-rata bertahan', 'n', 'bulan', 'Setelah setup awal']]],
    ['Akuisisi & rework', [['adSpend', 'Biaya iklan / akuisisi', 'm', 'Rp', 'Total bulan ini'], ['reworkN', 'Jumlah rework', 'n', 'kali'], ['reworkCost', 'Biaya per rework', 'm', 'Rp']]],
  ]],
  ['B. Fixed Cost & Neraca', [
    ['Fixed cost', [['fixed', 'Fixed cost per bulan', 'm', 'Rp']]],
    ['Posisi akhir bulan', [['cash', 'Kas', 'm', 'Rp'], ['ar', 'Piutang lancar', 'm', 'Rp', 'Total tagihan belum dibayar'], ['stock', 'Stok / lisensi', 'm', 'Rp'], ['debt', 'Utang jatuh tempo bulan depan', 'm', 'Rp'], ['arCollect', 'Piutang cair bulan depan', 'm', 'Rp', 'Estimasi yang benar-benar masuk']]],
  ]],
  ['C. Proyek Baru & Kapasitas', [
    ['Pricing proyek baru', [['impact', 'Dampak klien per bulan', 'm', 'Rp', 'Kerugian yang dialami klien'], ['hours', 'Estimasi jam kerja', 'n', 'jam'], ['hourly', 'Hourly rate', 'm', 'Rp'], ['projCogs', 'Biaya langsung proyek', 'm', 'Rp'], ['vbPct', 'Value-based pricing', 'n', '%', 'Persen dari dampak']]],
    ['Kapasitas & ekspansi', [['capNew', 'Kapasitas aman: klien baru', 'n', 'klien'], ['capRet', 'Kapasitas aman: retainer', 'n', 'klien'], ['expandNew', 'Target klien baru bulan depan', 'n', 'klien']]],
  ]],
]
const ALL = SECTIONS.flatMap(s => s[1].flatMap(b => b[1]))
const OPTIONAL = ['vbPct', 'expandNew', 'stock']
const EMPTY = { ...Object.fromEntries(ALL.map(f => [f[0], 0])), vbPct: 20 }
const fmt = (t, v) => (!v ? '' : t === 'm' ? Math.round(v).toLocaleString('id-ID') : String(v).replace('.', ','))
const lvl = (v, a, b) => (v >= a ? 'ok' : v >= b ? 'warn' : 'bad')
const when = ts => new Date(ts).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
const load = () => { try { return JSON.parse(localStorage.getItem('um-hist') || '[]') } catch { return [] } }

function Field({ f: [id, label, type, unit, hint], value, tag, onChange }) {
  const [txt, setTxt] = useState(null)
  const handle = e => {
    const t = e.target.value.replace(/[^\d.,]/g, '')
    setTxt(t)
    onChange(id, type === 'm' ? parseFloat(t.replace(/[.,]/g, '')) || 0 : parseFloat(t.replace(',', '.')) || 0)
  }
  return (
    <div className={'fld ' + (tag || '')}>
      <label htmlFor={id}>{label}{hint && <small>{hint}</small>}</label>
      <div className="ig">
        {unit === 'Rp' && <span>Rp</span>}
        <input id={id} inputMode="decimal" autoComplete="off" placeholder="0" value={txt ?? fmt(type, value)}
          onFocus={e => { setTxt(value ? String(value).replace('.', ',') : ''); e.target.select() }}
          onBlur={() => setTxt(null)} onChange={handle} />
        {unit !== 'Rp' && <span>{unit}</span>}
      </div>
    </div>
  )
}

export default function App() {
  const [s, setS] = useState(EMPTY)
  const [raw, setRaw] = useState('')
  const [fb, setFb] = useState(null)
  const [rs, setRs] = useState(null)
  const [tags, setTags] = useState({})
  const [tab, setTab] = useState('in')
  const [view, setView] = useState('in')
  const [bulan, setBulan] = useState('b1')
  const [title, setTitle] = useState('Riset Baru')
  const [hist, setHist] = useState(load)
  const [editing, setEditing] = useState(null)
  const [draft, setDraft] = useState('')
  const [tick, setTick] = useState(0)
  const [flash, setFlash] = useState(false)
  const [toast, setToast] = useState('')
  const canvasRef = useRef(null)
  const kpiRef = useRef(null)
  const c = useMemo(() => calc(s), [s, tick])

  useEffect(() => { try { localStorage.setItem('um-hist', JSON.stringify(hist)) } catch { /* abaikan */ } }, [hist])
  const say = t => { setToast(t); setTimeout(() => setToast(''), 1800) }
  const edit = (k, v) => { setS(p => ({ ...p, [k]: v })); setTags(p => ({ ...p, [k]: '' })) }

  const run = text => {
    if (!text.trim()) return setFb({ msg: 'Teks masih kosong. Paste studi kasus dulu, atau klik "Contoh Kasus".' })
    // parse = ganti seluruh data (bukan menimpa sebagian), agar tidak ada sisa angka dari kasus lama
    const r = parse(text), t = {}
    ALL.forEach(f => { t[f[0]] = r[f[0]] > 0 ? 'hit' : f[0] === 'vbPct' ? '' : 'chk' })
    setS({ ...EMPTY, ...r }); setTags(t); setRs(null)
    setFb({ got: ALL.filter(f => r[f[0]] > 0).length, miss: ALL.filter(f => !(r[f[0]] > 0)).map(f => f[1] + (f[0] === 'vbPct' ? ' (default 20%)' : '')) })
  }
  const sample = () => { setRaw(SAMPLE); setTitle('ClearPulse — Base Case'); run(SAMPLE) }
  const reset = () => { setS(EMPTY); setRaw(''); setFb(null); setRs(null); setTags({}); setTitle('Riset Baru'); say('Data direset') }

  const start = () => {
    const odd = {}
    if (s.setupCogs > s.setupPrice) odd.setupCogs = 'COGS setup lebih besar dari tarif setup'
    if (s.retCogs > s.retPrice) odd.retCogs = 'COGS retainer lebih besar dari tarif retainer'
    if (s.arCollect > s.ar) odd.arCollect = 'Piutang cair melebihi total piutang'
    if (s.retention > 36) odd.retention = 'Durasi bertahan lebih dari 36 bulan'
    if (s.vbPct > 100) odd.vbPct = 'Persentase value-based lebih dari 100%'
    if (s.adSpend > 0 && !s.newC) odd.newC = 'Ada biaya iklan tapi klien baru 0'
    const t = {}
    ALL.forEach(f => { const k = f[0]; t[k] = odd[k] ? 'odd' : !s[k] && !OPTIONAL.includes(k) ? 'chk' : tags[k] === 'hit' ? 'hit' : '' })
    setTags(t); setTick(n => n + 1)
    setRs({ empty: Object.values(t).filter(x => x === 'chk').length, odd: Object.values(odd) })
    setView('out'); setFlash(true); setTimeout(() => setFlash(false), 900)
    setTimeout(() => { canvasRef.current?.scrollTo({ top: 0, behavior: 'smooth' }); window.scrollTo(0, 0); kpiRef.current?.focus({ preventScroll: true }) }, 60)
  }
  const copy = async () => { try { await navigator.clipboard.writeText(`${title}\n\n` + report(c, s)); say('Laporan disalin') } catch { say('Gagal menyalin, salin manual') } }

  const save = () => {
    setHist(h => [{ id: Date.now().toString(36), name: title.trim() || 'Tanpa nama', ts: Date.now(), data: s, raw }, ...h])
    say('Disimpan ke riwayat')
  }
  const loadItem = h => { setS({ ...EMPTY, ...h.data }); setRaw(h.raw || ''); setTitle(h.name); setTags({}); setFb(null); setRs(null); setView('out'); say('Riset dimuat') }
  const dup = h => setHist(l => [{ ...h, id: Date.now().toString(36), name: h.name + ' (salinan)', ts: Date.now() }, ...l])
  const commit = id => { setHist(l => l.map(h => (h.id === id ? { ...h, name: draft.trim() || h.name } : h))); setEditing(null) }
  const del = h => { if (window.confirm(`Hapus "${h.name}"?`)) setHist(l => l.filter(x => x.id !== h.id)) }
  const exportJson = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(hist, null, 2)], { type: 'application/json' }))
    a.download = 'unitmetrics-riwayat.json'; a.click(); URL.revokeObjectURL(a.href)
  }

  const empty = !c.rev && !c.opex
  const surplus = c.net >= 0
  const cashSt = c.realCash > 0 ? 'ok' : c.realCash === 0 ? 'warn' : 'bad'
  const ratioSt = lvl(c.ratio, 3, 1)
  const LB = { ok: 'Sehat', warn: 'Waspada', bad: 'Risiko' }
  const kp = [
    ['Net Profit', rp(c.net), 'Sebelum pajak', surplus ? ['ok', 'Surplus'] : ['bad', 'Burn Rate'], true],
    ['Net Margin', pc(c.nm), `Gross margin ${pc(c.gm)}`, [lvl(c.nm, 15, 5), LB[lvl(c.nm, 15, 5)]]],
    ['LTV : CAC', xx(c.ratio), 'Acuan sehat ≥ 3,0x', [ratioSt, LB[ratioSt]]],
    ['Kas Riil Bulan Depan', rp(c.realCash), 'Kas + piutang cair − utang', [cashSt, cashSt === 'ok' ? 'Aman' : cashSt === 'warn' ? 'Mepet' : 'Nombok']],
  ]
  const sum = [
    `COGS ${rp(c.cogs)} · CAC ${rp(c.cac)}/klien`,
    `Quick ratio ${xx(c.quick)}`,
    `Kapasitas ${s.newC}/${s.capNew || '–'} klien baru`,
  ]

  return (
    <div className={'app' + (flash ? ' flash' : '')} data-v={view}>
      <nav className="seg">
        <button className={view === 'in' ? 'on' : ''} onClick={() => setView('in')}>Input &amp; Riwayat</button>
        <button className={view === 'out' ? 'on' : ''} onClick={() => setView('out')}>Hasil Riset</button>
      </nav>

      <aside className="side">
        <div className="sidehead">
          <div className="brand">
            <div className="logo"><svg width="16" height="16" viewBox="0 0 32 32"><rect x="5" y="15" width="6" height="12" rx="1.5" fill="#fff" /><rect x="13" y="6" width="6" height="21" rx="1.5" fill="#fff" /><rect x="21" y="11" width="6" height="16" rx="1.5" fill="#fff" /></svg></div>
            <div><h1>UnitMetrics</h1><p>Financial &amp; Pricing Analyzer</p></div>
          </div>
          <div className="tabs2">
            <button className={tab === 'in' ? 'on' : ''} onClick={() => setTab('in')}>Input</button>
            <button className={tab === 'hist' ? 'on' : ''} onClick={() => setTab('hist')}>Riwayat ({hist.length})</button>
          </div>
        </div>

        <div className="sidescroll sb">
          {tab === 'in' ? (<>
            <div className="box">
              <h2>Smart Parser</h2>
              <textarea value={raw} onChange={e => setRaw(e.target.value)} placeholder="Paste teks studi kasus (blok A, B, C). Format: Rp 2.200.000, 2,2jt, 500k, 500rb, 12 jam, 20%" />
              <div className="btns">
                <button className="btn pri" onClick={() => run(raw)}>Parse Otomatis</button>
                <button className="btn" onClick={sample}>Contoh Kasus</button>
                <button className="btn ghost" onClick={reset}>Reset</button>
              </div>
              {fb && <div className="fb">{fb.msg ?? <><b>{fb.got} dari {ALL.length} field terisi otomatis.</b>{fb.miss.length ? ` Belum terbaca: ${fb.miss.join(', ')}.` : ' Semua field utama terisi.'}</>}</div>}
            </div>
            <button className="btn pri wide" onClick={start}>Mulai Riset</button>
            {rs && <div className="fb" style={{ marginTop: -4, marginBottom: 12 }}>
              <b>{rs.empty || rs.odd.length ? `${rs.empty} field kosong, ${rs.odd.length} janggal.` : 'Data lengkap dan wajar.'}</b>
              {rs.odd.length > 0 && <ul>{rs.odd.map(o => <li key={o}>{o}</li>)}</ul>}
            </div>}
            {SECTIONS.map((sec, i) => (
              <details key={sec[0]} open={i === 0}>
                <summary><div><b>{sec[0]}</b><small>{sum[i]}</small></div></summary>
                {sec[1].map(([t, fs]) => (
                  <div className="blk" key={t}><h4>{t}</h4>{fs.map(f => <Field key={f[0]} f={f} value={s[f[0]]} tag={tags[f[0]]} onChange={edit} />)}</div>
                ))}
              </details>
            ))}
          </>) : hist.length === 0 ? (
            <div className="hnone">Belum ada riset tersimpan. Isi data lalu klik “Simpan ke Riwayat” di bagian bawah tab Input.</div>
          ) : (<>
            <div className="hhead"><span>{hist.length} riset tersimpan</span><button className="btn" onClick={exportJson}>Export JSON</button></div>
            {hist.map(h => {
              const hc = calc({ ...EMPTY, ...h.data })
              return (
                <div className="hi" key={h.id}>
                  {editing === h.id
                    ? <input className="rn" autoFocus value={draft} onChange={e => setDraft(e.target.value)} onBlur={() => commit(h.id)} onKeyDown={e => { if (e.key === 'Enter') commit(h.id); if (e.key === 'Escape') setEditing(null) }} />
                    : <b>{h.name}</b>}
                  <small>{when(h.ts)}</small>
                  <div className="hs"><span>Net Profit <b>{rp(hc.net)}</b></span><span>LTV:CAC <b>{xx(hc.ratio)}</b></span></div>
                  <div className="ha">
                    <button className="p" onClick={() => loadItem(h)}>Muat</button>
                    <button onClick={() => dup(h)}>Duplikat</button>
                    <button onClick={() => { setEditing(h.id); setDraft(h.name) }}>Rename</button>
                    <button onClick={() => del(h)}>Hapus</button>
                  </div>
                </div>
              )
            })}
          </>)}
        </div>

        {tab === 'in' && (
          <div className="savebar">
            <input value={title} onChange={e => setTitle(e.target.value)} aria-label="Nama skenario" placeholder="GridLine — Base Case" />
            <button className="btn pri" onClick={save}>Simpan ke Riwayat</button>
          </div>
        )}
      </aside>

      <main className={'canvas sb'} ref={canvasRef}>
        <div className="chead">
          <div className="top">
            <div className="ttl">
              <input value={title} onChange={e => setTitle(e.target.value)} aria-label="Judul riset" />
              {!empty && <Badge s={surplus ? ['ok', 'Surplus'] : ['bad', 'Burn Rate']} />}
            </div>
            <div className="hbtns">
              <button className="btn" onClick={copy}>Salin Laporan</button>
            </div>
          </div>
          <div className="mtabs">
            {[['b1', 'Bulan 1'], ['b2', 'Bulan 2'], ['src', 'Ringkasan Data Sumber']].map(([k, t]) => <button key={k} className={bulan === k ? 'on' : ''} onClick={() => setBulan(k)}>{t}</button>)}
          </div>
        </div>
        <div className="content">
          {empty ? (
            <div className="empty"><b>Belum ada data</b>Paste teks kasus lalu klik “Parse Otomatis”, atau klik “Contoh Kasus” untuk melihat hasilnya.</div>
          ) : (<>
            <div className="kpis" ref={kpiRef} tabIndex={-1}>
              {kp.map(k => (
                <div className={'kpi' + (k[4] ? ' hero' : '')} key={k[0]}>
                  <div className="kt"><span>{k[0]}</span><Badge s={k[3]} /></div>
                  <b>{k[1]}</b><small>{k[2]}</small>
                </div>
              ))}
            </div>
            {bulan === 'b1' ? <Month1 c={c} s={s} /> : bulan === 'b2' ? <Month2 c={c} s={s} /> : <Source c={c} s={s} />}
          </>)}
        </div>
      </main>

      <div className="mbar">
        <button className="btn pri" onClick={start}>Mulai Riset</button>
        <button className="btn" onClick={copy}>Salin Laporan</button>
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
