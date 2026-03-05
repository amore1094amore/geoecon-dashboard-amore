/**
 * IMF Data API (basic)
 * Uses IMF SDMX JSON endpoint (no auth).
 * Note: IMF API surfaces are a bit inconsistent; this is a pragmatic starter.
 *
 * We fetch inflation (PCPIPCH) and real GDP growth (NGDP_RPCH) for a few economies.
 */
import { classifyFromIndicator } from "../classifier.js";
import { geoForCountry } from "../geo.js";

const INDICATORS = [
  { code: "PCPIPCH", label: "Inflation (CPI, %)" },
  { code: "NGDP_RPCH", label: "Real GDP growth (%)" },
];

const COUNTRIES = [
  "USA","CAN","MEX","BRA","ARG","CHL","DEU","FRA","GBR","TUR","JPN","CHN","IND","SGP","SAU","ARE","QAT","EGY"
];

// ISO3 to display name (minimal)
const ISO3_NAME = {
  USA:"United States", CAN:"Canada", MEX:"Mexico", BRA:"Brazil", ARG:"Argentina", CHL:"Chile",
  DEU:"Germany", FRA:"France", GBR:"United Kingdom", TUR:"Turkey",
  JPN:"Japan", CHN:"China", IND:"India", SGP:"Singapore",
  SAU:"Saudi Arabia", ARE:"United Arab Emirates", QAT:"Qatar", EGY:"Egypt"
};

// IMF SDMX: CompactData/IFS/... may work, but varies. We'll use a "best effort" approach.
async function fetchIMFSeries(indicator, iso3) {
  // Example (may change): https://dataservices.imf.org/REST/SDMX_JSON.svc/CompactData/IFS/M..PCPIPCH.A?startPeriod=2022&endPeriod=2026
  const url = `https://dataservices.imf.org/REST/SDMX_JSON.svc/CompactData/IFS/${iso3}..${indicator}.A?startPeriod=2022&endPeriod=2026`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`IMF HTTP ${res.status}`);
  const data = await res.json();
  // Navigate carefully
  const series = data?.CompactData?.DataSet?.Series;
  const obs = series?.Obs;
  if (!obs) return null;
  const last = Array.isArray(obs) ? obs[obs.length - 1] : obs;
  const year = last?.["@TIME_PERIOD"];
  const val  = Number(last?.["@OBS_VALUE"]);
  if (!year || Number.isNaN(val)) return null;
  return { year, val };
}

export async function fetchIMFEvents() {
  const out = [];
  for (const ind of INDICATORS) {
    for (const iso3 of COUNTRIES) {
      try {
        const r = await fetchIMFSeries(ind.code, iso3);
        if (!r) continue;
        const country = ISO3_NAME[iso3] || iso3;
        const geo = geoForCountry(country);
        const title = `IMF: ${country} — ${ind.label} latest ${r.year}`;
        const summary = `Latest annual value: ${r.val}. Source: IMF (IFS).`;
        const { sector, layer, severity } = classifyFromIndicator({ source: "IMF", indicator: ind.code, title });
        out.push({
          id: `imf-${iso3}-${ind.code}-${r.year}`,
          external_id: `imf-${iso3}-${ind.code}-${r.year}`,
          ts: new Date().toISOString(),
          title,
          summary,
          country,
          region: geo?.region ?? null,
          sector,
          layer,
          severity,
          amount_usd: null,
          source_name: "IMF",
          source_url: "https://dataservices.imf.org/",
          lat: geo?.lat ?? null,
          lng: geo?.lng ?? null,
          tags: ["imf", ind.code.toLowerCase()],
        });
      } catch (e) {
        // ignore individual failures; IMF endpoints sometimes fail per series
      }
    }
  }
  return out;
}
