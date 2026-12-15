# Migration Onboarding Portal

Full-stack questionnaire and contract onboarding portal for migration clients.

## Project structure

- `frontend/` — React, Vite, and React Router admin and client portal.
- `backend/` — Express, MongoDB/Mongoose, PDFKit, and Brevo transactional email API.

## Setup

Copy `backend/.env.example` to `backend/.env` and `frontend/.env` to `frontend/.env`, then configure MongoDB and Brevo. Put your Brevo API key in `RESEND_API_KEY`; that environment variable name is retained for compatibility.

Install and run from separate terminals:

```sh
cd backend
npm install
npm run dev
```

```sh
cd frontend
npm install
npm run dev
```

The backend defaults to `http://localhost:5000`. The frontend defaults to `http://localhost:5173`.

Email send attempts are recorded per intake and shown in its Admin detail page, including To, CC, and BCC recipients. An accepted status means Brevo accepted the message; it does not guarantee inbox delivery.

## Deployment

Deploy `frontend/` as the Vercel project root so its rewrite config serves the React app for direct route refreshes. Set the frontend's `VITE_API_URL` to the deployed backend URL ending in `/api`. On the backend, set `CLIENT_URL` to the frontend URL (used for portal invite links) and `CORS_ORIGINS` to a comma-separated list of allowed frontend origins, including any Vercel preview origins you use.
