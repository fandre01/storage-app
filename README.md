# Storage Operations MVP

This project is a starter app for student storage operations (pickup, storage, delivery) with tote tracking.

## What it includes

- Student record creation
- Tote creation and assignment to student
- Tote status workflow: `created` → `picked_up` → `in_storage` → `out_for_delivery` → `delivered`
- Tote storage location tracking
- Printable tote label page with QR code
- Local JSON persistence (no database setup required for MVP demo)
- Account login with role-based access (`user` and company owner)
- Data privacy: users can only access their own records
- Owner visibility: only the company owner account can access all records

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

### Configure the company owner account

To control which account can see all data, set:

```bash
COMPANY_OWNER_EMAIL=owner@yourcompany.com
```

Behavior:

- The configured owner email is the only account with full visibility.
- All other registered accounts are restricted to their own data.
- If not set, first registered account becomes owner (fallback behavior).

## Data storage

- Records are saved in `data/store.json`
- This file is created automatically when you first run the app

## API endpoints

Authentication:

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`

Protected data endpoints (require login):

- `GET /api/students`
- `POST /api/students`
- `GET /api/students/:id`
- `GET /api/totes`
- `POST /api/totes`
- `GET /api/totes/:id`
- `PATCH /api/totes/:id`
- `GET /api/labels/:toteId` (returns QR SVG)

## Suggested next upgrades for production

- Replace JSON file with PostgreSQL (Supabase)
- Add staff login roles (admin/driver)
- Add mobile scan workflow with camera
- Add SMS reminders for pickup and delivery windows
- Add route optimization for delivery runs
