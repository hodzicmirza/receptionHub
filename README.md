# ReceptionHub

**ReceptionHub** is a hotel front-desk management system: reservations, rooms, guests and staff in one place. Receptionists can check guests in and out, see room occupancy live, generate PDF invoices and reports, and see daily arrivals and departures on a dashboard.

The backend is an **ASP.NET Core (.NET 10)** REST API on **PostgreSQL** (hosted on Supabase). The frontend is a **React + TypeScript** single-page app. The user interface is available in **Bosnian and English**.

![Dashboard](docs/screenshots/02-dashboard.png)

---

## Contents

- [Screenshots](#screenshots)
- [Features](#features)
- [Phone document capture (QR code)](#phone-document-capture-qr-code)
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
| **Phone capture: QR code on the computer** | **The photo arrives in the guest form** |
| ![QR code](docs/screenshots/09-capture-qr.png) | ![Photo received](docs/screenshots/12-capture-received.png) |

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
- Upload a scan of an ID document (image or PDF), or take a photo of it with a phone by scanning a QR code. See [Phone document capture](#phone-document-capture-qr-code).
- The list never sends the scans; a scan loads only when you open it.
- Debounced search and pagination.

**Staff and administration**
- Two roles: **Admin** and **Receptionist**.
- Admins manage staff accounts, settings and the Booking.com simulation.
- An audit log records important actions.
- Notifications for new bookings and for today's arrivals and departures.

**Languages**
- The whole interface is available in Bosnian and English. Use the language menu in the top bar (or on the login page) to switch.
- The first visit picks the language from the browser: Bosnian for bs/hr/sr, English for anything else. The choice is saved in the browser.
- Dates, numbers and currency follow the selected language.
- The frontend sends `Accept-Language` with every request. The backend then returns its messages, validation errors and notifications in the same language. Messages are written in English in the code and translated to Bosnian in one place (`receptionHubBackend/Localization`).
- PDF invoices, guest sheets and reports are generated in the selected language.

**Automation (background services)**
- Every 5 minutes, the system updates room statuses and checks out guests whose departure time has passed (the room then goes to *cleaning*). It also creates notifications for the day's arrivals and departures.
- Every night, the system archives finished reservations that are more than 30 days old.
- A Booking.com channel simulation creates test bookings. It is off by default and only an admin can turn it on.

---

## Phone document capture (QR code)

When a guest is entered (in **Guests → New guest** or in **New reservation**), the receptionist can take a photo of the guest's ID card or passport with a phone instead of scanning it:

1. Click **Scan with phone** next to the document field. The computer shows a QR code.
2. Scan the QR code with the phone's camera. The phone opens the capture page; no sign-in is needed on the phone.
3. Tap **Take photo**. The phone's camera opens. Check the photo and tap **Send to computer**.
4. The photo appears in the guest form on the computer within about two seconds. Save the guest as usual.

| QR code on the computer | Capture page on the phone | Photo check on the phone |
|---|---|---|
| <img src="docs/screenshots/09-capture-qr.png" width="300"> | <img src="docs/screenshots/10-capture-phone.png" width="220"> | <img src="docs/screenshots/11-capture-phone-preview.png" width="220"> |

```mermaid
sequenceDiagram
    participant D as Computer (signed in)
    participant API as Backend
    participant P as Phone
    D->>API: POST /DocumentCapture/session
    API-->>D: token (valid 10 min)
    D->>D: show QR code with /capture/{token}
    P->>API: GET /DocumentCapture/{token} (is the link valid?)
    P->>P: take photo, reduce to max. 1600 px JPEG
    P->>API: POST /DocumentCapture/{token} (photo)
    loop every 2 seconds
        D->>API: GET /DocumentCapture/session/{token}
    end
    API-->>D: photo (the session is then deleted)
```

**Requirements**

- The phone must be on the same network (Wi-Fi) as the computer that runs the app, and the computer's firewall must allow port 8080.
- In development the QR link uses the computer's LAN address automatically (for example `http://192.168.1.10:8080/capture/...`). The Vite dev server forwards `/api` to the backend, so the phone only needs to reach port 8080.
- If the app runs behind another address (for example a reverse proxy or a public domain), set `DocumentCapture:PublicBaseUrl` in the backend configuration to the address the phone should open.
- The page uses the phone's built-in camera through the file picker, which works over plain HTTP. No camera permission for the website is needed.

**Security**

- The link contains a random 256-bit token. It works for 10 minutes and for one photo only.
- Only the receptionist who created the QR code can collect the photo.
- The server accepts only real JPEG, PNG or WebP images (it checks the file content, not the name) up to 6 MB, and limits each IP address to 30 requests per minute.
- Photos are kept only in the server's memory until the computer collects them. They are never written to disk. The phone removes location (EXIF) data when it reduces the photo.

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
| QR codes | qrcode.react |

---

## Architecture

```mermaid
flowchart LR
    U[Receptionist / Admin<br/>browser] --> FE[React SPA<br/>frontend :8080]
    PH[Phone<br/>QR document capture] --> FE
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
- **Hotel time.** The database stores all times in UTC. Check-in (14:00) and check-out (11:00) are in the hotel's time zone (`Europe/Sarajevo`). `HotelTime` does the conversion, so the number of nights is always correct.

---

## Reservation and room lifecycle

```mermaid
stateDiagram-v2
    [*] --> Confirmed: create
    Confirmed --> CheckedIn: check-in
    Confirmed --> Cancelled: cancel
    Confirmed --> NoShow: no-show
    CheckedIn --> CheckedOut: check-out (manual or automatic)
    CheckedOut --> [*]
    Cancelled --> [*]
    NoShow --> [*]
```

| Reservation status | Meaning | Room status that follows |
|---|---|---|
| `Confirmed` (1) | Guest not arrived yet | `Reserved` from the arrival day |
| `CheckedIn` (2) | Guest checked in | `Occupied` |
| `CheckedOut` (3) | Guest checked out | `Cleaning`, until staff mark it `Available` |
| `Cancelled` (4) | Cancelled | Room is free again |
| `NoShow` (5) | No-show | Room is free again |

Room status `OutOfOrder` is set by staff, and the automatic rules never change it. Check-in is not possible for a room that is out of order.

---

## Security

- Every endpoint needs a valid JWT, except login and the phone side of document capture (which uses a single-use token instead). Admin-only operations check the `Admin` role.
- Tokens are signed with a key of at least 256 bits. The key comes from configuration; there is no key in the source code. The server checks issuer, audience and expiry (8 hours).
- When an admin deactivates a user, changes their role or changes their password, the user's existing tokens stop working within a minute.
- Login is limited to 10 attempts per minute per IP. All other API calls are limited to 300 requests per minute per user. The login response does not show whether the username exists.
- Passwords need at least 8 characters with at least one letter and one digit. The server stores them as salted hashes and upgrades old hashes automatically.
- Uploaded documents are checked for type (image or PDF) and size. Phone photos are checked by their file content.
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
cd frontend
```

```bash
npm install
```

```bash
npm run dev
```

The app runs at http://localhost:8080. In development it calls the API through the Vite proxy (`/api` → `http://localhost:5143`), so phones on the local network can use it too. A production build calls `http://localhost:5143/api` by default. To use another API address, create `frontend/.env`:

```env
VITE_BACKEND_URL=https://your-api.example.com/api
```

Production build:

```bash
npm run build
```

### 3. First login

The project does not create a default account. An existing **Admin** creates staff accounts under **Staff**. A new, empty database therefore needs the first Admin row added to the `Receptionists` table (`Role` = 1), with a password hash made by the ASP.NET Core `PasswordHasher`.

---

## Project structure

```
receptionHub/
├── receptionHubBackend/          ASP.NET Core Web API
│   ├── Controllers/              REST endpoints
│   │   └── Dtos/                 request / response models with validation
│   ├── Data/                     EF Core DbContext (indexes, relations)
│   ├── Localization/             Bosnian translation of API messages and PDFs (Accept-Language)
│   ├── Migrations/               EF Core migrations
│   ├── Models/                   entities and enums
│   ├── Services/                 auth, room status, PDF, logging, archiving, background jobs
│   └── Program.cs                DI, JWT, CORS, rate limiting, security headers
├── frontend/                     React + TypeScript SPA
│   └── src/
│       ├── pages/                Dashboard, Reservations, NewReservation, Rooms, Guests, DocumentCapture (phone), ...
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
| Auth | `POST /Auth/login`, `GET /Auth/me`, `POST /Auth/logout` |
| Statistics | `GET /Stats/dashboard` |
| Reservations | `GET /Reservation`, `GET /Reservation/{id}`, `GET /Reservation/availability`, `GET /Reservation/available-rooms?from&to&guestCount`, `POST /Reservation`, `PUT /Reservation/{id}`, `PATCH /Reservation/{id}/status`, `POST /Reservation/{id}/check-in`, `POST /Reservation/{id}/check-out`, `POST /Reservation/{id}/cancel`, `DELETE /Reservation/{id}` *(admin)*, `GET /Reservation/{id}/invoice-pdf`, `GET /Reservation/report-pdf` |
| Reservation guests | `GET /ReservationGuest/reservation/{reservationId}`, `GET /ReservationGuest/guest/{guestId}`, `POST /ReservationGuest`, `PUT /ReservationGuest/{id}`, `PATCH /ReservationGuest/{id}/main-guest`, `DELETE /ReservationGuest/{id}` |
| Rooms | `GET /Room`, `GET /Room/{id}`, `GET /Room/number/{roomNumber}`, `GET /Room/status/{status}`, `GET /Room/type/{type}`, `GET /Room/free`, `POST /Room` *(admin)*, `PUT /Room/{id}` *(admin)*, `PATCH /Room/{id}/status`, `DELETE /Room/{id}` *(admin)*, `GET /Room/occupied/invoice-pdf`, `GET /Room/status-sheet-pdf` |
| Guests | `GET /Guest`, `GET /Guest/{id}`, `GET /Guest/search`, `GET /Guest/vip`, `GET /Guest/stats`, `GET /Guest/{id}/document`, `POST /Guest`, `PUT /Guest/{id}`, `PATCH /Guest/{id}/vip`, `DELETE /Guest/{id}` *(admin)*, `POST /Guest/{id}/archive` *(admin)*, `GET /Guest/pdf/{id}`, `GET /Guest/list-pdf` |
| Document capture | `POST /DocumentCapture/session`, `GET /DocumentCapture/session/{token}`, `DELETE /DocumentCapture/session/{token}`; phone, no JWT: `GET /DocumentCapture/{token}`, `POST /DocumentCapture/{token}` |
| Staff | `GET /Receptionist` *(admin)*, `GET /Receptionist/{id}`, `POST /Receptionist` *(admin)*, `PUT /Receptionist/{id}`, `PATCH /Receptionist/{id}/change-password`, `DELETE /Receptionist/{id}` *(admin)* |
| Notifications | `GET /Notification`, `GET /Notification/unread`, `PUT /Notification/{id}/read`, `PUT /Notification/read-all` |
| Admin | `GET /Log` *(admin)*, `GET /Settings/booking-status`, `POST /Settings/toggle-booking` *(admin)*, `POST /BookingWebhook/simulate-reservation` *(admin)*, `DELETE /Reservation/clear-mock` *(admin)* |
