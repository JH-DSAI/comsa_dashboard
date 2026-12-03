# VA Calibration Platform

A web platform for verbal autopsy (VA) data: assign causes of death with [openVA](https://cran.r-project.org/package=openVA) algorithms (InterVA, InSilicoVA, EAVA) and calibrate the resulting cause-specific mortality fractions (CSMFs) with the Bayesian [vacalibration](https://github.com/sandy-pramanik/vacalibration) package. Jobs run in the background; you follow their progress and download the results in the browser.

Hosted instance: https://dev.sites.idies.jhu.edu/comsa-dashboard

## Quick start (Docker)

Works on macOS (Apple Silicon or Intel), Windows and Linux. You only need [Docker Desktop](https://www.docker.com/products/docker-desktop/); R, Node and PostgreSQL all run inside containers.

1. Install Docker Desktop and start it.
2. Get the code and create a `.env` file holding a secret for login tokens:

   ```bash
   git clone https://github.com/JH-DSAI/comsa_dashboard.git
   cd comsa_dashboard
   printf 'JWT_SECRET=%s\n' "$(openssl rand -hex 32)" > .env
   ```

3. Start the platform:

   ```bash
   docker compose up -d
   ```

   The first start downloads about 4 GB of prebuilt images. The backend then needs up to a minute to load its models.

4. Open http://localhost:8080. Click **Register** to create an account, then sign in.
5. Open **Demo Gallery** and launch a demo. A calibration demo finishes in well under a minute.

To make your account an admin, which adds the **Users** page:

```bash
docker compose exec db psql -U postgres -d comsa_dashboard \
  -c "UPDATE users SET role='admin' WHERE email='you@example.com';"
```

Sign out and back in for the new role to take effect.

| Task | Command |
|---|---|
| Stop (keeps accounts and jobs) | `docker compose down` |
| Update to the latest images | `docker compose pull && docker compose up -d` |
| Follow the backend log | `docker compose logs -f backend` |
| Delete everything, including the database | `docker compose down -v` |

Notes:

- The images are built for `linux/amd64`. Apple Silicon Macs run them through Docker Desktop's Rosetta emulation automatically; it works, but long MCMC runs are slower than on an Intel or Linux machine.
- The site is only reachable from your own computer (`127.0.0.1:8080`). Result files live inside the backend container, so download what you need before `docker compose down`.
- Optional settings are described in [`.env.example`](.env.example).

## Using the platform

- **Calibrate** runs calibration on causes that an algorithm has already assigned. Pick the algorithm(s) (InterVA, InSilicoVA, EAVA; two or more give an ensemble), the age group (neonate 0–27 days or child 1–59 months) and the country (Bangladesh, Ethiopia, Kenya, Mali, Mozambique, Sierra Leone, South Africa, or other), then upload one CSV per algorithm.
- **Demo Gallery** runs ready-made examples, including openVA demos that assign causes from raw WHO2016 questionnaire data.
- Each job has **Status**, **Log** and **Results** tabs. A calibration job's results show the uncalibrated and calibrated CSMFs with 95% intervals (chart and table) and the misclassification matrices; an openVA job's results show its CSMF table. Every table and chart has CSV/PNG/PDF download buttons, and **Download PDF Report** saves the whole page.

### Sample data

Ready-to-upload files are in [`frontend/public/`](frontend/public/):

| File | Use with |
|---|---|
| `sample_interva_*.csv`, `sample_insilicova_*.csv`, `sample_eava_*.csv` | **Calibrate** (causes already assigned by that algorithm) |
| `sample_openva_neonate.csv`, `sample_openva_child.csv` | The `openva` and `pipeline` job types of the API's `POST /jobs` (raw WHO2016 data) |

### Input formats

**openVA jobs (InterVA, InSilicoVA; API and demos):** WHO2016 CSV with an `ID` column plus the WHO2016 symptom indicators (`i004a`, `i019a`, …); values are `y` (yes), `n` (no) or `.` (missing).

```csv
ID,i004a,i004b,i019a,i019b,...
d1,n,y,y,n,...
```

**openVA jobs (EAVA):** the same WHO2016 columns plus `age` (age at death in days) and `fb_day0` (death on the first day of life, `y`/`n`). If they are missing, defaults are added: `age = 14`, `fb_day0 = "n"` for neonates and `age = 180`, `fb_day0 = "n"` for children.

**Calibration jobs** accept two layouts:

- **Long:** an `ID` column and a `cause` column with the WHO cause name.

  ```csv
  ID,cause
  10004,Birth asphyxia
  10006,Neonatal sepsis
  ```

- **Wide one-hot:** one 0/1 column per broad cause of the selected age group, exactly one `1` per row. An all-zero row counts as `Unspecified` and is excluded from calibration. The ID column may have any name, be unnamed, or be omitted (IDs become `row_1`, `row_2`, …).

  ```csv
  ,congenital_malformation,pneumonia,sepsis_meningitis_inf,ipre,other,prematurity
  uuid:004e4d7e-67eb-45d8-8cb4-dd1377e04bfe,0,1,0,0,0,0
  ```

Causes must belong to the selected age group. The broad categories are:

- **Neonate (6):** congenital_malformation, pneumonia, sepsis_meningitis_inf, ipre, other, prematurity
- **Child (9):** malaria, pneumonia, diarrhea, severe_malnutrition, hiv, injury, other, other_infections, nn_causes

The misclassification matrices shown with the results (rows: CHAMPS gold-standard causes; columns: the algorithm's predicted causes) come with vacalibration. They are estimated from CHAMPS validation data and are what the calibration corrects with. Ensemble jobs show one matrix per algorithm.

## Data retention

Jobs are deleted automatically 90 days after they finish, together with their logs and uploaded files. The window is `RETENTION_DAYS` in `backend/db/retention.R`. Download any results you want to keep.

## Development setup (without Docker)

For changing the code. Steps are for macOS with [Homebrew](https://brew.sh/).

1. **Install the tools.** Install R 4.4+ from [CRAN](https://cran.r-project.org/bin/macosx/); rstan is most reliable with the CRAN build, so avoid Homebrew's `r`. Then install the rest with Homebrew:

   ```bash
   brew install node postgresql@16
   brew install --cask temurin    # Java for rJava (used by InSilicoVA)
   brew services start postgresql@16
   ```

2. **Install the R packages.** rstan compiles from source, so this takes a while.

   ```bash
   Rscript -e 'install.packages(c("plumber","jsonlite","uuid","future","later","RPostgres","pool","jose","sodium","rJava","openVA","EAVA","rstan","vacalibration"), repos="https://cloud.r-project.org")'
   ```

3. **Create the database:**

   ```bash
   createdb comsa_dashboard
   psql -d comsa_dashboard -f backend/migrations/001_initial_schema.sql
   psql -d comsa_dashboard -f backend/migrations/002_users.sql
   ```

4. **Configure the backend.** It reads `.env.local` from the repository root. Homebrew's PostgreSQL uses your macOS user name with no password:

   ```bash
   cat > .env.local <<EOF
   PGHOST=localhost
   PGPORT=5432
   PGUSER=$(whoami)
   PGDATABASE=comsa_dashboard
   JWT_SECRET=$(openssl rand -hex 32)
   EOF
   ```

5. **Run the backend and the frontend** in two terminals:

   ```bash
   cd backend && Rscript run.R                  # API on http://localhost:8000
   cd frontend && npm install && npm run dev    # app on http://localhost:5173/comsa-dashboard/
   ```

### Tests

```bash
cd frontend && npm test                                     # frontend tests; starts the backend if it is not running
Rscript tests/test_vacalibration_backend.R --input-only     # backend checks, ~10 s (add nothing for the full MCMC run)
cd frontend && npm run test:e2e                             # Playwright end-to-end; needs the backend on :8000
```

## API

All endpoints except `/health`, `/auth/register` and `/auth/login` need an `Authorization: Bearer <token>` header; the token comes from `/auth/login`. Under Docker the API is at `http://localhost:8080/comsa-dashboard/api`; in development it is at `http://localhost:8000`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| POST | `/auth/register`, `/auth/login` | Create an account, get a token |
| GET | `/auth/me` | Current user |
| POST | `/jobs` | Submit a job (multipart upload) |
| GET | `/demos/list` · POST `/demos/launch` | List and launch demos |
| GET | `/jobs` | List your jobs |
| GET | `/jobs/{id}/status`, `/log`, `/results` | Job status, log and results |
| GET | `/jobs/{id}/download/{file}` | Download an output file |

## Project structure

```
comsa_dashboard/
├── backend/             R plumber API (plumber.R, run.R), job code in jobs/, SQL in migrations/
├── frontend/            React + Vite app; sample CSVs in public/
├── docker-compose.yml   Local stack used by the quick start
├── docker/nginx.conf    Local routing, mirrors the k8s ingress
├── k8s/                 Kubernetes manifests for the hosted instance
├── tests/               Backend (R) test suites
└── docs/                Troubleshooting and deployment notes
```

## More

- [docs/troubleshooting.md](docs/troubleshooting.md): known issues and fixes, for example Stan model compilation errors.
- [docs/deployment.md](docs/deployment.md): how the hosted instance is built and deployed.
- Citation: see [CITATION.cff](CITATION.cff).
- License: Apache 2.0, see [LICENSE](LICENSE).
