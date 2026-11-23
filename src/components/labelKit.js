// Shipping label designs (Stock = pre-printed, filled by hand · Site printed = printed at pickup), box 3×2 in and
// pouch 2×3 in. Ported from design-docs/Labels_Design.html — keep both in step. Sample barcodes/QR are drawn from the
// pack id, not real symbologies. Returns an HTML string; LabelPreview.jsx scales it into the phone screen.

export const LABEL_SIZE = { box: { w: 690, h: 460 }, pouch: { w: 460, h: 690 } }

export const LABEL_CSS = `
.lp .lbl { background:#fff; border:3px solid #0b0b0c; font-family:'Archivo Narrow','Archivo',sans-serif; display:grid; position:relative; }
.lp .lbl .k { font-family:'Archivo',sans-serif; font-weight:900; font-size:10px; letter-spacing:.12em; text-transform:uppercase; }
.lp .cell { border:2px solid #0b0b0c; }
.lp .cells { display:flex; gap:3px; }
.lp .cells i { flex:1; border:2px solid #0b0b0c; height:100%; min-width:0; }
.lp .gap { width:7px; flex:none; }
.lp .ln { border-bottom:2px solid #0b0b0c; }
.lp .hd { display:flex; align-items:center; justify-content:space-between; border-bottom:3px solid #0b0b0c; padding:0 10px; }
.lp .logo { display:flex; align-items:center; gap:7px; font-family:'Archivo',sans-serif; font-weight:700; font-size:17px; letter-spacing:-.01em; }
.lp .tag { background:#0b0b0c; color:#fff; font-family:'Archivo',sans-serif; font-weight:900; font-size:15px; letter-spacing:.18em; padding:4px 11px; }
.lp .date { font-family:'IBM Plex Mono',monospace; font-weight:600; font-size:14px; color:#9aa0a8; letter-spacing:.04em; }
.lp .modes { display:flex; align-items:center; gap:10px; }
.lp .modes span { display:inline-flex; align-items:center; gap:4px; font-family:'Archivo',sans-serif; font-weight:900; font-size:10px; letter-spacing:.06em; }
.lp .modes b { width:14px; height:14px; border:2px solid #0b0b0c; display:inline-block; }
.lp .to { background:#0b0b0c; color:#fff; }
.lp .to .cells i { border-color:#fff; }
.lp .to .k { color:#fff; }
.lp .sn { font-family:'IBM Plex Mono',monospace; font-weight:600; letter-spacing:.14em; text-align:center; font-size:13px; }
.lp .hw { font-family:'Caveat',cursive; font-weight:600; font-size:24px; line-height:1; display:none; }
.lp.filled .hw { display:flex; }
.lp .cells i .hw { justify-content:center; align-items:center; height:100%; font-size:26px; color:#1d3fa8; }
.lp .to .cells i .hw { color:#bcd0ff; }
.lp .hw.b { color:#1d3fa8; }
.lp svg.bc { width:100%; height:100%; display:block; }
.lp .box.keep { grid-template-rows:56px 112px 128px 52px 1fr; }
.lp .dcells { display:flex; align-items:center; gap:5px; }
.lp .dcells .cells { width:88px; height:46px; }
.lp .pouch .dcells .cells { width:68px; height:46px; }
.lp .dcells { gap:8px !important; }
.lp .dcells .sl { font-weight:900; font-size:20px; }
.lp .box { width:690px; height:460px; grid-template-rows:66px 108px 122px 52px 1fr; grid-template-columns:1fr 92px; }
.lp .box > .hd { grid-column:1 / 3; }
.lp .box .r-id { grid-column:1; padding:8px 12px; display:flex; flex-direction:column; justify-content:space-between; border-bottom:3px solid #0b0b0c; }
.lp .box .r-side { grid-column:2; grid-row:2 / 5; border-left:3px solid #0b0b0c; border-bottom:3px solid #0b0b0c; padding:10px 14px; }
.lp .box .r-route { grid-column:1; display:grid; grid-template-columns:1fr 1fr 1.05fr; border-bottom:3px solid #0b0b0c; }
.lp .box .r-csg { grid-column:1; display:flex; align-items:center; gap:10px; padding:0 12px; border-bottom:3px solid #0b0b0c; }
.lp .box .r-foot { grid-column:1 / 3; display:grid; grid-template-columns:1fr 92px; }
.lp .box .r-foot .bcw { padding:10px 14px 4px; display:flex; flex-direction:column; gap:4px; }
.lp .box .r-foot .qrw { border-left:3px solid #0b0b0c; padding:9px; }
.lp .stop { padding:9px 10px 10px; display:flex; flex-direction:column; justify-content:space-between; gap:6px; }
.lp .stop + .stop { border-left:2px dashed #0b0b0c; }
.lp .stop.to + .stop { border-left:0; }
.lp .stop.to { border-left:0; }
.lp .pouch { width:460px; height:690px; grid-template-columns:1fr 120px; grid-template-rows:68px 76px 40px 34px 40px 84px 84px 84px 44px 1fr; }
.lp .pouch .cells { height:32px !important; }
.lp .pouch > .hd { grid-column:1 / 3; }
.lp .pouch .p-id { grid-column:1; padding:9px 12px; display:flex; flex-direction:column; justify-content:space-between; border-bottom:3px solid #0b0b0c; }
.lp .pouch .p-side { grid-column:2; grid-row:2 / 10; border-left:3px solid #0b0b0c; padding:10px 12px; border-bottom:3px solid #0b0b0c; }
.lp .pouch .p-row { grid-column:1; padding:8px 12px; border-bottom:3px solid #0b0b0c; display:flex; align-items:center; gap:10px; }
.lp .pouch .p-stop { grid-column:1; padding:8px 12px 10px; border-bottom:3px solid #0b0b0c; display:flex; flex-direction:column; justify-content:space-between; }
.lp .pouch .p-stop.dash { border-bottom:2px dashed #0b0b0c; }
.lp .pouch .p-foot { grid-column:1 / 3; display:grid; grid-template-columns:1fr 120px; }
.lp .pouch .p-foot .bcw { padding:10px 12px 10px; display:flex; flex-direction:column; justify-content:center; gap:6px; }
.lp .pouch .p-foot .qrw { border-left:3px solid #0b0b0c; padding:12px; display:flex; align-items:center; justify-content:center; }
.lp .pouch .p-foot .qrw svg { width:100% !important; height:auto !important; aspect-ratio:1; }
.lp .big { font-family:'Archivo Narrow','Archivo',sans-serif; font-weight:700; line-height:.9; letter-spacing:-.01em; }
.lp .pouch.sp { grid-template-rows:50px 104px 76px 94px 94px 94px 44px 1fr; }
.lp .pouch.sp .p-side { grid-row:2 / 8; }
.lp .pouch.sp .p-row.pk { padding:0; gap:0; align-items:stretch; }
.lp .tagbig { background:#0b0b0c; color:#fff; font-family:'Archivo',sans-serif; font-weight:900; letter-spacing:.14em; display:flex; align-items:center; justify-content:center; }
.lp .stop.big-stop { justify-content:flex-end; }
.lp .stop.big-stop .big { font-size:62px; }
.lp .stop.to .big { color:#fff; }
.lp .pouch.nb > .hd, .lp .pouch.nb > .p-id, .lp .pouch.nb > .p-row, .lp .pouch.nb > .p-stop { grid-column:1 / 3; }
.lp .pouch.nb { grid-template-rows:68px 76px 40px 34px 40px 80px 80px 80px 44px 1fr; }
.lp .pouch.sp.nb { grid-template-rows:50px 104px 76px 94px 94px 94px 44px 1fr; }
.lp .pouch.nb .p-foot .bcw { justify-content:center; }
.lp .modes b.on { position:relative; }
.lp.filled .modes b.on { background:#1d3fa8; border-color:#1d3fa8; }
.lp { line-height:normal; text-align:left; }
.lp * { box-sizing:border-box; margin:0; }
`

