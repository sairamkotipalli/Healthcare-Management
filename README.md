# Healthcare Management

Appointment booking and medical records for a hospital. Patients book visits, doctors see their
schedule and write records, reception manages everyone's appointments, and administrators see reports.

## Structure

| Folder | Contents |
| --- | --- |
| `web/` | Website (Next.js 16, React 19, TypeScript) |
| `web/src/app/` | Pages. The folder path is the address; `(site)` holds everything that needs an account |
| `web/src/components/` | Pieces used by several pages: booking form, time picker, chart, navigation |
| `web/src/lib/` | Sign-in state, calls to the API, loading and refreshing data, dates and money |
| `web/src/styles/` | Colours, form controls and tables shared by every page, then one file per component |
| `server/` | API (Spring Boot 2.7, Java 17) |
| `server/src/main/java/.../controller` | API addresses |
| `server/src/main/java/.../service` | Booking rules, access to records, notifications |
| `server/src/main/java/.../repository` | Database queries |
| `server/db/schema.sql` | All tables, with notes on what each one is for |
| `server/db/load-demo-data.sh` | Fills the database with made-up people and visits for a demonstration |

## Why these technologies

- **Next.js**: pages are prepared at build time and loaded in advance, so moving between them is instant.
  The browser only talks to this one site, which passes `/api` on to the Java server.
- **Spring Boot and Spring Security**: access rules per role sit in one file, `SecurityConfig.java`.
- **MySQL**: bookings need transactions and row locks, so two people cannot take the same time.
- **JWT sign-in**: the server keeps no session, so it can restart or run as several copies.

## Run locally

You need Java 17, Maven, Node 22 and MySQL 8 or newer.

1. Create an empty database called `healthcare`.
2. Copy `server/.env.example` to `server/.env` and fill in the values. Git ignores this file.
3. Start the website and the API together from the project folder:

```bash
./start-local.sh
```

Open http://localhost:3000. To change pages and see the result at once, run `npm run dev` inside `web/`
while the API is running. The API creates missing tables on its first start, and an `admin`
account with the password from `ADMIN_PASSWORD`.

### Tests

```bash
cd server && mvn test
```

They need no MySQL: each run uses an empty database in memory. They cover booking, people booking the
same time at once, invoices, working hours and who may see what.

### Demo data

Add `DEMO_PASSWORD=...` to `server/.env`, then run:

```bash
./server/db/load-demo-data.sh
```

It adds doctors, patients, visits, records and invoices, all made up, and all with that one password.
Dates are counted from today, so run it again on the day of a demonstration. Never load it into a real hospital's database.

## Database

| Table | Purpose |
| --- | --- |
| `users` | Sign-in accounts of every role |
| `patients`, `doctors`, `receptionists` | Details for each role, linked to `users`. `doctors` also holds working days and hours: nobody can book outside them |
| `appointments` | Visits, their status and fee |
| `doctor_availability` | Time slots; a booked slot cannot be booked again |
| `medical_records`, `medical_record_prescriptions` | Result of a visit and its medicines |
| `file_reports` | Files attached to a record |
| `payments` | Invoices. Saving the medical record completes a visit and creates an unpaid one; reception marks it as paid |
| `notifications` | Messages to users |
| `profile_pictures` | Profile pictures, kept here so they survive a restart of the host |
| `health_tips`, `campaigns` | Public health information |
| `audit_logs` | Reserved, not used yet |

## Hosting

Two Vercel projects from this repository:

| Project | Root folder | Settings |
| --- | --- | --- |
| Website | `web` | `BACKEND_URL`: address of the API project, without a slash at the end. Deploy again after changing it |
| API | `server` (uses `Dockerfile.vercel`) | `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `ADMIN_PASSWORD` |

The hosted API runs with the `prod` profile (`application-prod.properties`) and expects
`server/db/schema.sql` to be loaded into the database first.
