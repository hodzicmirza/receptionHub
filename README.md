# ReceptionHub

**ReceptionHub** is a hotel front-desk management system: reservations, rooms, guests and staff in one place. Receptionists can check guests in and out, see room occupancy live, generate PDF invoices and reports, and see daily arrivals and departures on a dashboard.

The backend is an **ASP.NET Core (.NET 10)** REST API on **PostgreSQL** (hosted on Supabase). The frontend is a **React + TypeScript** single-page app. The user interface is available in **Bosnian and English**.

![Dashboard](docs/screenshots/02-dashboard.png)

---

## Contents

- [Screenshots](#screenshots)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Reservation and room lifecycle](#reservation-and-room-lifecycle)
- [Security](#security)
- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [API overview](#api-overview)

---

## Screenshots

> The names, e-mail addresses and phone numbers in these screenshots are demo values.

| Login | Dashboard |
|---|---|
| ![Login](docs/screenshots/01-login.png) | ![Dashboard](docs/screenshots/02-dashboard.png) |
| **Reservations: statistics, PDF report and live occupancy map** | **Reservation list with check-in / check-out actions** |
| ![Reservations](docs/screenshots/03-reservations.png) | ![Reservation list](docs/screenshots/04-reservation-list.png) |
| **New reservation: only free rooms are offered** | **Rooms** |
| ![New reservation](docs/screenshots/05-new-reservation.png) | ![Rooms](docs/screenshots/06-rooms.png) |
| **Guests: the document scan loads only on request** | **Staff (admin only)** |
| ![Guests](docs/screenshots/07-guests.png) | ![Staff](docs/screenshots/08-staff.png) |

---

## Features

**Dashboard**
- Today's arrivals and departures, with check-in and check-out buttons.
- Guests in the hotel, free rooms, rooms being cleaned or out of order, and tonight's occupancy.
- Revenue this month compared with last month.
- A 12-month chart of nights and revenue. It also counts archived reservations.

**Reservations**
- Create, edit, cancel, check in and check out reservations.
- The form offers only rooms that are free for the whole period and big enough for the number of guests.
- The server checks capacity, dates and overlaps. A PostgreSQL exclusion constraint makes double booking impossible, also when two requests arrive at the same moment.
- The system tracks the reservation status. See [Reservation and room lifecycle](#reservation-and-room-lifecycle).
- Discounts, payment method, extra bed and companions (additional guests).
- PDF invoice for each reservation and a PDF report for a date range.
- Live occupancy map of all rooms.

**Rooms**
- Room inventory with type, capacity, beds, price and amenities.
- Room status: free, occupied, reserved, cleaning or out of order.
- Printable room status sheet (PDF).

**Guests**
- Individual and company guests, VIP flag, guest history and statistics.
- Upload a scan of an ID document (image or PDF). The list never sends the scans; a scan loads only when you open it.
- Debounced search and pagination.

**Staff and administration**
- Two roles: **Admin** and **Recepcioner** (receptionist).
- Admins manage staff accounts, settings and the Booking.com simulation.
- An audit log records important actions.
- Notifications for new bookings and for today's arrivals and departures.

**Languages**
- The whole interface is available in Bosnian and English. Use the language menu in the top bar (or on the login page) to switch.
- The first visit picks the language from the browser: Bosnian for bs/hr/sr, English for anything else. The choice is saved in the browser.
- Dates, numbers and currency follow the selected language.
- The frontend sends `Accept-Language` with every request. The backend then returns its messages, validation errors and notifications in the same language. Messages are written in Bosnian in the code and translated in one place (`receptionHubBackend/Lokalizacija`).
- PDF invoices and reports are generated in Bosnian.

**Automation (background services)**
- Every 5 minutes, the system updates room statuses and checks out guests whose departure time has passed (the room then goes to *cleaning*). It also creates notifications for the day's arrivals and departures.
- Every night, the system archives finished reservations that are more than 30 days old.
- A Booking.com channel simulation creates test bookings. It is off by default and only an admin can turn it on.

---

## Tech stack

| Layer | Technology |
|---|---|
| Backend | ASP.NET Core Web API (.NET 10), Entity Framework Core 10, Npgsql |
| Database | PostgreSQL (Supabase); `btree_gist` exclusion constraint against double booking |
| Auth | JWT bearer tokens, ASP.NET Core password hasher |
| PDF | iTextSharp (LGPL) |
| Frontend | React 18, TypeScript, Vite 5 |
| UI | Tailwind CSS, shadcn/ui (Radix UI), lucide icons, Recharts |
| Data fetching | TanStack Query, Axios |

---

## Architecture

```mermaid
flowchart LR
    U[Receptionist / Admin<br/>browser] --> FE[React SPA<br/>noviFrontend :8080]
    FE -- "REST + JWT" --> API[ASP.NET Core API<br/>receptionHubBackend :5143]
    API -- "EF Core / Npgsql" --> DB[(PostgreSQL<br/>Supabase)]
    subgraph Background services
      RS[Room status and auto check-out<br/>every 5 min]
      AR[Archiving<br/>nightly]
      BK[Booking.com simulation<br/>off by default]
    end
    RS --> DB
    AR --> DB
    BK --> DB
```

- **Controllers** (`receptionHubBackend/Controllers`) expose the REST API. They receive and return DTOs only, never the EF entities.
- **Services** (`receptionHubBackend/Services`) hold the shared logic: authentication, room status rules, PDF generation, logging, archiving and the background jobs.
- **Hotel time.** The database stores all times in UTC. Check-in (14:00) and check-out (11:00) are in the hotel's time zone (`Europe/Sarajevo`). `HotelVrijeme` does the conversion, so the number of nights is always correct.

---

## Reservation and room lifecycle

```mermaid
stateDiagram-v2
    [*] --> Potvrdjena: create (confirmed)
    Potvrdjena --> Prijavljena: check-in
    Potvrdjena --> Otkazana: cancel
    Potvrdjena --> NijeSePojavio: no-show
    Prijavljena --> Odjavljena: check-out (manual or automatic)
    Odjavljena --> [*]
    Otkazana --> [*]
    NijeSePojavio --> [*]
```

| Reservation status | Meaning | Room status that follows |
|---|---|---|
| `Potvrdjena` (1) | Confirmed, guest not arrived yet | *Rezervisana* from the arrival day |
| `Prijavljena` (2) | Guest checked in | *Zauzeta* (occupied) |
| `Odjavljena` (3) | Guest checked out | *Ciscenje* (cleaning), until staff mark it free |
| `Otkazana` (4) | Cancelled | Room is free again |
| `NijeSePojavio` (5) | No-show | Room is free again |

Room status `Kvar` (out of order) is set by staff, and the automatic rules never change it. Check-in is not possible for a room that is out of order.

---

## Security

- Every endpoint needs a valid JWT, except login. Admin-only operations check the `Admin` role.
- Tokens are signed with a key of at least 256 bits. The key comes from configuration; there is no key in the source code. The server checks issuer, audience and expiry (8 hours).
- When an admin deactivates a user, changes their role or changes their password, the user's existing tokens stop working within a minute.
- Login is limited to 10 attempts per minute per IP. All other API calls are limited to 300 requests per minute per user. The login response does not show whether the username exists.
- Passwords need at least 8 characters with at least one letter and one digit. The server stores them as salted hashes and upgrades old hashes automatically.
- Uploaded documents are checked for type (image or PDF) and size.
- Error responses do not include exception details.
- The API sends security headers (`nosniff`, `X-Frame-Options: DENY`, `no-referrer`, `no-store`). It allows only the origins listed in the CORS configuration and uses HSTS and an HTTPS redirect outside development.
- Row Level Security is on for all tables in Supabase. The public Supabase API keys cannot read the data; only the backend's own database user can.

---

## Getting started

### Prerequisites

- [.NET 10 SDK](https://dotnet.microsoft.com/download)
- [Node.js](https://nodejs.org/) 18 or newer
- A PostgreSQL database: a [Supabase](https://supabase.com/) project or a local PostgreSQL 14+ server

### 1. Backend

Secrets are stored with **user-secrets**, not in `appsettings.json`:

```bash
cd receptionHubBackend
```

```bash
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=<host>;Port=5432;Database=postgres;Username=<user>;Password=<password>;SSL Mode=Require"
```

```bash
dotnet user-secrets set "Jwt:Key" "<random string, at least 32 characters>"
```

To generate a key, you can use `openssl rand -base64 48`.

Create the database schema (the migrations also add the exclusion constraint and RLS):

```bash
dotnet tool install --global dotnet-ef
```

```bash
dotnet ef database update
```

Run the API (http://localhost:5143):

```bash
dotnet run --launch-profile http
```

Allowed frontend origins are set in `appsettings.json`, under `Cors:Origins`.

### 2. Frontend

```bash
cd noviFrontend
```

```bash
npm install
```

```bash
npm run dev
```

The app runs at http://localhost:8080. It calls `http://localhost:5143/api` by default. To use another API address, create `noviFrontend/.env`:

```env
VITE_BACKEND_URL=https://your-api.example.com/api
```

Production build:

```bash
npm run build
```

### 3. First login

The project does not create a default account. An existing **Admin** creates staff accounts under **Recepcioneri**. A new, empty database therefore needs the first Admin row added to the `Recepcioneri` table, with a password hash made by the ASP.NET Core `PasswordHasher`.

---

## Project structure

```
receptionHub/
├── receptionHubBackend/          ASP.NET Core Web API
│   ├── Controllers/              REST endpoints
│   │   └── Dtos/                 request / response models with validation
│   ├── Data/                     EF Core DbContext (indexes, relations)
│   ├── Lokalizacija/             English translation of API messages (Accept-Language)
│   ├── Migrations/               EF Core migrations
│   ├── Models/                   entities and enums
│   ├── Services/                 auth, room status, PDF, logging, archiving, background jobs
│   └── Program.cs                DI, JWT, CORS, rate limiting, security headers
├── noviFrontend/                 React + TypeScript SPA
│   └── src/
│       ├── pages/                Dashboard, Rezervacije, NovaRezervacija, Sobe, Gosti, ...
│       ├── components/           layout, shared and shadcn/ui components
│       ├── hooks/                TanStack Query hooks per resource
│       ├── i18n/                 translations (bs / en), language switcher state, date and money formatting
│       ├── services/             Axios API client and resource services
│       ├── contexts/             theme and notifications
│       └── types/dtos/           TypeScript types that match the backend DTOs
└── docs/screenshots/             images used in this README
```

---

## API overview

All routes start with `/api`. Every route needs a `Bearer` token, except login.

| Area | Endpoints |
|---|---|
| Auth | `POST /Autentifikacija/login`, `GET /Autentifikacija/ja`, `POST /Autentifikacija/logout` |
| Statistics | `GET /Statistika/dashboard` |
| Reservations | `GET /Rezervacija`, `GET /Rezervacija/{id}`, `GET /Rezervacija/dostupne-sobe?od&do&brojGostiju`, `POST /Rezervacija`, `PUT /Rezervacija/{id}`, `PATCH /Rezervacija/{id}/status`, `POST /Rezervacija/{id}/prijava` (check-in), `POST /Rezervacija/{id}/odjava` (check-out), `POST /Rezervacija/{id}/otkazi`, `DELETE /Rezervacija/{id}` *(admin)*, `GET /Rezervacija/{id}/faktura-pdf`, `GET /Rezervacija/pdf-izvjestaj` |
| Rooms | `GET /Soba`, `GET /Soba/{id}`, `GET /Soba/slobodne`, `POST /Soba` *(admin)*, `PUT /Soba/{id}` *(admin)*, `PATCH /Soba/{id}/status`, `DELETE /Soba/{id}` *(admin)*, `GET /Soba/stanje-print-pdf` |
| Guests | `GET /Gost`, `GET /Gost/{id}`, `GET /Gost/pretraga`, `GET /Gost/statistika`, `GET /Gost/{id}/dokument`, `POST /Gost`, `PUT /Gost/{id}`, `PATCH /Gost/{id}/oznaciVip`, `DELETE /Gost/{id}` *(admin)*, `GET /Gost/pdfLista` |
| Staff | `GET /Recepcioner` *(admin)*, `GET /Recepcioner/{id}`, `POST /Recepcioner` *(admin)*, `PUT /Recepcioner/{id}`, `PATCH /Recepcioner/{id}/promijeniLozinku`, `DELETE /Recepcioner/{id}` *(admin)* |
| Notifications | `GET /Notifikacija`, `GET /Notifikacija/neprocitane`, `PUT /Notifikacija/{id}/procitaj`, `PUT /Notifikacija/procitaj-sve` |
| Admin | `GET /Log` *(admin)*, `GET /Postavke/booking-status`, `POST /Postavke/toggle-booking` *(admin)*, `POST /BookingWebhook/simuliraj-rezervaciju` *(admin)* |
