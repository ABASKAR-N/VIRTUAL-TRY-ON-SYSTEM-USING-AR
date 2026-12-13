# Virtual Try-On System Using AR

An interactive virtual fashion experience that uses browser camera input, MediaPipe face and pose tracking, and a Next.js interface to overlay eyewear and clothing onto live or uploaded images.

**Live demo:** https://virtual-try-on-system-using-ar.vercel.app/

## Features

- Real-time face tracking for eyewear placement
- Pose tracking for tops, bottoms, and complete outfit overlays
- Live camera and uploaded-photo modes
- Eyewear, top, bottom, and outfit catalogs
- Color variants, size selection, and fit calibration
- Camera filters and an interactive before/after split view
- Snapshot capture and lookbook saving
- Shopping cart and item recommendations
- FastAPI catalog and recommendation endpoints

## Tech Stack

### Frontend

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- MediaPipe Tasks Vision
- Three.js and React Three Fiber

### Backend

- Python
- FastAPI
- Uvicorn

## Project Structure

```text
.
├── frontend/   # Next.js virtual try-on application
├── backend/    # FastAPI catalog and recommendation service
└── vercel.json # Vercel multi-service deployment configuration
```

## Getting Started

### Prerequisites

- Node.js 18 or newer
- npm
- Python 3.10 or newer

### Run the Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000`. Interactive API documentation will be available at `http://localhost:8000/docs`.

### Run the Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in a browser and allow camera access when prompted.

## Available Scripts

Run these commands from the `frontend` directory:

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Next.js development server |
| `npm run build` | Creates a production build |
| `npm run start` | Starts the production server |
| `npm run lint` | Runs ESLint |

## API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/` | Returns API status |
| `GET` | `/health` | Returns service health and catalog size |
| `GET` | `/catalog` | Returns the complete catalog |
| `GET` | `/catalog/{category}` | Returns items in a category |
| `GET` | `/item/{item_id}` | Returns a specific catalog item |
| `GET` | `/recommend/{item_id}` | Returns related recommendations |
| `GET` | `/search?q={query}` | Searches catalog items |

Supported catalog categories are `eyewear`, `tops`, `bottoms`, and `outfits`.

## Deployment

The repository includes `vercel.json` for deploying the frontend and FastAPI backend as separate Vercel services. The frontend application is hosted as the public entry point.