const MODE_TAG = { surface: 'SURFACE', air: 'AIR', rail: 'RAIL', sea: 'WATER/OTHER' }
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))

function rng(seed) { let s = 0; for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) }
function barcode(seed) {
  const r = rng(seed); let x = 0, rects = ''
  while (x < 150) { const w = 1 + Math.floor(r() * 3); if (x % 2 === 0 || r() > 0.15) rects += `<rect x="${x}" y="0" width="${w}" height="60" />`; x += w + 1 + Math.floor(r() * 2) }
  return `<svg class="bc" viewBox="0 0 ${x} 60" preserveAspectRatio="none" fill="#000" shape-rendering="crispEdges">${rects}</svg>`
}
const vbar = (seed, w, h) => barcode(seed).replace('<svg', `<svg style="transform:rotate(90deg);width:${w}px;height:${h}px;flex:none"`)
function qr(seed) {
  const n = 25, r = rng(seed); let c = ''
  const finder = (ox, oy) => { for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) { const edge = x === 0 || y === 0 || x === 6 || y === 6; const core = x >= 2 && x <= 4 && y >= 2 && y <= 4; if (edge || core) c += `<rect x="${ox + x}" y="${oy + y}" width="1" height="1"/>` } }
  const inF = (x, y) => (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!inF(x, y) && r() > 0.52) c += `<rect x="${x}" y="${y}" width="1" height="1"/>`
  finder(0, 0); finder(n - 7, 0); finder(0, n - 7)
  return `<svg viewBox="-1 -1 ${n + 2} ${n + 2}" style="width:100%;height:100%;display:block" fill="#000" shape-rendering="crispEdges">${c}</svg>`
}
const cube = `<svg width="26" height="26" viewBox="0 0 26 26"><path d="M13 1 24 7v12l-11 6L2 19V7z" fill="#2b2b2e"/><path d="M13 1 24 7l-11 6L2 7z" fill="#6c6c70"/><path d="M13 13v12L2 19V7z" fill="#111"/></svg>`

