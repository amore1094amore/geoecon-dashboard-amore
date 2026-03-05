import { upsertMany } from "../store.js";
import { fetchIMFEvents } from "./imf.js";
import { fetchWorldBankEvents } from "./worldbank.js";
import { fetchFREDEvents } from "./fred.js";
import { fetchRSSEvents } from "./rss.js";

export async function quickSyncRSS() {
  const rss = await fetchRSSEvents();
  return upsertMany(rss);
}

export async function syncAll() {
  const [imf, wb, fred, rss] = await Promise.all([
    fetchIMFEvents().catch(()=>[]),
    fetchWorldBankEvents().catch(()=>[]),
    fetchFREDEvents().catch(()=>[]),
    fetchRSSEvents().catch(()=>[]),
  ]);
  const merged = [...rss, ...fred, ...imf, ...wb];
  return upsertMany(merged);
}
