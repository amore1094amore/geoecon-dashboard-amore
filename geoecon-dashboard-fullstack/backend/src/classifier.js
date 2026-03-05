/**
 * Minimal classifier for sectors/layers/severity from indicator/source.
 * You can refine this later; keeps things simple & reliable.
 */
export function classifyFromIndicator({ source, indicator, title, amount_usd }) {
  const t = (title || "").toLowerCase();
  const src = (source || "").toLowerCase();
  const ind = (indicator || "").toLowerCase();

  // Default taxonomy
  let sector = "ECONOMY";
  let layer  = "Macro";
  let severity = "medium";

  // Investments
  if (src.includes("swf") || t.includes("investment") || t.includes("acquires") || t.includes("fund") || amount_usd) {
    sector = "INVESTMENTS";
    layer  = "Sovereign Wealth Funds";
    severity = amount_usd && amount_usd >= 10e9 ? "high" : "medium";
  }

  // Supply chain (news-y)
  if (t.includes("port") || t.includes("shipping") || t.includes("suez") || t.includes("canal") || t.includes("logistics") || t.includes("container")) {
    sector = "SUPPLY_CHAIN";
    layer  = "Trade Routes & Ports";
    severity = t.includes("down") || t.includes("attack") ? "high" : "medium";
  }

  // Risk (placeholder from RSS keywords)
  if (t.includes("sanction") || t.includes("war") || t.includes("attack") || t.includes("cyber") || t.includes("outage")) {
    sector = "RISK";
    layer  = "Geopolitical/Cyber";
    severity = t.includes("critical") ? "critical" : "high";
  }

  // Economics from indicators
  if (src.includes("imf") || src.includes("world bank") || src.includes("fred")) {
    sector = "ECONOMY";
    if (ind.includes("infl") || t.includes("inflation") || ind.includes("cpi")) layer = "Inflation";
    if (ind.includes("gdp") || t.includes("gdp")) layer = "GDP";
    if (t.includes("rate") || t.includes("interest") || ind.includes("rate")) layer = "Central Bank Rates";
    if (t.includes("vix") || t.includes("volatility")) layer = "Volatility";
    severity = (layer === "Volatility") ? "high" : "medium";
  }

  return { sector, layer, severity };
}

export function parseMoneyUSD(text) {
  if (!text) return null;
  const s = String(text);
  // crude: $40B, $2.5bn, 40 billion dollars
  const m = s.match(/\$\s?([0-9]+(?:\.[0-9]+)?)\s?(t|trillion|b|bn|billion|m|mm|million)?/i);
  if (!m) return null;
  const n = Number(m[1]);
  const u = (m[2] || "").toLowerCase();
  if (u.startsWith("t") || u.includes("trillion")) return n * 1e12;
  if (u.startsWith("b") || u.includes("billion") || u === "bn") return n * 1e9;
  if (u.startsWith("m") || u.includes("million") || u === "mm") return n * 1e6;
  return n;
}
