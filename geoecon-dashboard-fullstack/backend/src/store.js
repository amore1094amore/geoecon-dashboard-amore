/**
 * In-memory event store.
 * Events are de-duplicated by external_id.
 */
export const store = {
  events: [],
  byId: new Map(),
  updatedAt: new Date().toISOString(),
};

export function upsertMany(events = []) {
  let added = 0;
  for (const e of events) {
    const key = e.external_id || String(e.id);
    if (!store.byId.has(key)) added += 1;
    store.byId.set(key, e);
  }
  store.events = Array.from(store.byId.values());
  store.updatedAt = new Date().toISOString();
  return { added, total: store.events.length };
}
