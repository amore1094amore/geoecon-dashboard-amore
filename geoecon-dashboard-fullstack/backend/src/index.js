/**
 * GeoEcon Intel — Backend API (minimal, deploy-friendly)
 * Express + node-cron
 * In-memory store (no DB) to keep setup simple.
 */
import "dotenv/config";
import express from "express";
import cors from "cors";
import cron from "node-cron";

import { syncAll, quickSyncRSS } from "./sources/aggregator.js";
import { store } from "./store.js";

const app = express();
const PORT = process.env.PORT ?? 3001;

app.use(cors({ origin: process.env.FRONTEND_URL ?? "*" }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, name: "geoecon-backend", now: new Date().toISOString(), events: store.events.length });
});

app.get("/api/events", (req, res) => {
  const { sector, region, since, limit } = req.query;

  const sinceDate = since ? new Date(String(since)) : new Date(Date.now() - 7 * 86400000);
  const lim = Math.min(Number(limit ?? 500), 2000);

  let events = store.events
    .filter(e => !sector || String(e.sector) === String(sector))
    .filter(e => !region || String(e.region) === String(region))
    .filter(e => new Date(e.ts) >= sinceDate)
    .sort((a,b) => new Date(b.ts) - new Date(a.ts))
    .slice(0, lim);

  res.json({ ok: true, events });
});

app.get("/api/stats", (_req, res) => {
  const ev = store.events;
  const stats = {
    total: ev.length,
    by_sector: ev.reduce((m,e)=> (m[e.sector]=(m[e.sector]||0)+1, m), {}),
    by_severity: ev.reduce((m,e)=> (m[e.severity]=(m[e.severity]||0)+1, m), {}),
    updated_at: store.updatedAt,
  };
  res.json({ ok: true, stats });
});

app.post("/api/sync", async (_req, res) => {
  try {
    const result = await syncAll();
    res.json({ ok: true, result });
  } catch (err) {
    res.status(500).json({ ok: false, error: err?.message || String(err) });
  }
});

// ---- Schedules ----
// RSS quick refresh every 30 minutes
cron.schedule("*/30 * * * *", async () => {
  try {
    await quickSyncRSS();
  } catch (e) {
    console.error("[CRON] quickSyncRSS failed:", e?.message || e);
  }
});

// Full sync every 6 hours
cron.schedule("0 */6 * * *", async () => {
  try {
    await syncAll();
  } catch (e) {
    console.error("[CRON] syncAll failed:", e?.message || e);
  }
});

// Initial sync on boot (non-blocking)
setTimeout(() => {
  syncAll().catch(e => console.error("[BOOT] syncAll failed:", e?.message || e));
}, 2500);

app.listen(PORT, () => {
  console.log(`[GeoEcon Backend] listening on :${PORT}`);
});
