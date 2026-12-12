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
