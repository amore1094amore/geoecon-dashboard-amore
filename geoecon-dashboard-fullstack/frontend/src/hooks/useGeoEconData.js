import { useState, useEffect, useCallback } from "react";

const API = import.meta.env.VITE_API_URL || "";

function dedupKey(e) { return e.external_id || String(e.id); }

export function useGeoEconData({ sector=null, region=null, since=null } = {}) {
  const [eventsMap, setEventsMap] = useState(() => new Map());
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [wsStatus] = useState("rest"); // no websocket in minimal backend
  const [newIds] = useState(() => new Set());

  const fetchEvents = useCallback(async () => {
    const params = new URLSearchParams();
    params.set("limit","800");
    if (sector) params.set("sector", sector);
    if (region) params.set("region", region);
    const sinceDate = since ? new Date(since) : new Date(Date.now() - 7*86400000);
    params.set("since", sinceDate.toISOString());

    try {
      const res = await fetch(`${API}/api/events?${params.toString()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Unknown error");
      setEventsMap(() => {
        const m = new Map();
        for (const e of data.events) m.set(dedupKey(e), e);
        return m;
      });
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [sector, region, since]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(`${API}/api/stats`);
      const data = await res.json();
      if (data.ok) setStats(data.stats);
    } catch {}
  }, []);

  useEffect(() => { fetchEvents(); fetchStats(); }, [fetchEvents, fetchStats]);

  const triggerSync = useCallback(async () => {
    setSyncing(true);
    try {
      await fetch(`${API}/api/sync`, { method:"POST" });
      await fetchEvents();
      await fetchStats();
    } catch (err) {
      setError(err.message);
    } finally {
      setSyncing(false);
    }
  }, [fetchEvents, fetchStats]);

  const events = Array.from(eventsMap.values()).sort((a,b)=> new Date(b.ts)-new Date(a.ts));

  return { events, stats, loading, error, syncing, wsStatus, newIds, triggerSync, refetch: fetchEvents };
}
