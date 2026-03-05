/**
 * World Bank API (no auth)
 * Fetch a small set of indicators for a few countries.
 */
import { classifyFromIndicator } from "../classifier.js";
import { geoForCountry } from "../geo.js";

const INDICATORS = [
  { code: "FP.CPI.TOTL.ZG", label: "Inflation, consumer prices (annual %)" },
  { code: "NY.GDP.MKTP.CD", label: "GDP (current US$)" },
  { code: "BX.KLT.DINV.CD.WD", label: "FDI, net inflows (BoP, current US$)" },
];

const COUNTRIES = [
  { wb: "USA", name: "United States" },
  { wb: "CAN", name: "Canada" },
  { wb: "MEX", name: "Mexico" },
  { wb: "BRA", name: "Brazil" },
  { wb: "ARG", name: "Argentina" },
  { wb: "CHL", name: "Chile" },
  { wb: "DEU", name: "Germany" },
  { wb: "FRA", name: "France" },
  { wb: "GBR", name: "United Kingdom" },
  { wb: "TUR", name: "Turkey" },
  { wb: "JPN", name: "Japan" },
  { wb: "CHN", name: "China" },
  { wb: "IND", name: "India" },
  { wb: "SGP", name: "Singapore" },
  { wb: "SAU", name: "Saudi Arabia" },
  { wb: "ARE", name: "United Arab Emirates" },
  { wb: "QAT", name: "Qatar" },
  { wb: "EGY", name: "Egypt" },
];

async function fetchWB(indicator, country) {
  const url = `https://api.worldbank.org/v2/country/${country}/indicator/${indicator}?format=json&per_page=60`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`WB HTTP ${res.status}`);
  const data = await res.json();
  const rows = data?.[1];
  if (!Array.isArray(rows)) return null;
  const last = rows.find(r => r?.value != null);
  if (!last) return null;
  return { year: last.date, value: Number(last.value) };
}

export async function fetchWorldBankEvents() {
  const out = [];
  for (const ind of INDICATORS) {
    for (const c of COUNTRIES) {
      try {
        const r = await fetchWB(ind.code, c.wb);
        if (!r || Number.isNaN(r.value)) continue;
        const geo = geoForCountry(c.name);
        const title = `World Bank: ${c.name} — ${ind.label} latest ${r.year}`;
        const summary = `Latest available value: ${r.value}. Source: World Bank.`;
        const { sector, layer, severity } = classifyFromIndicator({ source: "World Bank", indicator: ind.code, title });
        out.push({
          id: `wb-${c.wb}-${ind.code}-${r.year}`,
          external_id: `wb-${c.wb}-${ind.code}-${r.year}`,
          ts: new Date().toISOString(),
          title,
          summary,
          country: c.name,
          region: geo?.region ?? null,
          sector,
          layer,
          severity,
          amount_usd: ind.code.includes("CD") ? r.value : null,
          source_name: "World Bank",
          source_url: "https://api.worldbank.org/",
          lat: geo?.lat ?? null,
          lng: geo?.lng ?? null,
          tags: ["worldbank", ind.code.toLowerCase()],
        });
      } catch (e) {
        // ignore
      }
    }
  }
  return out;
}
