# Bloom — full-stack version

Habits, sleep, movement and journal, now with a real backend.

**Stack:** Node.js + Express (server) · MongoDB Atlas via Mongoose (database) · vanilla HTML/CSS/JS (frontend, in `public/`)

## Run it

1. Install Node.js (LTS) from nodejs.org.
2. In this folder, run: `npm install`
3. Copy `.env.example` to `.env` and fill in your Atlas connection string and a secret (see below).
4. Run: `npm start`
5. Open **http://localhost:5000** (do not double-click `index.html` — it needs the server).

## MongoDB Atlas setup

1. Create a free account at mongodb.com/atlas and create a free **M0** cluster.
2. **Database Access** → Add New Database User → username + a simple password (letters and numbers only, so no URL-encoding is needed).
3. **Network Access** → Add IP Address → "Allow access from anywhere" (`0.0.0.0/0`) is fine while learning.
4. **Database** → Connect → Drivers → copy the connection string.
5. Paste it into `.env` as `MONGODB_URI`, replace `<password>` with yours, and make sure `/bloom` comes right before the `?` (that's the database name; Atlas creates it automatically).

Generate `JWT_SECRET` with: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

## How it fits together

```
Browser (public/)  ──fetch /api/...──▶  Express (server.js, app.js, routes/)  ──Mongoose──▶  MongoDB Atlas
```

| Folder / file | Job |
|---|---|
| `server.js` | Starts everything: reads `.env`, connects to MongoDB, starts Express |
| `app.js` | Sets up security headers, JSON parsing, routes, and serves `public/` |
| `models/` | The shape of each collection: User, Habit, Sleep, Workout, Journal |
| `routes/` | The API: `/api/auth`, `/api/habits`, `/api/sleep`, `/api/workouts`, `/api/journal` |
| `middleware/auth.js` | Checks the login cookie before any data route runs |
| `lib/validate.js` | Checks every value coming from the browser |
| `public/js/api.js` | One `api()` function the frontend uses to talk to the server |
| `public/js/auth.js` | Login / sign-up screen and app start-up |

## API

| Method | Path | What it does |
|---|---|---|
| POST | `/api/auth/register`, `/login`, `/logout` | Account + session |
| GET | `/api/auth/me` | Who is logged in |
| GET / POST | `/api/habits` | List / add a habit |
| PATCH / DELETE | `/api/habits/:id` | Tick a day of a week (`{week, day, checked}`) / delete |
| POST | `/api/habits/clear` | Clear one week's ticks (`{week}`); other weeks stay saved |
| GET / POST | `/api/sleep` | List / save a night (same date updates) |
| DELETE | `/api/sleep/:id` | Delete a night |
| GET / POST | `/api/workouts` | Today's list (`?date=YYYY-MM-DD`) / add |
| GET | `/api/workouts/history?before=DATE` | Movement diary: earlier days with what you completed |
| PATCH / DELETE | `/api/workouts/:id` | Tick (`{done}`) / delete |
| GET / POST | `/api/journal` | List / add a page |
| PUT / DELETE | `/api/journal/:id` | Edit / delete a page |

## Weeks and the movement diary

- A Bloom week runs **Monday to Sunday**. Each habit stores its ticks per week (`weeks: { "2026-10-19": { Mon: true } }`), so a new Monday starts with an empty table automatically and finished weeks appear under **Past weeks**. Week 1 is the week you created your account.
- Movement ticks save instantly. Each day's list is its own set of records, so earlier days show up in the **Movement diary**, and each new day starts with the same menu, unticked.

## Security notes

- Passwords are hashed with bcrypt; they are never stored or returned in plain text.
- Login is a signed cookie that JavaScript can't read (`HttpOnly`), and login attempts are rate-limited.
- Every query is scoped to the logged-in user, so nobody can read or change anyone else's data.
- Never commit `.env` to GitHub (it's already in `.gitignore`).

## Deploying later

Services like Render or Railway can run this as-is: set `MONGODB_URI`, `JWT_SECRET` and `NODE_ENV=production` as environment variables, build command `npm install`, start command `npm start`. In Atlas, allow the host's IP (or `0.0.0.0/0`).
