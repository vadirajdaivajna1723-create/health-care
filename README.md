# MediCare AI – Smart Healthcare Assistant

This project is cleanly separated into **two independent folders**:

- **`frontend/`** — React + Vite + Tailwind CSS + Firebase client SDK
- **`backend/`** — Secure Express API server (Google Gemini AI & Vision OCR, OpenFDA, NIH RxNorm, Google Maps / OpenStreetMap)

## Folder Structure

```text
health care/
├── frontend/
│   ├── src/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── .env              # VITE_* keys (Firebase, Google Maps)
│   └── .env.example
├── backend/
│   ├── index.js          # Secure Express API server
│   ├── package.json
│   ├── .env              # Secret keys (GEMINI_API_KEY, etc.)
│   └── .env.example
└── README.md
```

## How to Run Separately

### 1. Start Backend (`http://localhost:3001`)
```powershell
cd backend
npm.cmd install
npm.cmd start
```

### 2. Start Frontend (`http://localhost:5173`)
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

## Environment Variables
- Put **`GEMINI_API_KEY`** (starts with `AIza...` from https://aistudio.google.com/apikey) inside **`backend/.env`** — never inside `frontend/.env`.
- Put optional **`VITE_FIREBASE_*`** and **`VITE_GOOGLE_MAPS_API_KEY`** inside **`frontend/.env`**.
