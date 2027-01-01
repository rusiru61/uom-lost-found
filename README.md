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
- Post a lost or found item with a photo (JPEG, PNG, WebP or iPhone HEIC), category, campus location and the date it was lost or found
- Search and filter by word, location, category, status and date, with sorting and pagination
- **Claim with proof:** finders can attach a private question ("What is written on the back cover?"). Claimants answer it, and only the finder sees the answers
- One approved claim per item, enforced by the database. Pending claims are rejected automatically when an item closes
- **Handover:** after approval, the finder and claimant see each other's contact details, and nobody else does
- **Live chat** between the finder and claimant
- **Saved searches and alerts:** save a search and get an in-app alert, plus an email or push notification, when a matching item is posted
- Read receipts in both chats ("Seen"), which you can switch off
- Typing indicators in chats with a live connection (not on the demo, which polls)
- Open items are archived after 60 days, with a warning a week before and a one-click renew
- Free lending: borrow requests, handover, return confirmation and due-date reminders

**Marketplace**
- Listings with price (or free), condition, category, photo, search and filters; mark as sold or available
- Buyers message sellers, with an inbox and an unread indicator

**Accounts and safety**
- Email verification and password reset (single-use, expiring links), with an optional university-domain restriction
- Short-lived logins that renew themselves, and "log out of all devices"; resetting a password ends every login
- Report items, comments and listings. Enough reports hide content until an admin checks it, a single chat message can be reported, and admins can restore, remove, ban and unban, with a log of what they did
- Notifications by email and browser push, each with opt-outs; nothing private is ever in a notification
- Per-user rate limiting and content checks on uploaded files

**Built for free hosting**
- A wake-up page with a progress bar when the free API has gone to sleep, and a polling fallback for chat where WebSockets are blocked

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
  Browser["React app (Cloudflare Pages)"] -- "REST, plus WebSocket or polling" --> API["FastAPI (SnapDeploy)"]
  API --> DB[("MongoDB Atlas")]
  API --> Images["Cloudinary"]
  API --> Mail["Brevo email"]
  API --> Push["Browser push services"]
  API -.->|optional| Redis[("Redis")]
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
- **Short-lived access tokens, rotating refresh tokens.** Access tokens last 15 minutes. A refresh token works once and returns a new pair. A spent token turning up again after a short grace period means it was copied, so the whole login family is closed. Refresh tokens are stored only as hashes.
- **Revocation without a blocklist.** Every access token carries the account's token_version. A password reset or "log out of all devices" bumps it, so every older token dies at once. The cost is one small database read per request, and it also stops tokens of deleted accounts working.
- **Safe renewal across tabs.** The browser renews the login one request at a time, even across tabs (Web Locks), so a spent refresh token is never replayed. A bad connection never logs anyone out; only a clear refusal from the server does.
- **Tokens in localStorage, on purpose.** The site and the API are on different domains, and browsers increasingly block cross-site cookies, so an httpOnly cookie would break logins for some visitors. Short lifetimes, rotation and revocation limit what a stolen token can do. On a single domain I would use a cookie.
- **Push destinations are allow-listed.** The server sends a request to every stored push address, so only the browsers' own push services are accepted. Anything else (an internal address, say) is refused.
- **Notifications carry no private details.** Emails and pushes show a title only, never message text or claim proof. The content stays behind login.

### Reliability on Free Hosting

- **A wake-up page instead of a broken site.** The free API sleeps when idle and only wakes for a real browser visit. The site checks the server first, and if it's asleep, shows a page that wakes it in a hidden frame, with an honest estimated progress bar, then returns you to where you were.
- **Failed saves don't interrupt people.** Only failed reads send visitors to the wake page. A failed save shows its normal error, so nobody loses a half-written form.
- **Chat supports WebSockets or polling.** One setting selects the transport because some hosts block WebSockets. Both use the same history endpoint, so behavior is identical.

### Real-Time and Scaling

- **Optional Redis.** With `REDIS_URL`, rate-limit counters, chat delivery (publish and subscribe), and "who is online" (counters with an expiry) are shared across several server copies. If Redis fails, rate limits fall back to memory and chat to the local server. This is tested with a fake Redis and demonstrated with a two-copy Docker setup. Redis is not enabled on the free demo host.

### Data and Features

- **Saved searches run after the response is sent.** Posting an item never waits for matching. The database narrows candidates by exact filters, search words are checked in code, and a unique index guarantees one alert per person per item. Alert emails are capped at 10 per day per person.
- **Dates are calendar days, not timestamps.** An item's "date lost or found" is stored as `YYYY-MM-DD`, and the browser uses the local day. Sri Lanka is 5.5 hours ahead of UTC, so UTC-based dates would show yesterday for the first hours of every day. The API allows tomorrow as slack for the same reason.
- **HEIC photos are converted on the server.** Content is sniffed rather than trusting the file name, converted off the main thread, rotated upright, and scaled down to 2400 pixels, which also keeps stored images small.
- **Moderation by construction.** Admins come from an environment list and need a verified email. The admin router carries its permission check as a router-wide dependency, so no admin route can be added without it. Reports are unique per person per target, and removing content settles its reports.
- **Demo data is safe to reset.** The seed script marks everything it creates, asks you to type the database name before writing, and is itself tested through the real API.

