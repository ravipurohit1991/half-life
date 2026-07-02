# Half-Life — an Epistemic Portfolio

A full-stack personal tool that treats your beliefs as **perishable inventory** instead of static notes. You record a claim, assign it a confidence score, and the app prompts you to re-rate it on a cadence you choose. Over time it shows you:

- **Calibration** — were your 90% beliefs actually right 90% of the time?
- **Decay** — how does your confidence drift as beliefs age without being reviewed?
- **Staleness** — which claims are overdue for a fresh look?
- **Churn** — which beliefs flipped, and what evidence flipped them?

Half-Life is intentionally small: it is not a note-taking app, not a task tracker, not a dashboard widget. It is a new habit mechanic — **periodic re-rating** — designed to make your own assumptions visible and measurable.

## What makes it different?

Most knowledge tools help you collect. Half-Life helps you *tend*. The key interaction is simple:

1. Write down a claim you are acting on.
2. Assign confidence (0–100%) and evidence.
3. Set a review cadence.
4. When the review date arrives, re-rate the claim.

That repeated gesture produces a time-series of your own confidence, which the app turns into calibration and decay views you cannot get from a notebook or a spreadsheet.

## Screenshots

All shots below are from the seeded demo portfolio (12 beliefs across product, engineering, growth, sales, hiring, fundraising, and market categories).

| Login | Dashboard |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Dashboard](docs/screenshots/dashboard.png) |

| Belief list | Belief detail |
|---|---|
| ![Beliefs](docs/screenshots/beliefs.png) | ![Belief detail](docs/screenshots/belief-detail.png) |

## Tech stack

- **Backend:** Python 3.12, FastAPI, SQLModel, Pydantic Settings, JWT auth, bcrypt.
- **Frontend:** React 18, TypeScript, Vite, Fluent UI v9.
- **Database:** SQLite by default (zero-friction local runs); Postgres supported via `DATABASE_URL`.
- **Packaging:** `pyproject.toml`, `package.json`, Docker Compose.
- **Tooling:** black, ruff, isort in `.vscode/settings.json`.

## Quick start

### 1. Clone and install the backend

```bash
git clone https://github.com/ravipurohit1991/halflife.git
cd halflife

python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
python -m pip install -e ".[dev]"
```

### 2. Seed the demo user and data

```bash
cd backend
python -m app.seed
```

This creates the demo account **demo@halflife.local / demo1234** with a believable portfolio of beliefs and review history.

### 3. Run the backend

```bash
python -m uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

### 4. Install and run the frontend

```bash
cd ../frontend
npm install
npm run dev
```

Open http://localhost:5173 and sign in with the demo credentials above.

## Docker Compose

```bash
# From the project root
mkdir -p data
cp .env.example .env
docker compose up --build
```

The frontend proxy is configured in `vite.config.ts` for development. For Docker the production frontend image serves the built app directly.

## Running tests

```bash
cd backend
python -m pytest -q
python -m ruff check app tests
python -m black --check app tests
python -m isort --check-only --profile black app tests
```

Frontend type check:

```bash
cd frontend
npm run typecheck
npm run build
```

## Project layout

```
halflife/
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI entrypoint
│   │   ├── config.py               # pydantic-settings
│   │   ├── database.py             # SQLModel engine + sessions
│   │   ├── models.py                 # User, Belief, Review
│   │   ├── schemas.py                # Pydantic request/response types
│   │   ├── security.py               # bcrypt + JWT
│   │   ├── crud.py                   # business logic + stats
│   │   ├── api/                      # routes: auth, beliefs, reviews, stats
│   │   └── seed.py                   # demo data
│   ├── tests/                        # pytest smoke tests
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/                      # client + types
│   │   ├── auth/                     # AuthContext
│   │   ├── components/               # Layout, CalibrationChart, DecayChart
│   │   └── pages/                    # Login, Dashboard, Beliefs, BeliefDetail
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── Dockerfile
├── pyproject.toml
├── docker-compose.yml
├── .env.example
├── .vscode/settings.json
└── LICENSE
```

## Configuration

Copy `.env.example` to `.env` and adjust:

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./data/halflife.db` | SQLite file or Postgres |
| `SECRET_KEY` | change-me... | JWT signing secret |
| `ALLOW_NEW_REGISTRATIONS` | `true` | Set to `false` to lock a single-user instance |

## License

GNU Affero General Public License v3 — see [LICENSE](LICENSE).

---

**Author:** Ravi Purushottam  
**Contact:** ravi.purushottamrajpurohit@gmail.com