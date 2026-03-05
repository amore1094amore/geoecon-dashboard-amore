/**
 * FRED API (requires key)
 * We fetch a few macro series (rates, VIX, USD index proxy).
 */
import { classifyFromIndicator } from "../classifier.js";

const BASE = "https://api.stlouisfed.org/fred";

const SERIES = [
  { id: "FEDFUNDS", title: "Fed Funds Rate" },
  { id: "DGS10", title: "US 10Y Treasury" },
  { id: "VIXCLS", title: "VIX" },
  { id: "CPIAUCSL", title: "US CPI Index" },
];

async function fredLatest(seriesId, apiKey) {
  const url = `${BASE}/series/observations?series_id=${encodeURIComponent(seriesId)}&api_key=${encodeURIComponent(apiKey)}&file_type=json&sort_order=desc&limit=1`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`FRED HTTP ${res.status}`);
  const data = await res.json();
  const obs = data?.observations?.[0];
  if (!obs) return null;
  const value = Number(obs.value);
  if (Number.isNaN(value)) return null;
  return { date: obs.date, value };
}

export async function fetchFREDEvents() {
  const apiKey = process.env.FRED_API_KEY;
  if (!apiKey || apiKey === "YOUR_FRED_KEY") return [];

  const out = [];
  for (const s of SERIES) {
    try {
      const r = await fredLatest(s.id, apiKey);
      if (!r) continue;
      const title = `FRED: ${s.title} latest ${r.date}`;
      const summary = `Latest value: ${r.value}. Source: FRED (${s.id}).`;
      const { sector, layer, severity } = classifyFromIndicator({ source: "FRED", indicator: s.id, title });
      out.push({
        id: `fred-${s.id}-${r.date}`,
        external_id: `fred-${s.id}-${r.date}`,
        ts: new Date().toISOString(),
        title,
        summary,
        country: "United States",
        region: "North America",
        sector,
        layer,
        severity: s.id === "VIXCLS" && r.value >= 25 ? "high" : severity,
        amount_usd: null,
        source_name: "FRED",
        source_url: "https://fred.stlouisfed.org/",
        lat: 38.895,
        lng: -77.036,
        tags: ["fred", s.id.toLowerCase()],
      });
    } catch (e) {
      // ignore
    }
  }
  return out;
}
