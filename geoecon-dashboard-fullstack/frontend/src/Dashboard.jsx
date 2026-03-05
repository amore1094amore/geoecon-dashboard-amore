/**
 * Dashboard.jsx — World Monitor style (offline-capable)
 * Uses REST polling (no websockets in minimal backend).
 */
import { useState, useEffect, useRef, useCallback } from "react";
import { useGeoEconData } from "./hooks/useGeoEconData.js";
import { downloadJSON, downloadCSV } from "./utils/export.js";

const SECTORS = {
  ECONOMY:      { color:"#39ff9a", label:"ECONOMY",      glyph:"◈" },
  INVESTMENTS:  { color:"#00e5ff", label:"INVEST",       glyph:"◆" },
  SUPPLY_CHAIN: { color:"#ffcc00", label:"SUPPLY",       glyph:"◉" },
  TECH:         { color:"#ee82ee", label:"TECH",         glyph:"◑" },
  RISK:         { color:"#ff4444", label:"RISK",         glyph:"▲" },
};

const SEV = {
  critical: { color:"#ff4444", bg:"#ff444422" },
  high:     { color:"#ffcc00", bg:"#ffcc0022" },
  medium:   { color:"#39ff9a", bg:"#39ff9a18" },
  low:      { color:"#336644", bg:"#33664418" },
};

const TIME_MS = { "1h":3.6e6, "6h":2.16e7, "24h":8.64e7, "7d":6.048e8, "30d":2.592e9 };

function fmtAmt(n) {
  if (!n) return null;
  if (n>=1e12) return `$${(n/1e12).toFixed(1)}T`;
  if (n>=1e9)  return `$${(n/1e9).toFixed(1)}B`;
  if (n>=1e6)  return `$${(n/1e6).toFixed(0)}M`;
  return `$${n}`;
}
function fmtAge(ts) {
  const s = Math.floor((Date.now()-new Date(ts))/1000);
  if (s<60)    return `${s}s`;
  if (s<3600)  return `${Math.floor(s/60)}m`;
  if (s<86400) return `${Math.floor(s/3600)}h`;
  return `${Math.floor(s/86400)}d`;
}
function geo(lat,lng) { return [((lng+180)/360)*960, ((90-lat)/180)*480]; }

// simplified LAND paths (kept small; you can swap with the larger set later)
const LAND = [
  "M138,100 L172,96 L210,98 L235,102 L242,115 L238,128 L225,138 L210,142 L190,140 L168,135 L148,128 L138,118 Z", // USA-ish
  "M215,218 L248,210 L270,215 L282,232 L285,255 L278,275 L260,290 L238,298 L220,290 L208,272 L205,250 L208,232 Z", // Brazil-ish
  "M462,90 L490,88 L498,98 L492,112 L475,115 L462,108 Z", // Europe-ish
  "M638,88 L700,80 L730,88 L740,108 L728,130 L700,140 L668,138 L645,125 L635,108 Z", // China-ish
  "M530,158 L565,152 L580,162 L578,185 L558,198 L535,195 L522,178 Z", // Arabia-ish
  "M668,242 L712,232 L750,238 L772,255 L775,278 L762,298 L735,308 L702,308 L672,295 L655,275 L652,255 Z", // Australia-ish
];

const GREEN="#39ff9a", DIM="#1a4a2a", BLACK="#020b04", PANEL="#030e06", BORDER="#0d2e12", MID="#2a7a3a", TEXT="#b8ecc8";

