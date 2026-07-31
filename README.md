# SympoBus — Symposium & Student Bus Route Management System

A centralized platform that helps students discover college symposiums and find the available college and government buses for those events. Built with role-based access control for three admin roles.

## Features

**Students (no login required)**
- Browse symposium posters and details
- View registration links, dates, venues, and coordinator contacts
- Search buses by bus number, college, route, or bus stop
- View college and government bus routes, stops, and timings

**College Admin** (login required, own-college only)
- Create, edit, and delete symposiums with poster, description, date, venue, registration link, and coordinator details
- Manage college-operated buses (bus number, route, stops, timings, driver info)

**Transport Admin** (login required)
- Manage government buses (bus number, route, stops, timings)
- Map government buses to colleges

**Super Admin** (login required, full access)
- Manage all colleges (create, edit, delete)
- Create and delete college admin and transport admin accounts
- View platform-wide reports and analytics
- Oversee all symposiums and buses

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React + TypeScript + Vite |
| Styling | Tailwind CSS + Framer Motion |
| Icons | Lucide React |
| Routing | React Router |
| Backend / Database | Supabase (Postgres + Auth + Row Level Security) |
| Auth | Supabase email/password with JWT sessions |

> The original spec called for Node.js/Express/MongoDB. This implementation uses Supabase (Postgres) as the backend because it is the provisioned database for this project. All the same concepts apply — JWT auth, password hashing (bcrypt via Postgres `crypt`), role-based access control, and server-enforced authorization — but they are implemented through Supabase's Row Level Security and SECURITY DEFINER functions instead of Express middleware.

## Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Super Admin | superadmin@symobus.in | SuperAdmin@123 |
| College Admin (PSG) | psgadmin@symobus.in | CollegeAdmin@123 |
| Transport Admin | transportadmin@symobus.in | TransportAdmin@123 |

## Security

- **JWT Authentication** via Supabase Auth with bcrypt password hashing
- **Row Level Security** on every database table
- **Role-based access control** enforced server-side through SECURITY DEFINER functions
- **Column-level privileges** so admins cannot change their own role or college binding
- **Protected routes** on the frontend that redirect unauthorized users
- **Ownership checks**: college admins can only edit their own college's data
- All privileged mutations (creating admins, editing symposiums/buses) go through RPC functions that re-check the caller's role before performing the write — the browser cannot bypass them

## Folder Structure

```
src/
├── components/
│   ├── layout/          # Public navbar/footer, admin dashboard shell
│   ├── ui/              # Reusable UI: Button, Input, Modal, Badge, etc.
│   ├── ProtectedRoute.tsx
│   ├── SymposiumCard.tsx
│   └── BusList.tsx
├── lib/
│   ├── supabase.ts      # Supabase client
│   ├── types.ts         # TypeScript types
│   ├── auth.tsx         # Auth context + hooks
│   ├── theme.tsx        # Dark/light mode context
│   ├── toast.ts         # Toast notifications
│   └── data.ts          # Data access helpers
├── pages/
│   ├── HomePage.tsx
│   ├── SymposiumsPage.tsx
│   ├── SymposiumDetailPage.tsx
│   ├── SearchBusPage.tsx
│   ├── CollegesPage.tsx
│   ├── LoginPage.tsx
│   └── admin/           # Dashboard pages for each role
├── App.tsx              # Router + route definitions
├── main.tsx             # App entry with providers
└── index.css            # Global styles + design system
```

## Installation Guide

```bash
# Install dependencies
npm install

# Start the development server (runs automatically in Bolt)
npm run dev

# Build for production
npm run build

# Type check
npm run typecheck
```

Environment variables are pre-configured:
- `VITE_SUPABASE_URL` — Supabase project URL
- `VITE_SUPABASE_ANON_KEY` — Supabase anon key

## Deployment Guide

**Frontend → Vercel**
1. Push the repository to GitHub
2. Import the project in Vercel
3. Set the build command to `npm run build` and output directory to `dist`
4. Add environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
5. Deploy

**Database → Supabase**
The Postgres database, auth, and RLS policies are already provisioned on Supabase. No additional deployment is needed — the frontend connects directly via the Supabase JS client.

## Future Scope

The following features are intentionally excluded from Version 1 (no AI features per the spec) and are planned for future releases:

- Live Bus Tracking with GPS
- AI Chatbot for bus and symposium queries
- Bus Arrival Prediction
- Traffic Prediction
- Push Notification System
- Google Maps Integration
- AI-powered Symposium Recommendation System
