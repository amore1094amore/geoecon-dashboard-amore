# GeoEcon Dashboard (Fullstack) — Online link version

You said you want:
- A/B/C/D layers (Economy, Investments, Supply chain, Risk)
- Sources: IMF, World Bank, FRED, Reuters, Global SWF
- World Monitor style map dashboard
- One online link

This ZIP includes:
- /backend (deploy on Railway)
- /frontend (deploy on Vercel)

## Deploy WITHOUT installing anything (browser-only)
1) Create a GitHub repo (web) and upload this code (or import ZIP).
2) Railway: New Project → Deploy from GitHub → select repo → root directory `backend`
   - Add env: FRED_API_KEY
   - Optional: REUTERS_RSS / GLOBAL_SWF_RSS
   - Copy the public URL (backend)
3) Vercel: New Project → Import from GitHub → root directory `frontend`
   - Add env: VITE_API_URL = <your Railway URL>
   - Deploy
4) Open your Vercel URL — that's your shareable dashboard link.

## Notes
- This backend uses in-memory storage to keep setup simple.
- If you need persistence + higher reliability, we can switch to Postgres later.
