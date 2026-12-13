# Aura Virtual Try-On

This repository contains a Next.js frontend and a FastAPI backend. Deploy them as separate services: Vercel hosts the frontend, and Render hosts the API.

## Deploy the API to Render

1. In Render, create a **Blueprint** from this GitHub repository. Render reads `render.yaml` and deploys the `aura-virtual-try-on-api` web service.
2. Set the service's `FRONTEND_ORIGINS` environment variable to the Vercel production URL, such as `https://your-project.vercel.app`. Add any Vercel preview origins as comma-separated URLs if previews need API access.
3. Wait for the service to become healthy at `/health`; copy its public service URL.

## Deploy the frontend to Vercel

1. Import this repository as a new Vercel project.
2. In **Configure Project**, set **Root Directory** to `frontend`. This is required because the Next.js app is nested under `frontend/`.
3. Set **Framework Preset** to **Next.js** and add the environment variable `NEXT_PUBLIC_API_URL` with the public Render service URL (no trailing slash). Make it available to Production and Preview as needed.
4. Click **Deploy**. If the project was already imported, update the Root Directory and environment variable in **Project Settings**, then redeploy.

The frontend uses `http://localhost:8000` as its API URL only during local development. In production, it reports a missing API URL instead of silently attempting to call localhost.

For local development, create `frontend/.env.local` from `frontend/.env.example` and set `NEXT_PUBLIC_API_URL=http://localhost:8000`. Set the backend's `FRONTEND_ORIGINS` to `http://localhost:3000` (the default) when running locally.
