export function downloadJSON(events, filename="geoecon-export.json") {
  const blob = new Blob([JSON.stringify(events, null, 2)], { type:"application/json" });
  triggerDownload(blob, filename);
}

export function downloadCSV(events, filename="geoecon-export.csv") {
  const COLS = ["id","external_id","ts","title","sector","layer","severity","country","region","amount_usd","source_name","lat","lng","tags","source_url"];
  const esc = (v) => {
    if (v == null) return "";
    const s = Array.isArray(v) ? v.join("|") : String(v);
    if (s.includes(",") || s.includes('"') || s.includes("\n")) return `"${s.replace(/"/g,'""')}"`;
    return s;
  };
  const rows = [COLS.join(","), ...events.map(e => COLS.map(c => esc(e[c])).join(","))];
  const blob = new Blob([rows.join("\n")], { type:"text/csv;charset=utf-8;" });
  triggerDownload(blob, filename);
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