const cells = (n, txt = '') => `<div class="cells" style="height:36px">${[...Array(n)].map((_, i) => `<i><span class="hw">${esc(txt[i] || '')}</span></i>`).join('')}</div>`
const docketCells = (t = '') => `<div style="display:flex;gap:0;height:36px;align-items:stretch;width:100%">${[[3, 0, 3], [4, 3, 4], [3, 7, 3]].map(([n, o, f], k) => `${k ? '<span class="gap"></span>' : ''}<div class="cells" style="flex:${f}">${[...Array(n)].map((_, i) => `<i><span class="hw">${esc(t[o + i] || '')}</span></i>`).join('')}</div>`).join('')}</div>`
const modes = (mode, gap) => `<div class="modes"${gap ? ` style="gap:${gap}px"` : ''}>${['surface', 'air', 'rail', 'sea'].map((m) => `<span><b${mode === m ? ' class="on"' : ''}></b>${MODE_TAG[m]}</span>`).join('')}</div>`
const dateCells = (d) => `<div class="dcells">${d.map((g) => `<div class="cells">${[0, 1].map((i) => `<i><span class="hw">${esc(g[i] || '')}</span></i>`).join('')}</div>`).join('<span class="sl">/</span>')}</div>`
const refLine = '<div style="display:flex;align-items:flex-end;gap:8px;flex:1"><span class="k">Ref no.</span><div class="ln" style="flex:1;height:26px;position:relative"></div></div>'
const serLine = (k, v) => `<div style="display:flex;align-items:flex-end;gap:8px"><span class="k" style="width:34px">${k}</span>${hwLine(v, 22)}</div>`
const hwLine = (txt, size) => `<div class="ln" style="flex:1;height:${size + 4}px;position:relative"><span class="hw" style="position:absolute;left:4px;bottom:1px;font-size:${size}px;color:#1d3fa8">${esc(txt)}</span></div>`

// d = { docket:'1004587208', packNo, packTotal, mode, date:['23','09','26'], dateText:'23-SEP-26', from, thru, to, csg, csgLine, serial }
function stock(form, d) {
  const head = `<div class="hd"><div class="logo">${cube}LetsTransport</div>${dateCells(d.date)}</div>`
  if (form === 'box') {
    const pack = `<div style="display:flex;align-items:flex-end;gap:6px"><div class="k" style="padding-bottom:2px">Pack</div><div style="width:48px;height:34px" class="cell"><span class="hw">${esc(d.packNo)}</span></div><div style="font-weight:900;font-size:22px;padding-bottom:3px">/</div><div style="width:48px;height:34px" class="cell"><span class="hw">${esc(d.packTotal)}</span></div></div>`
    return `<div class="lbl box">${head}
  <div class="r-id"><div style="display:flex;gap:14px;align-items:flex-end"><div style="flex:1"><div class="k" style="margin-bottom:3px">Docket no.</div>${docketCells(d.docket)}</div>${pack}</div><div style="display:flex;align-items:center;gap:16px">${refLine}${modes(d.mode)}</div></div>
  <div class="r-side"><div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center">${vbar('side', 220, 62)}</div></div>
  <div class="r-route"><div class="stop"><span class="k">From</span>${cells(5, d.from)}</div><div class="stop"><span class="k">Thru</span>${cells(5, d.thru)}</div><div class="stop to"><span class="k">To</span>${cells(5, d.to)}</div></div>
  <div class="r-csg"><span class="k">CSG</span>${hwLine(d.csg, 22)}</div>
  <div class="r-foot"><div class="bcw"><div style="height:62px">${barcode(d.serial)}</div><div class="sn">${esc(d.serial)}</div></div><div class="qrw">${qr(d.serial)}</div></div></div>`
  }
  const hwBox = (v) => `<div class="cell" style="flex:1;height:100%"><span class="hw" style="height:100%;justify-content:center;align-items:center;font-size:26px">${esc(v)}</span></div>`
  return `<div class="lbl pouch nb">${head}
  <div class="p-id"><div class="k" style="margin-bottom:2px">Docket no.</div><div style="display:flex;align-items:flex-end;gap:8px"><div style="flex:1">${docketCells(d.docket)}</div><div class="big" style="font-size:34px;line-height:1">00</div></div></div>
  <div class="p-row">${refLine}</div>
  <div class="p-row" style="padding:0 12px"><div style="display:flex;gap:12px;width:100%;justify-content:space-between;align-items:center">${modes(d.mode, 7)}</div></div>
  <div class="p-row" style="padding:4px 12px;gap:12px"><span class="k">Pack</span>${hwBox(d.packTotal)}</div>
  <div class="p-stop dash"><span class="k">From</span>${cells(5, d.from)}</div>
  <div class="p-stop dash"><span class="k">Thru</span>${cells(5, d.thru)}</div>
  <div class="p-stop to"><span class="k">To</span>${cells(5, d.to)}</div>
  <div class="p-row" style="gap:8px"><span class="k">CSG</span>${hwLine(d.csg, 20)}</div>
  <div class="p-foot"><div class="bcw"><span class="k">Package series</span>${serLine('From', d.seriesFrom)}${serLine('To', d.seriesTo)}</div><div class="qrw">${qr(d.docket)}</div></div></div>`
}

