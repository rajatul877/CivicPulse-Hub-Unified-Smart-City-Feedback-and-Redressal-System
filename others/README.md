# CivicPulse Hub — Monorepo (Auxiliary docs)

This `others/` folder contains non-application assets and repo-level tooling:

- `.vscode/` — editor settings
- `docs/` — setup and backend guides
- `node_modules/` — local install (moved here if present)
- `docker-compose.yml` — compose to run MySQL, backend, frontend for development
- `.gitignore` — repository ignore rules

How this repo is organized

- `/frontend` — Next.js application (use `npm`)
- `/backend` — Spring Boot application (Maven)
- `/others` — editor configs, docs, docker compose and misc assets

Running the project

1) Start services with Docker Compose (from repo root):

```powershell
cd others
docker-compose up
```

2) Frontend (development):

```powershell
cd frontend
npm install
npm run dev
```

3) Backend (development):

```powershell
cd backend
mvn spring-boot:run
```

Notes
- `docker-compose.yml` references `../frontend` and `../backend` using relative mounts; start it from `others` or adjust paths when running from another folder.
- Keep secrets out of VCS: copy `.env.example` files and fill in credentials in `frontend/` and `backend/`.
# CivicPulse Hub (Monorepo)

This repository is organized as a monorepo with separate `frontend` and `backend` projects.

Quick start

- Frontend (Next.js)
  - Files live under `frontend/`.
  - Install and run using npm:

```powershell
cd frontend
npm install
npm run dev
```

- Backend (Spring Boot)
  - Backend lives in `backend/`.
  - Build and run with Maven:

```powershell
cd backend
mvn spring-boot:run
```

Notes
- Copy `frontend/.env.example` → `frontend/.env` and `backend/.env.example` → `backend/.env` and update secrets.
- Use the provided `docker-compose.yml` to run MySQL + backend + frontend for local development.

See `backend/README.md` for backend-specific instructions and DB import steps.
