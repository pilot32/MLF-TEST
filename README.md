# Migration Onboarding Portal

Onboarding setup for the MLF.

## Project structure

- `frontend/` — React application powered by Vite.
- `backend/` — Express API running on Node.js.

## Getting started

Install dependencies and run each app in a separate terminal:

```sh
cd frontend
npm install
npm run dev
```

```sh
cd backend
npm install
npm run dev
```

The backend listens on port `3000` by default and exposes `GET /api/health`.
Set the `PORT` environment variable to use a different port.

The project is licensed under the MIT License; see [LICENSE](LICENSE).