function site(form, d) {
  const mode = MODE_TAG[d.mode] || 'SURFACE'
  const logo = `<div class="logo">${cube}LetsTransport</div>`
  const dateTxt = `<div style="font-family:'Archivo Narrow',sans-serif;font-weight:700;font-size:20px">${esc(d.dateText)}</div>`
  const ref = '<div style="font-size:14px;font-weight:500;display:flex;gap:8px;align-items:baseline"><span class="k">Ref no.</span></div>'
  const pack = `${esc(d.packNo)}/${esc(d.packTotal)}`
  if (form === 'box') {
    return `<div class="lbl box keep"><div class="hd">${logo}<div class="tag">${mode}</div>${dateTxt}</div>
  <div class="r-id" style="justify-content:space-between"><div style="display:flex;justify-content:space-between;align-items:flex-end"><div class="big" style="font-size:58px">${esc(d.docketFmt)}</div><div class="big" style="font-size:44px;padding-bottom:3px">${pack}</div></div>${ref}</div>
  <div class="r-side"><div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center">${vbar('side', 220, 62)}</div></div>
  <div class="r-route"><div class="stop big-stop"><span class="k">From</span><div class="big">${esc(d.from)}</div></div><div class="stop big-stop"><span class="k">Thru</span><div class="big">${esc(d.thru)}</div></div><div class="stop big-stop to"><span class="k">To</span><div class="big">${esc(d.to)}</div></div></div>
  <div class="r-csg"><div class="big" style="font-size:19px;letter-spacing:0;line-height:1">${esc(d.csgLine)}</div></div>
  <div class="r-foot"><div class="bcw"><div style="height:62px">${barcode(d.serial)}</div><div class="sn">${esc(d.serial)}</div></div><div class="qrw">${qr(d.serial)}</div></div></div>`
  }
  const stopRow = (k, v, cls, dark) => `<div class="p-stop big-stop ${cls}" style="flex-direction:row;align-items:center;gap:14px${dark ? ';background:#0b0b0c;color:#fff' : ''}"><span class="k" style="width:44px${dark ? ';color:#fff' : ''}">${k}</span><div class="big" style="font-size:54px${dark ? ';color:#fff' : ''}">${esc(v)}</div></div>`
  return `<div class="lbl pouch sp nb"><div class="hd">${logo}${dateTxt}</div>
  <div class="p-id" style="justify-content:space-between"><div class="big" style="font-size:50px;margin-top:6px">${esc(d.docketFmt)} 00</div>${ref}</div>
  <div class="p-row pk"><div class="tagbig" style="width:46%;font-size:20px">${mode}</div><div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px"><span class="k" style="font-size:11px">Pack</span><div class="big" style="font-size:46px">${esc(d.packTotal)}</div></div></div>
  ${stopRow('From', d.from, 'dash')}${stopRow('Thru', d.thru, 'dash')}${stopRow('To', d.to, 'to', true)}
  <div class="p-row"><div class="big" style="font-size:16px;letter-spacing:0;line-height:1">${esc(d.csgLine)}</div></div>
  <div class="p-foot"><div class="bcw" style="gap:4px"><span class="k">Package series</span><div style="display:flex;align-items:center;gap:10px"><span class="k" style="width:34px">From</span><div class="big" style="font-size:30px">${esc(d.seriesFrom)}</div></div><div style="display:flex;align-items:center;gap:10px"><span class="k" style="width:34px">To</span><div class="big" style="font-size:30px">${esc(d.seriesTo)}</div></div></div><div class="qrw">${qr(d.docket)}</div></div></div>`
}

export function labelHtml({ kind, form, data }) {
  return kind === 'stock' ? stock(form, data) : site(form, data)
}
