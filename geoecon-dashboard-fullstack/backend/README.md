# GeoEcon Backend (API)

This backend aggregates events from:
- IMF (public API)
- World Bank (public API)
- FRED (requires API key)
- Reuters RSS (configurable)
- Global SWF RSS (configurable)

## Local run
1) cd backend
2) cp .env.example .env (fill FRED_API_KEY)
3) npm install
4) npm start
API: http://localhost:3001/api/health

## Deploy (Railway)
- Create a new Railway project from this `backend` folder.
- Set env vars:
  - FRED_API_KEY
  - FRONTEND_URL (optional)
  - REUTERS_RSS / GLOBAL_SWF_RSS (optional)
- Railway will expose a public URL, e.g. https://geoecon-backend-production.up.railway.app