### Quality

- **Four layers of tests.** Backend integration tests against a real MongoDB, a fake Redis for multi-server behavior, component tests with a mocked API, and Playwright tests driving a real browser against a real backend. CI runs all of them against real services, and `main` requires green checks.
- **Accessible markup follows from how tests are written.** Tests find things by role and label, the way a screen reader does, and animations respect the reduced-motion setting. The project has not had a formal accessibility audit.
- **One branch per feature, merged by pull request.** The free API host forced a deploy-only branch with the WebSocket code removed. The process for updating it is documented rather than hidden.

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

Several API copies sharing chat through Redis (needs Docker):

```bash
docker compose -f docker-compose.scaled.yml up --build
```

Browser tests (activate the Python environment first; they use their own ports and a separate `uom_e2e` database):

```bash
cd e2e && npm ci && npx playwright install chromium && npm test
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
| `REPORT_HIDE_THRESHOLD` | Reporters needed to hide content (default 3) |
| `REPORT_MIN_ACCOUNT_DAYS` | Reports from newer accounts don't count towards hiding (default 3) |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Lifetime of a login token (15 recommended) |
| `REFRESH_TOKEN_EXPIRE_DAYS` | How long a login can renew itself (default 30) |
| `REFRESH_REUSE_GRACE_SECONDS` | Grace for a retried renewal after a lost response (default 20) |
| `REDIS_URL` | Optional. Shares rate limits and chat delivery between several API copies |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Push notifications. Make a pair with `python -m scripts.generate_vapid_keys`. Without them push is off |

| Frontend | Purpose |
|---|---|
| `VITE_API_URL` | Backend address |
| `VITE_REQUIRE_UNI_EMAIL` | Show the university-email rule on the sign-up form |
| `VITE_DEMO_LOGINS` | Show the demo login buttons |
| `VITE_CHAT_TRANSPORT` | websocket by default, or polling for hosts that block WebSockets |
| `VITE_CHAT_TRANSPORT` | `websocket` (default) or `polling` for hosts that block WebSockets |
| `VITE_CHAT_POLL_MS` | How often polling chat checks for messages (default 5000) |

## Tests and CI

```bash
cd backend && pytest -q     # 281 tests (needs MongoDB; uses its own test database)
cd frontend && npm test     # 233 tests
cd e2e && npm test          # 9 browser tests against a real backend and database
```

GitHub Actions runs, on every pull request: the backend tests against a real MongoDB, the frontend lint, tests and build, a Docker build of both images, and the Playwright tests. `main` requires the checks to pass.

## Known limitations and future work

- The free API sleeps when idle and wakes only for a browser visit. The site detects this and walks the visitor through waking it, which takes about a minute. The free host also has a monthly running-hours cap.
- The free host blocks WebSockets, so chat on the live demo checks for new messages every few seconds. Everywhere else it is instant.
- Redis support is implemented and tested but not enabled on the demo, which runs a single API copy.
- Login tokens are kept in `localStorage` because the site and API are on different domains (see Design decisions).
- Push notifications need HTTPS and a server key pair. On iPhone they work only after the site is added to the Home Screen. Desktop browsers must be running.
- Email depends on a verified sender; mail from a plain Gmail address may land in spam.
- No typing indicators or read receipts, and unread counts refresh when you change pages.
- Automatic hiding can still be abused by several older accounts acting together; an admin has to restore the content. A banned person can sign up again with another email.
- Someone already chatting with a banned user can still send messages but gets no reply.
- Borrowing and lending items, English-only text (no Sinhala or Tamil), and a formal accessibility audit are not done.
- No Content-Security-Policy yet: it needs careful testing with the wake-up frame, images and the API.
- The daily job only runs while the API is awake, unless a scheduler calls it on an always-on host. Items can be archived late, never early. A warning counts as given even if the email fails to send.
- The app records loans but can't get an item back. On the sleeping demo, reminders can arrive late.

## License

MIT, see [LICENSE](LICENSE).

## Deployment notes

The live demo runs on free tiers: Cloudflare Pages (frontend), SnapDeploy (API) and MongoDB Atlas. SnapDeploy's free plan blocks WebSockets, so the API is deployed from the `deploy/snapdeploy-api` branch, which is `main` with the WebSocket code and the tests removed. The frontend is built with `VITE_CHAT_TRANSPORT=polling`. On a host that allows WebSockets, `main` runs as it is and chat is instant. The free API sleeps when idle, so the site detects that and shows a wake-up page with a progress bar.