function ExportMenu({ events, onClose }) {
  const ts = new Date().toISOString().slice(0,19).replace(/:/g,"-");
  return (
    <div style={{ position:"absolute", top:34, right:0, zIndex:200, background:PANEL, border:`1px solid ${GREEN}44`,
      borderRadius:3, overflow:"hidden", minWidth:160, boxShadow:"0 4px 24px #000a" }}>
      <div style={{ padding:"5px 10px", borderBottom:`1px solid ${BORDER}`, color:MID, fontSize:8, letterSpacing:2 }}>
        [ EXPORT {events.length} EVENTS ]
      </div>
      {[
        { label:"Download JSON", action:()=>{ downloadJSON(events, `geoecon-${ts}.json`); onClose(); } },
        { label:"Download CSV",  action:()=>{ downloadCSV(events,  `geoecon-${ts}.csv`);  onClose(); } },
      ].map(({label,action})=>(
        <div key={label} onClick={action} style={{ padding:"8px 12px", cursor:"pointer", fontSize:10, color:TEXT }}
          onMouseEnter={e=>e.currentTarget.style.background=GREEN+"18"}
          onMouseLeave={e=>e.currentTarget.style.background="transparent"}>{label}</div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const [activeSectors, setActiveSectors] = useState(() => new Set(Object.keys(SECTORS)));
  const [timeFilter, setTimeFilter] = useState("7d");
  const [regionFilter, setRegionFilter] = useState("All");
  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);
  const [blink, setBlink] = useState(true);
  const [showExport, setShowExport] = useState(false);
  const exportRef = useRef(null);

  const { events: allEvents, loading, error, syncing, wsStatus, triggerSync } = useGeoEconData();

  useEffect(()=>{ const iv=setInterval(()=>setBlink(b=>!b), 500); return ()=>clearInterval(iv); }, []);
  useEffect(()=>{
    function handler(e){ if(exportRef.current && !exportRef.current.contains(e.target)) setShowExport(false); }
    document.addEventListener("mousedown", handler);
    return ()=>document.removeEventListener("mousedown", handler);
  }, []);

  const filtered = allEvents.filter(e=>{
    if(!activeSectors.has(e.sector)) return false;
    if(regionFilter!=="All" && e.region!==regionFilter) return false;
    return (Date.now()-new Date(e.ts)) <= TIME_MS[timeFilter];
  });

  const stats = {
    total: filtered.length,
    critical: filtered.filter(e=>e.severity==="critical").length,
    high: filtered.filter(e=>e.severity==="high").length,
    invested: filtered.reduce((s,e)=>s+(Number(e.amount_usd)||0),0),
    nations: new Set(filtered.map(e=>e.country).filter(Boolean)).size,
  };

  const now=new Date();
  const utc = `${now.getUTCFullYear()}-${String(now.getUTCMonth()+1).padStart(2,"0")}-${String(now.getUTCDate()).padStart(2,"0")} ${String(now.getUTCHours()).padStart(2,"0")}:${String(now.getUTCMinutes()).padStart(2,"0")}:${String(now.getUTCSeconds()).padStart(2,"0")} UTC`;

  const regions = ["All","North America","Europe","Asia Pacific","Middle East","Latin America","Africa"];
  const toggleSector = useCallback((s)=> setActiveSectors(p=>{ const n=new Set(p); n.has(s)?n.delete(s):n.add(s); return n; }), []);
  const wsColor = wsStatus==="rest" ? "#ffcc00" : GREEN;

  return (
    <div style={{ fontFamily:"'JetBrains Mono', ui-monospace, monospace", background:BLACK, color:TEXT, width:"100%", height:"100vh",
      display:"flex", flexDirection:"column", overflow:"hidden", fontSize:10, position:"relative" }}>
      <div style={{ position:"fixed", inset:0, pointerEvents:"none", zIndex:999,
        backgroundImage:"repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.07) 2px, rgba(0,0,0,0.07) 4px)" }} />
      <div style={{ position:"fixed", inset:0, pointerEvents:"none", zIndex:998,
        background:"radial-gradient(ellipse 95% 90% at 50% 50%, transparent 58%, rgba(0,0,0,0.72) 100%)" }} />

      {/* Header */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"0 16px", height:38, background:PANEL, borderBottom:`1px solid ${BORDER}` }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <span style={{ color:GREEN, fontSize:18, textShadow:`0 0 12px ${GREEN}` }}>◈</span>
          <div>
            <div style={{ color:GREEN, fontSize:12, letterSpacing:4, fontWeight:700 }}>GEOECON</div>
            <div style={{ color:MID, fontSize:8, letterSpacing:3, marginTop:-1 }}>SIGNALS INTELLIGENCE</div>
          </div>
          <div style={{ width:1, height:22, background:BORDER, marginLeft:4 }} />
          <div style={{ color:DIM, fontSize:9, letterSpacing:1 }}>CLASSIFICATION: UNCLASSIFIED // OPEN SOURCE</div>
        </div>

        <div style={{ display:"flex", alignItems:"center", gap:2 }}>
          {[
            {k:"SIGNALS", v:stats.total, c:GREEN},
            {k:"CRITICAL", v:stats.critical, c:"#ff4444"},
            {k:"HIGH", v:stats.high, c:"#ffcc00"},
            {k:"INVESTED", v:fmtAmt(stats.invested)||"—", c:"#00e5ff"},
            {k:"NATIONS", v:stats.nations, c:GREEN},
          ].map(s=>(
            <div key={s.k} style={{ display:"flex", flexDirection:"column", alignItems:"center", padding:"2px 10px", borderLeft:`1px solid ${BORDER}` }}>
              <div style={{ color:MID, fontSize:7, letterSpacing:2 }}>{s.k}</div>
              <div style={{ color:s.c, fontSize:13, fontWeight:700 }}>{s.v}</div>
            </div>
          ))}

          <div style={{ width:1, height:28, background:BORDER, marginLeft:4 }} />

          <div ref={exportRef} style={{ position:"relative", marginLeft:4 }}>
            <button onClick={()=>setShowExport(v=>!v)} style={{ background: showExport?GREEN+"22":"transparent", border:`1px solid ${showExport?GREEN:BORDER}`,
              borderRadius:2, color: showExport?GREEN:MID, padding:"3px 10px", cursor:"pointer", fontSize:9 }}>
              ⬇ EXPORT
            </button>
            {showExport && <ExportMenu events={filtered} onClose={()=>setShowExport(false)} />}
          </div>

          <button onClick={triggerSync} disabled={syncing} style={{ background:"transparent", border:`1px solid ${syncing?"#ffcc00":BORDER}`,
            borderRadius:2, color: syncing?"#ffcc00":MID, padding:"3px 10px", cursor: syncing?"not-allowed":"pointer", fontSize:9, marginLeft:4 }}>
            {syncing ? "SYNCING…" : "↺ SYNC"}
          </button>

          <div style={{ padding:"0 12px", display:"flex", flexDirection:"column", alignItems:"flex-end", gap:2 }}>
            <div style={{ color:MID, fontSize:8, letterSpacing:2 }}>SYSTEM TIME</div>
            <div style={{ color:GREEN, fontSize:9, letterSpacing:1 }}>{utc}</div>
          </div>

          <div style={{ width:8, height:8, borderRadius:"50%", background:wsColor, boxShadow:`0 0 8px ${wsColor}` }} />
        </div>
      </div>

      {/* Body */}
      <div style={{ display:"flex", flex:1, overflow:"hidden" }}>
        {/* Left */}
        <div style={{ width:175, background:PANEL, borderRight:`1px solid ${BORDER}`, display:"flex", flexDirection:"column", overflow:"hidden" }}>
          <div style={{ padding:"10px 10px 8px", borderBottom:`1px solid ${BORDER}` }}>
            <div style={{ color:MID, fontSize:8, letterSpacing:3, marginBottom:7 }}>[ SECTORS ]</div>
            {Object.entries(SECTORS).map(([key,def])=>{
              const on = activeSectors.has(key);
              const cnt = filtered.filter(e=>e.sector===key).length;
              return (
                <div key={key} onClick={()=>toggleSector(key)} style={{ display:"flex", alignItems:"center", justifyContent:"space-between",
                  padding:"5px 8px", marginBottom:2, cursor:"pointer", borderRadius:2,
                  border:`1px solid ${on?def.color+"44":BORDER}`, background: on?def.color+"0e":"transparent", opacity:on?1:0.35 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                    <span style={{ color:on?def.color:DIM, fontSize:11 }}>{def.glyph}</span>
                    <span style={{ color:on?TEXT:MID, fontSize:9, letterSpacing:1 }}>{def.label}</span>
                  </div>
                  <span style={{ color:def.color, fontSize:9, fontWeight:700, background:def.color+"22", padding:"1px 5px", borderRadius:2 }}>{cnt}</span>
                </div>
              );
            })}
          </div>

          <div style={{ padding:"10px 10px 8px", borderBottom:`1px solid ${BORDER}` }}>
            <div style={{ color:MID, fontSize:8, letterSpacing:3, marginBottom:7 }}>[ WINDOW ]</div>
            <div style={{ display:"flex", flexWrap:"wrap", gap:3 }}>
              {["1h","6h","24h","7d","30d"].map(t=>(
                <div key={t} onClick={()=>setTimeFilter(t)} style={{ padding:"3px 9px", cursor:"pointer", borderRadius:2, fontSize:9,
                  border:`1px solid ${timeFilter===t?GREEN:BORDER}`, background: timeFilter===t?GREEN+"22":"transparent",
                  color: timeFilter===t?GREEN:MID }}>{t}</div>
              ))}
            </div>
          </div>

          <div style={{ padding:"10px 10px 8px", flex:1, overflow:"auto" }}>
            <div style={{ color:MID, fontSize:8, letterSpacing:3, marginBottom:7 }}>[ REGION ]</div>
            {regions.map(r=>(
              <div key={r} onClick={()=>setRegionFilter(r)} style={{ padding:"4px 8px", cursor:"pointer", fontSize:9, marginBottom:1,
                borderLeft:`2px solid ${regionFilter===r?GREEN:"transparent"}`, color: regionFilter===r?GREEN:MID,
                background: regionFilter===r?GREEN+"0a":"transparent" }}>{r}</div>
            ))}
          </div>

          <div style={{ padding:"8px 10px", borderTop:`1px solid ${BORDER}` }}>
            <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:3 }}>
              <div style={{ width:7, height:7, borderRadius:"50%", background: wsColor, boxShadow:`0 0 6px ${wsColor}` }} />
              <span style={{ color:MID, fontSize:8, letterSpacing:1 }}>{wsStatus==="rest" ? "REST MODE" : "LIVE"}</span>
            </div>
            <div style={{ color:DIM, fontSize:8, lineHeight:1.5 }}>
              {loading ? "Loading…" : error ? `Error: ${String(error).slice(0,28)}` : `${allEvents.length} total events`}<br/>
              <span style={{ color:MID }}>{import.meta.env.VITE_API_URL || "localhost:3001"}</span>
            </div>
          </div>
        </div>

        {/* Center map */}
        <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden", background:BLACK }}>
          <div style={{ flex:1, position:"relative", overflow:"hidden" }}>
            {loading && (
              <div style={{ position:"absolute", inset:0, zIndex:50, display:"flex", alignItems:"center", justifyContent:"center", background:"rgba(2,11,4,0.75)" }}>
                <div style={{ color:GREEN, fontSize:12, letterSpacing:4 }}>{blink ? "ACQUIRING SIGNALS…" : "ACQUIRING SIGNALS "}</div>
              </div>
            )}
            <svg viewBox="0 0 960 480" style={{ width:"100%", height:"100%", display:"block" }} preserveAspectRatio="xMidYMid meet">
              {[-60,-30,0,30,60].map(lat=>{
                const y=((90-lat)/180)*480;
                return <line key={`lat${lat}`} x1={0} y1={y} x2={960} y2={y} stroke={lat===0?"#0d3018":"#071a0c"} strokeWidth={lat===0?"0.8":"0.4"} />;
              })}
              {[-120,-60,0,60,120].map(lng=>{
                const x=((lng+180)/360)*960;
                return <line key={`lng${lng}`} x1={x} y1={0} x2={x} y2={480} stroke={lng===0?"#0d3018":"#071a0c"} strokeWidth={lng===0?"0.8":"0.4"} />;
              })}
              {LAND.map((d,i)=>(<path key={i} d={d} fill="#061a0a" stroke="#0d3018" strokeWidth="0.7" strokeLinejoin="round" />))}

              {filtered.filter(e=>e.lat&&e.lng).map(e=>{
                const [x,y]=geo(Number(e.lat), Number(e.lng));
                const col=SECTORS[e.sector]?.color ?? GREEN;
                const r=e.severity==="critical"?7:e.severity==="high"?5.5:4;
                const isSel=selected?.external_id===e.external_id;
                const isHov=hovered===e.external_id;
                return (
                  <g key={e.external_id||e.id} style={{ cursor:"pointer" }}
                    onClick={()=>setSelected(isSel?null:e)}
                    onMouseEnter={()=>setHovered(e.external_id||String(e.id))}
                    onMouseLeave={()=>setHovered(null)}>
                    {(e.severity==="critical"||e.severity==="high") && (
                      <circle cx={x} cy={y} r={r+3} fill="none" stroke={col} strokeWidth="0.6" opacity="0.2">
                        <animate attributeName="r" values={`${r+2};${r+12};${r+2}`} dur={e.severity==="critical"?"1s":"2.2s"} repeatCount="indefinite"/>
                        <animate attributeName="opacity" values="0.4;0;0.4" dur={e.severity==="critical"?"1s":"2.2s"} repeatCount="indefinite"/>
                      </circle>
                    )}
                    <circle cx={x} cy={y} r={r} fill={col+(isHov||isSel?"ff":"dd")} stroke={BLACK} strokeWidth="1.2"
                      style={{ filter:`drop-shadow(0 0 ${isHov?8:4}px ${col})` }} />
                    <text x={x} y={y+0.5} textAnchor="middle" dominantBaseline="middle" fontSize="5.5" fill={BLACK} fontFamily="monospace" fontWeight="900"
                      style={{ pointerEvents:"none", userSelect:"none" }}>{SECTORS[e.sector]?.glyph}</text>
                  </g>
                );
              })}
            </svg>

            <div style={{ position:"absolute", bottom:10, left:10, display:"flex", gap:8, flexWrap:"wrap",
              background:"rgba(2,11,4,0.88)", border:`1px solid ${BORDER}`, borderRadius:2, padding:"5px 10px" }}>
              {Object.entries(SECTORS).map(([k,def])=>(
                <div key={k} style={{ display:"flex", alignItems:"center", gap:4 }}>
                  <span style={{ color:def.color, fontSize:10 }}>{def.glyph}</span>
                  <span style={{ color:MID, fontSize:8 }}>{def.label}</span>
                </div>
              ))}
            </div>

            <div style={{ position:"absolute", bottom:10, right:10, background:"rgba(2,11,4,0.88)", border:`1px solid ${BORDER}`,
              borderRadius:2, padding:"5px 10px", color:MID, fontSize:8, letterSpacing:1, lineHeight:1.6 }}>
              <div>{filtered.filter(e=>e.lat&&e.lng).length} EVENTS PLOTTED</div>
              <div>PROJ: EQUIRECTANGULAR</div>
            </div>
          </div>
        </div>

        {/* Right list */}
        <div style={{ width:255, background:PANEL, borderLeft:`1px solid ${BORDER}`, display:"flex", flexDirection:"column", overflow:"hidden" }}>
          <div style={{ borderBottom:`1px solid ${BORDER}`, padding:12 }}>
            {selected ? (
              <>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:8 }}>
                  <div style={{ display:"flex", gap:6, alignItems:"center" }}>
                    <span style={{ color:SECTORS[selected.sector]?.color, fontSize:16 }}>{SECTORS[selected.sector]?.glyph}</span>
                    <div>
                      <div style={{ color:SECTORS[selected.sector]?.color, fontSize:8, letterSpacing:2 }}>{selected.sector}</div>
                      <div style={{ color:MID, fontSize:7 }}>{selected.layer}</div>
                    </div>
                  </div>
                  <span onClick={()=>setSelected(null)} style={{ color:MID, cursor:"pointer", fontSize:16, lineHeight:1 }}>×</span>
                </div>
                <div style={{ color:TEXT, fontSize:11, lineHeight:1.5, marginBottom:7, fontWeight:600 }}>{selected.title}</div>
                <div style={{ color:MID, fontSize:9, lineHeight:1.5, marginBottom:10 }}>{selected.summary}</div>
                {selected.source_url && (
                  <a href={selected.source_url} target="_blank" rel="noreferrer" style={{ display:"block", color:MID, fontSize:8, wordBreak:"break-all", textDecoration:"none" }}>
                    ↗ open source
                  </a>
                )}
              </>
            ) : (
              <>
                <div style={{ color:MID, fontSize:8, letterSpacing:3, marginBottom:8 }}>[ WHAT YOU'RE SEEING ]</div>
                <div style={{ color:DIM, fontSize:9, lineHeight:1.6 }}>
                  Filters slice the last {timeFilter}.<br/>
                  Tap a dot or event to open details.<br/>
                  ↺ SYNC pulls fresh data now.
                </div>
              </>
            )}
          </div>

          <div style={{ flex:1, overflow:"auto" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 12px 6px",
              position:"sticky", top:0, background:PANEL, zIndex:1, borderBottom:`1px solid ${BORDER}` }}>
              <span style={{ color:MID, fontSize:8, letterSpacing:3 }}>[ SIGNALS ]</span>
              <span style={{ color:DIM, fontSize:8 }}>{filtered.length}</span>
            </div>

            {filtered.slice(0,100).map(e=>{
              const col = SECTORS[e.sector]?.color ?? GREEN;
              const isSel = selected?.external_id===e.external_id;
              return (
                <div key={e.external_id||e.id} onClick={()=>setSelected(isSel?null:e)} style={{ padding:"7px 12px", cursor:"pointer",
                  borderLeft:`2px solid ${isSel?col:"transparent"}`, background: isSel?col+"0e":"transparent", borderBottom:`1px solid ${BORDER}22` }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:2 }}>
                    <div style={{ display:"flex", gap:5, alignItems:"center" }}>
                      <span style={{ color:col, fontSize:10 }}>{SECTORS[e.sector]?.glyph}</span>
                      <span style={{ fontSize:7, padding:"1px 4px", borderRadius:2, letterSpacing:1, background:SEV[e.severity]?.bg, color:SEV[e.severity]?.color }}>
                        {String(e.severity||"").toUpperCase()}
                      </span>
                    </div>
                    <span style={{ color:DIM, fontSize:8 }}>{fmtAge(e.ts)}</span>
                  </div>
                  <div style={{ color:TEXT, fontSize:9.5, lineHeight:1.4, marginBottom:2 }}>{String(e.title||"").slice(0,68)}{String(e.title||"").length>68?"…":""}</div>
                  <div style={{ display:"flex", justifyContent:"space-between" }}>
                    <span style={{ color:DIM, fontSize:8 }}>{e.source_name}</span>
                    {e.amount_usd && <span style={{ color:"#00e5ff", fontSize:8, fontWeight:700 }}>{fmtAmt(Number(e.amount_usd))}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <style>{`
        * { box-sizing:border-box; }
        ::-webkit-scrollbar { width:3px; }
        ::-webkit-scrollbar-track { background:${BLACK}; }
        ::-webkit-scrollbar-thumb { background:${BORDER}; border-radius:2px; }
        button { font-family: inherit; }
      `}</style>
    </div>
  );
}
