<div align="center">

# 🎉 PartyPlanner

**Plan the budget, guests and every little detail, without the headache.**

AI-generated party plans · vendor marketplace · bookings & payments, all in one place.

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Postgres](https://img.shields.io/badge/PostgreSQL-Prisma-336791?logo=postgresql&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-4-38bdf8?logo=tailwindcss&logoColor=white)

</div>

<p align="center">
  <img src="docs/screenshot-home.png" alt="PartyPlanner landing page: a party dashboard with countdown, guests, to-dos and budget" width="900" />
</p>

---

## ✨ What it does

| | |
|---|---|
| 🤖 **AI Planner** | Describe your event and get a full plan: activities, a category-by-category budget and a shortlist of services, generated in the background. |
| 🛍️ **Explore services** | Browse vendors and packages, read reviews, save favourites and send booking requests. |
| 📅 **My events** | Track every event, its plan, budget and booked vendors. |
| 💳 **Payments** | Pay deposits through Paystack, view transactions, download receipts, manage saved methods and request refunds. |
| 🔔 **Notifications** | Stay up to date on vendor responses and payment updates. |
| 🔐 **Accounts** | Email + password with **email verification**, or Google sign-in. |

## 🧱 Tech stack

- **Framework:** Next.js 16 (App Router) · React 19 · TypeScript
- **UI:** Tailwind CSS 4 · shadcn/ui · Base UI · framer-motion
- **Data:** PostgreSQL via Prisma 7
- **Auth:** Auth.js (NextAuth) with Credentials + Google, JWT sessions
- **Queue & limits:** BullMQ + Redis (plan generation worker, rate limiting)
- **AI:** Google Gemini by default; Anthropic, OpenRouter and Hugging Face are supported
- **Payments:** Paystack
- **Email:** Nodemailer (any SMTP provider)
- **Tests:** Vitest

## 🚀 Getting started

### Prerequisites
- Node.js 20+
- PostgreSQL
- Redis (`docker run -d -p 6379:6379 redis:7`)

### Setup

```bash
git clone <your-repo-url>
cd PartyPlanner/next-app
npm install

cp .env.example .env      # then fill in the values below
npm run db:migrate        # create the database tables
npm run db:seed           # optional: demo vendors and data

npm run dev               # http://localhost:3000
npm run worker            # in a second terminal: processes AI plan generation
```

### Environment variables

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection (default `redis://localhost:6379`) |
| `AUTH_SECRET` | Random secret for Auth.js (`npx auth secret`) |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Google OAuth credentials |
| `AI_PROVIDER` / `AI_MODEL` | `google` (default), `anthropic`, `openrouter` or `huggingface` |
| `GOOGLE_AI_API_KEY` etc. | API key for the chosen AI provider |
| `PAYSTACK_SECRET_KEY` / `PAYSTACK_PUBLIC_KEY` | Paystack **test** keys |
| `APP_URL` | Public base URL (used in email links and payment redirects) |
| `SMTP_URL` | e.g. `smtps://user%40gmail.com:app-password@smtp.gmail.com:465` |
| `MAIL_FROM` | Sender, e.g. `PartyPlanner <you@gmail.com>` |

> 💡 **No SMTP yet?** Leave `SMTP_URL` empty in development. The email verification link is printed in the server log instead.
> For Gmail, use an [App Password](https://myaccount.google.com/apppasswords) and URL-encode the `@` in your address as `%40`.

> 🔒 Never commit `.env`.

## 📜 Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Production build and server |
| `npm run worker` | Run the plan-generation worker |
| `npm run db:migrate` | Apply Prisma migrations |
| `npm run db:seed` | Seed demo data |
| `npm test` | Run the Vitest suite |
| `npm run typecheck` · `npm run lint` | Static checks |

## 🗂️ Project layout

```
app/            Routes: (auth) pages, (app) signed-in pages, api/ route handlers
components/     UI by feature (auth, planner, payments, services, ...) + ui/ primitives
modules/        Domain logic per feature (planner, payments, vendors, ...)
lib/            Shared infra: auth, env, prisma, redis, rate limiting, email
workers/        BullMQ worker that generates plans
prisma/         Schema, migrations and seed data
tests/          Vitest tests
```

## 🔑 How sign-up works

1. Sign up with email and password → a single-use verification link (valid 24h) is emailed.
2. Click the link → your email is verified and you can log in.
3. Google sign-in skips this step, since Google has already verified the address.

## 💳 Payments

Payments run through Paystack. After checkout, Paystack redirects to `/api/payments/verify`, which confirms the transaction and lands you on `/payments` with a success animation. Use Paystack **test** keys in development.

## 🤝 Contributing

1. Create a branch: `git checkout -b feature/your-idea`
2. Run `npm run typecheck && npm run lint && npm test`
3. Open a pull request

---

<div align="center">Made with 🎈 for people who love a good party.</div>
