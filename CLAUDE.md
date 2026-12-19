# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running the project

The public site is the built copy: `npm run build`, then nginx serves `dist/` and sends `/api/` to
`node server.js` on 127.0.0.1:3005. **Never expose the Vite dev server to the internet**: it lets
visitors read files and run commands.

`server.js` needs `ADMIN_PASSWORD` in `.env` (not committed) and will not start without it.

```bash
npm run dev       # local editing only, proxies /api to port 3005
node server.js    # admin API
npm run build     # production build (dist/)
npm run lint      # ESLint
```

## Architecture

This is a personal portfolio/blog site for Tami Titheridge built with Vite + React.

### Data flow

Content is stored in two layers that are merged at runtime:

1. **JS fallbacks** — `src/data/{posts,work,testimonials,platforms}.js` — hardcoded defaults bundled into the app.
2. **Persisted overrides** — `public/data/{section}.json` — written by the admin panel via the Express API and served as static files. These take precedence over the JS fallbacks.

`DataContext` (`src/context/DataContext.jsx`) fetches all five sections from `/api/data/*` on mount, falling back to the JS defaults if the API returns nothing. All pages consume data exclusively through the `useData()` hook.

### Express API (`server.js`)

Handles admin writes only — reads go straight to the static JSON files. Protected routes require `X-Admin-Password` header matching `ADMIN_PASSWORD` in `.env`. Sections are allowlisted: `hero`, `work`, `testimonials`, `platforms`, `posts`. On the live site, Cloudflare Access also guards `/admin`, `/api/auth`, `/api/change-password`, `/api/photo` and `/api/save`. **Any new admin endpoint must be added to that Access app**; `/api/data` stays public and read-only. Photo uploads land in `public/uploads/tami-photo.{ext}`.

### Admin panel (`/admin`)

Password stored in `sessionStorage`. Navbar and Footer are hidden on `/admin`. Each section has its own editor component in `Admin.jsx` with a `SaveBar` that tracks dirty state. Saving calls `PUT /api/save/{section}` and immediately updates the React context on success.

### Routes

- `/` — Home (hero, work experience, testimonials, platforms sections)
- `/blog` — Blog listing with category filter
- `/blog/:slug` — Individual blog post
- `/admin` — Password-protected content editor
