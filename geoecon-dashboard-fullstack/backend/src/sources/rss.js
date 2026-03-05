/**
 * RSS ingestion: Reuters + Global SWF (configurable via env).
 * Note: RSS URLs can break; treat as replaceable config.
 */
import Parser from "rss-parser";
import { parseMoneyUSD, classifyFromIndicator } from "../classifier.js";

const parser = new Parser({
  timeout: 15000,
  headers: { "User-Agent": "GeoEconDashboard/1.0 (+open-source)" }
});

function pick(item) {
  return {
    title: item?.title ?? "",
    link: item?.link ?? "",
    pubDate: item?.pubDate ?? item?.isoDate ?? null,
    contentSnippet: item?.contentSnippet ?? item?.content ?? "",
  };
}

export async function fetchRSSEvents() {
  const feeds = [
    { name: "Reuters", url: process.env.REUTERS_RSS, tag: "reuters" },
    { name: "Global SWF", url: process.env.GLOBAL_SWF_RSS, tag: "globalswf" },
  ].filter(f => !!f.url);

  const out = [];
  for (const f of feeds) {
    try {
      const feed = await parser.parseURL(f.url);
      const items = (feed?.items ?? []).slice(0, 30).map(pick);

      for (const it of items) {
        const amount = parseMoneyUSD(it.title + " " + it.contentSnippet);
        const { sector, layer, severity } = classifyFromIndicator({
          source: f.name,
          indicator: "",
          title: it.title,
          amount_usd: amount
        });

        out.push({
          id: `${f.tag}-${Buffer.from(it.link || it.title).toString("base64").slice(0,24)}`,
          external_id: `${f.tag}-${it.link || it.title}`,
          ts: (it.pubDate ? new Date(it.pubDate).toISOString() : new Date().toISOString()),
          title: it.title,
          summary: (it.contentSnippet || "").slice(0, 220),
          country: null,
          region: null,
          sector,
          layer,
          severity,
          amount_usd: amount,
          source_name: f.name,
          source_url: it.link || null,
          lat: null,
          lng: null,
          tags: [f.tag],
        });
      }
    } catch (e) {
      console.error("[RSS] failed:", f.name, e?.message || e);
    }
  }
  return out;
}
