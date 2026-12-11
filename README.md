# EventHub: Event Management & Registration Platform

Organizations sign up, create events, design a public landing page without code, build a custom registration form, set ticket categories with seat limits, publish a shareable link, and manage participants from a dashboard. All registrations are free.

**Demo video:** [Watch on Google Drive](https://drive.google.com/file/d/1HJ2RdFoK4YFFMn_Q1WLl_S4VbVqNLLmD/view?usp=drive_link)

**Live demo:** Not deployed. Run it locally with the steps below (works without installing MongoDB).

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | React 18 + Vite, React Router, Tailwind CSS | Fast dev server, component reuse (the same landing page component renders the live preview, full preview and public page), utility CSS for a responsive UI |
| Backend | Node.js + Express | Simple REST API, same language on both sides |
| Database | MongoDB + Mongoose | Landing page sections and form fields are different for each event (schedule items, speakers, FAQ lists, dynamic answers). A document database stores this nested, variable-shape data naturally, without many join tables |
| Validation | Zod (server), shared rules on the client | Every request body is validated on the server; the client repeats the rules for instant feedback |
| Auth | JWT (Bearer token) + bcrypt | Stateless, works when frontend and backend are on different domains |
| Email | Nodemailer (any SMTP: Mailtrap, Gmail) | Provider-agnostic; logs to console when SMTP isn't configured |
| File storage | Local disk (`backend/uploads`) via Multer | Zero setup. Can be swapped for Cloudinary/S3 in one middleware |

## Project structure

```
backend/
  src/
    config/        env, db connection, shared constants
    models/        Organization, Event, Registration (Mongoose schemas)
    validators/    Zod schemas for every request body
    middleware/    auth (JWT), upload (Multer), validate, errorHandler
    controllers/   auth, dashboard, event, participant, public, upload
    routes/        all API routes in one file
    utils/         form validation, slug, mailer, seat/registration helpers
    seed.js        demo organization + event
    app.js         Express app      server.js   entry point
frontend/
  src/
    lib/           api client, constants, validation, formatting
    context/       AuthContext (login state)
    components/
      ui.jsx       Button, Input, Card, Modal, Alert ...
      landing/     EventLandingPage, SectionView, DynamicField, RegistrationPanel
      builder/     SectionEditor (per-section content editors)
      event/       event detail fields, EventCard
    pages/
      auth/        Login, Signup
      events/      EventsList, CreateEvent (wizard), ManageEvent (tabs), PreviewEvent
      events/manage/  Overview, EditDetails, LandingBuilder, FormBuilder, Tickets, Participants
      public/      PublicEvent, RegistrationConfirmation (QR ticket)
```

## Run locally

Requirements: Node.js 18+.

```bash
# 1. Backend
cd backend
cp .env.example .env        # set JWT_SECRET; MONGO_URI optional (see below)
npm install
npm run dev                 # http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

- **No MongoDB installed?** Leave `MONGO_URI` empty. The backend starts a temporary in-memory MongoDB and fills it with demo data (data is lost on restart).
- **Real database:** set `MONGO_URI` (e.g. MongoDB Atlas free tier), then run `npm run seed` once for the demo account.
- **Email:** set the `SMTP_*` variables (e.g. a free Mailtrap sandbox). Without them, emails are printed to the backend console.

## Test credentials

| Role | Email | Password |
|---|---|---|
| Organization | `demo@eventhub.test` | `Demo@1234` |

Demo public page: `http://localhost:5173/event/techfest-2027`

## Database schema

```mermaid
erDiagram
  ORGANIZATION ||--o{ EVENT : creates
  EVENT ||--o{ REGISTRATION : receives
  ORGANIZATION ||--o{ REGISTRATION : "owns (denormalized)"

  ORGANIZATION {
    ObjectId _id
    string name
    string email UK
    string phone
    string password "bcrypt hash"
    string logo
    string description
    bool isActive
  }
  EVENT {
    ObjectId _id
    ObjectId organization FK
    string name
    string slug UK "public URL"
    date date
    string startTime
    string endTime
    string mode "offline / online"
    string venue
    string status "draft / published / cancelled"
    bool registrationsClosed
    int maxRegistrations "0 = no limit"
    int totalRegistrations
    date registrationStart
    date registrationEnd
    array tickets "name, quantity, sold"
    object landing "template, theme, heading, highlights, sections[]"
    array formFields "key, label, type, required, options, min, max"
  }
  REGISTRATION {
    ObjectId _id
    ObjectId event FK
    ObjectId organization FK
    string registrationId UK "REG-XXXXXXXX"
    object ticket "ticketId, name"
    string name
    string email "unique per event"
    string phone
    array answers "key, label, type, value"
  }
```

Design notes:
- **Tickets, landing sections and form fields are embedded in the event.** They are always read and edited together with the event and are small, bounded lists.
- **Registrations are a separate collection.** They can grow large and need their own search, filter, pagination and export.
- **Answers are stored with their label** (a snapshot), so old registrations stay readable if the organizer later renames or removes a field.
- **Seat booking is atomic.** One conditional `updateOne` increments `tickets.$.sold` only if seats are left, so two people can't take the last seat at the same time.
- Indexes: `event.slug` (unique), `registration.registrationId` (unique), `(event, email)` (unique, one registration per email), `(event, createdAt)`.

## API overview

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/signup` | - | Register organization (multipart, optional logo) |
| POST | `/api/auth/login` | - | Log in, returns JWT |
| GET | `/api/auth/me` | ✓ | Current organization |
| GET | `/api/dashboard` | ✓ | Stats, upcoming/past events, recent registrations |
| GET/POST | `/api/events` | ✓ | List / create events |
| GET/PUT/DELETE | `/api/events/:id` | ✓ | Read / edit details / delete |
| PUT | `/api/events/:id/landing` | ✓ | Save landing page |
| PUT | `/api/events/:id/form` | ✓ | Save registration form |
| PUT | `/api/events/:id/tickets` | ✓ | Tickets, capacity, registration window |
| PATCH | `/api/events/:id/status` | ✓ | publish / unpublish / close / reopen / cancel |
| GET | `/api/events/:id/stats` | ✓ | Per-ticket counts, timeline |
| GET | `/api/events/:id/registrations` | ✓ | Search / filter / paginate participants |
| GET | `/api/events/:id/registrations/export` | ✓ | CSV export |
| GET | `/api/events/:id/registrations/:regId` | ✓ | Participant details |
| POST | `/api/uploads` | ✓ | Image upload |
| GET | `/api/public/events/:slug` | - | Public event page data |
| POST | `/api/public/events/:slug/register` | - | Register |
| GET | `/api/public/registrations/:regId` | - | Confirmation / ticket |

## Security

- Passwords hashed with bcrypt; never returned by the API.
- **Organization isolation on the server:** every event route loads the event with `{ _id, organization: req.org._id }`, so another organization's event ID returns 404.
- All input validated with Zod on the server; unknown fields are dropped.
- Uploads: images only, 5 MB limit, random file names.
- User content is rendered as text by React and links are filtered to `http(s)/mailto/tel`, so no script injection on public pages.
- CSV export escapes formula characters (`= + - @`) to prevent spreadsheet formula injection.
- Secrets only in `.env` (git-ignored); `.env.example` is provided.

## Features

### Completed (Core)
- [x] Organization signup (name, email, phone, password, logo, description), login, logout
- [x] Dashboard: total / active events, total registrations, upcoming & past events, recent registrations, quick create
- [x] Event creation as a 3-step wizard: details, date/time/venue (online or offline), media, organizer & contact
- [x] Landing page builder: template, colors, font, heading, sub-heading, highlights, banner/images, sections (About, Schedule, Speakers, Sponsors, Venue, FAQs, Contact, Gallery); add / remove / hide / reorder; live preview + full-page preview
- [x] Form builder: 9 field types, required/optional, custom options, presets (college, course, year...), reorder, live preview with validation
- [x] Ticket categories with per-category quantity, event-wide limit, registration start/end dates, remaining seats shown publicly, automatic stop when sold out or the end date passes
- [x] Readable unique public URL (`/event/techfest-2027`, editable), publish / unpublish / close / reopen / cancel
- [x] Public registration: dynamic form validated on the client and the server, unique registration ID, confirmation page, confirmation email
- [x] Event dashboard: totals, per-ticket counts, seats remaining, participant list with search, filters (ticket, date range), details view, pagination, CSV export, edit / delete / cancel

### Completed (Bonus)
- [x] Two landing page templates (Classic, Modern)
- [x] Drag-and-drop section ordering (plus up/down buttons)
- [x] Downloadable ticket with QR code (+ print)
- [x] Registrations-over-time chart
- [x] Custom validation rules (min/max length, number range)
- [x] Multiple event images and promo video link

### Skipped / known issues
- [ ] Admin panel (platform owner)
- [ ] File-upload field type in the registration form
- [ ] Automated tests
- Uploaded images are on local disk; on hosts with an ephemeral filesystem (Render free tier) they are lost on redeploy. Use Cloudinary/S3 in production.
- Logging out removes the token on the client; JWTs are not revoked on the server (they expire after `JWT_EXPIRES_IN`).

## Assumptions

- One registration per email address per event.
- Full Name and Email fields are always collected (needed for the participant list and the confirmation email); the organizer can't remove them.
- An event is a single-day event; dates are stored as UTC midnight and displayed in UTC to avoid off-by-one-day errors across time zones.
- "Active events" = published events whose date is today or later.
- A ticket's quantity can't be lowered below the number already registered, and a ticket with registrations can't be deleted.
- `maxRegistrations = 0` means no event-wide cap; only per-ticket limits apply.
- A cancelled event's page stays visible with a "cancelled" notice; draft events return 404 publicly.
- Unpublished events can still be previewed by their organization.

## Deployment (suggested)

- **Backend → Render/Railway:** root `backend`, start `npm start`, set `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (your frontend URL), SMTP vars, `NODE_ENV=production`.
- **Frontend → Vercel/Netlify:** root `frontend`, build `npm run build`, output `dist`, set `VITE_API_URL` to the backend URL. Add an SPA rewrite (all routes → `/index.html`).
