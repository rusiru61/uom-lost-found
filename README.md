# UoM Lost & Found

A web app for University of Moratuwa students to report lost and found items, prove ownership before claiming them, arrange a safe handover over live chat, and buy or sell second-hand things in a hostel marketplace.

![CI](https://github.com/rusiru61/uom-lost-found/actions/workflows/ci.yml/badge.svg)

**Live demo:** https://uom-lost-found.weraheraweerasekara.workers.dev (free hosting: the first load after idle can take about a minute while the API wakes up)

![Landing page](docs/screenshots/landing.png)

## Try it in two minutes

On the login page, use the **demo account buttons**, or log in with password `DemoPass123`. Chat on the demo updates every few seconds :

| Account | Email | What to look at |
|---|---|---|
| Nimal (finder) | `demo.finder@example.com` | Activity shows a claim waiting for review, with the claimant's answer to the verification question |
| Kasun (owner) | `demo.owner@example.com` | A completed claim: handover card and live chat on the calculator |

Then: open the **Casio calculator** item, browse the **marketplace**, and open **Messages** (each demo user has one unread conversation). Demo accounts never receive email.

## Features

**Lost and found**
- Post a lost or found item with photo, category and campus location (EOE, E1, library, canteen, hostels)
- Search, filter and sort with pagination
- **Claim with proof:** finders can attach a private-answer question ("What is written on the back cover?"). Claimants answer it, and only the finder sees the answers
- One approved claim per item, enforced by the database. Pending claims are rejected automatically when an item closes
- **Handover:** after approval, the finder and claimant see each other's contact details. Nobody else does
- **Live chat** between the finder and claimant, over WebSockets with automatic reconnect

**Marketplace**
- Listings with price (or free), condition, category, photo, search and filters
- Mark as sold or available. Buyers message sellers in real time, with an inbox and unread indicator

**Accounts and safety**
- Email verification and password reset (single-use, expiring links), optional university-domain restriction
- Report items, comments and listings. An admin queue to dismiss or remove content
- Email notifications for claims, decisions and new messages, with opt-out
- Rate limiting per user, upload validation, hashed tokens

![Browse](docs/screenshots/browse.png)
![Claim review](docs/screenshots/claim-review.png)
![Handover and chat](docs/screenshots/handover-chat.png)
![Marketplace](docs/screenshots/marketplace.png)
![Moderation](docs/screenshots/admin.png)
![Phone layout](docs/screenshots/mobile.png)

## Tech stack

| Area | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS v4, React Router, Axios, Framer Motion |
| Backend | FastAPI, Motor (async MongoDB), Pydantic, JWT, passlib (bcrypt), slowapi |
| Data | MongoDB Atlas |
| Services | Cloudinary (images), Brevo (email) |
| Testing | pytest (backend), Vitest and Testing Library (frontend) |
| DevOps | Docker, docker-compose, GitHub Actions |
| Hosting | React app (Cloudflare Pages), FastAPI (SnapDeploy) |

## Architecture

```mermaid
flowchart LR
  Browser["React app (Vercel)"] -- "REST + WebSocket" --> API["FastAPI (Render)"]
  API --> DB[("MongoDB Atlas")]
  API --> Images["Cloudinary"]
  API --> Mail["Brevo email"]
```

The backend keeps routes thin and puts business rules in a services layer:

```
backend/app
  routes/      HTTP only: parse the request, call a service, return the result
  services/    business rules (claims, listings, chat, notifications, moderation)
  schemas/     Pydantic request and response models
  utils/       auth, mailer, rate limiting, uploads, chat socket handling
  db/          connection and indexes
```

## Design decisions

- **Services layer and domain errors.** Services raise plain errors (`NotFoundError`, `ForbiddenError`) and one handler turns them into HTTP responses, so business logic never depends on HTTP details and is easy to test.
- **Ownership checks without a stored answer.** The verification question has no "correct answer" in the database. The finder is holding the item and judges the claim, and there's no secret to leak.
- **Privacy by construction.** Phone numbers only come from one endpoint that checks you're the finder or the approved claimant. A test asserts they never appear in item, claim or listing responses.
- Live chat between the finder and claimant, with WebSockets where the host allows them and a polling fallback elsewhere.
- **Race conditions handled by the database.** Unique indexes enforce one approved claim per item, one claim per user per item, one conversation per buyer per listing, and one report per user per target, even if two requests arrive at once.
- **Rate limits follow the user, not the IP.** Hostel Wi-Fi shares one address among many students, so limiting by IP would block innocent users. Only login and registration use the IP.
- **Tokens for email links are random, stored only as hashes, single use and short-lived.** Verification uses a POST so email scanners can't consume the link. "Forgot password" and "resend" answer identically whether or not the account exists.
- **Uploads are checked by content, not by the filename or declared type,** limited to 5 MB, and uploaded off the event loop.
- **No N+1 queries.** Lists that need related data (seller names, item summaries, pending counts) fetch it in one grouped query per page.
- **Behaviour is configured, not hardcoded.** University-domain restriction, email verification and admin accounts are environment variables, so the same code runs as a closed campus app or an open demo.
- **Frontend performance.** Routes are lazy-loaded, images are resized and optimised by Cloudinary, and every list has loading, empty and error states.

## Run it locally

You need Python 3.13, Node 22 and a MongoDB database (a free Atlas cluster works).

```bash
# Backend
cd backend
python -m venv .venv
.venv\Scripts\activate          # macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env            # then fill in the values
uvicorn app.main:app --reload   # API docs at http://localhost:8000/docs

# Frontend (in a second terminal)
cd frontend
npm install
cp .env.example .env
npm run dev                     # http://localhost:5173
```

Optional demo data (the same accounts as the live demo):

```bash
cd backend
python -m scripts.seed          # add --reset to replace, --images ./photos to upload photos
```

Or run everything with Docker (needs `backend/.env` with a secret key and Cloudinary keys):

```bash
docker compose up --build
```

### Environment variables

| Backend | Purpose |
|---|---|
| `MONGO_URL`, `DATABASE_NAME` | MongoDB connection |
| `SECRET_KEY` | Signs login tokens. Use a long random value |
| `CLOUDINARY_*` | Image uploads |
| `CORS_ORIGINS` | Allowed frontend addresses, comma-separated (also used for the WebSocket origin check) |
| `FRONTEND_URL` | Used to build links in emails |
| `BREVO_API_KEY`, `MAIL_FROM_EMAIL` | Email sending (without them, emails are printed to the server log) |
| `REQUIRE_EMAIL_VERIFICATION` | `true` to require verified email before login |
| `ALLOWED_EMAIL_DOMAINS` | Comma-separated domains allowed to register; empty allows all |
| `ADMIN_EMAILS` | Comma-separated admin accounts |

| Frontend | Purpose |
|---|---|
| `VITE_API_URL` | Backend address |
| `VITE_REQUIRE_UNI_EMAIL` | Show the university-email rule on the sign-up form |
| `VITE_DEMO_LOGINS` | Show the demo login buttons |
| `VITE_CHAT_TRANSPORT` | websocket by default, or polling for hosts that block WebSockets |

## Tests and CI

```bash
cd backend && pytest -q     # 165 tests (needs MongoDB; uses its own test database)
cd frontend && npm test     # 136 tests
```

GitHub Actions runs the backend tests against a real MongoDB, the frontend lint, tests and build, and a Docker build of both images on every pull request. `main` requires all three checks to pass.

## Known limitations and future work

- The free API instance sleeps when idle, so the first request can be slow. A warm-up request fires when the site opens.
- Rate-limit counters and WebSocket connections live in server memory, which assumes one instance. Scaling out would need Redis.
- Login tokens last 60 minutes and are not revoked on password reset.
- Chat updates every few seconds on the free demo host because it blocks WebSockets.
- Borrowing and lending items, push notifications and an iOS HEIC photo converter are not built.

## License

MIT, see [LICENSE](LICENSE).

## Deployment notes

The live demo runs on free tiers: Vercel (frontend), SnapDeploy (API) and MongoDB Atlas. SnapDeploy's free plan blocks WebSockets, so the deployed API runs from the `deploy/snapdeploy-api` branch, which is `main` with the WebSocket code removed. The frontend is built with `VITE_CHAT_TRANSPORT=polling`, so chat checks for new messages every few seconds. On a host that allows WebSockets, `main` runs as is and chat is instant. The free API sleeps when idle, so the first load can take about a minute.
