# Task Board Frontend

The React, TypeScript and Vite frontend is part of the full-stack project. For local setup, API configuration, the TanStack Query/DB integration strategy, validation commands and deployment instructions, see the [project README](../README.md).

Run the frontend from this directory:

```powershell
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Set `VITE_API_BASE_URL` to the deployed backend origin ending in `/api` for a production build. Leave it empty for local development to use the Vite API proxy.
