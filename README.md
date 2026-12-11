# CampusCare 360

CampusCare 360 is a local, synthetic-data prototype for the ServiceNow Co-Innovation Day self-service support portal challenge. Students can discover fictional campus services, register, request simulated appointments and track their status. A demo coordinator can review the queue and update requests.

## Try the self-service journey

Open **Solve an issue** and choose **Coursework and deadlines → Ask for more time on an assignment**. The app asks whether you have already tried the official process. If you are getting started, it gives you an extension checklist and an enquiry draft. If you have tried the process and are still stuck, it gives you follow-up steps and a different draft. You can copy the draft and use it outside the portal. No message is sent by CampusCare.

Open **Self-help** without signing in. Choose a topic, such as **Study and deadlines**, then use the checklist to work through a common student problem. Progress is kept in the page while it is open. The checklist sends no data to the server. Use **View matching campus service** if you need more help, or use **Support guide** if you are unsure which service to choose. The service directory links back to the relevant self-help checklist. Signed-in students can still request a simulated appointment.

To preview the portal while the database is unavailable, run `npm run build` followed by `npm exec vite preview -- --host 127.0.0.1`. Open the local URL printed by Vite. The issue solver, self-help checklists and fictional demo directory work in the preview. Live directory data, sign-in and appointments require the API and MongoDB.

## Start locally

Use Node.js 22.12 or newer, npm and a running MongoDB Community Server. The frontend and API both bind to the loopback interface. Install Community Server for your OS and start its service or run a local `mongod` bound to `127.0.0.1` with an empty, writable data directory. [MongoDB Community installation guide](https://www.mongodb.com/docs/manual/installation/)

1. Extract the source ZIP, open a terminal in the folder containing `package.json`, and run `npm ci`.
2. On PowerShell, run `Copy-Item .env.example .env`. On macOS or Linux, run `cp .env.example .env`.
3. Run `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Paste the generated value into `SESSION_SECRET` in `.env`. Keep the other local defaults.
4. Run `npm run dev` and open [the local portal](http://127.0.0.1:5173). Use the exact host and port from `APP_ORIGIN`. If the server cannot connect, check MongoDB is running and the URI includes the intended database name.
5. Select **Create an account**. Use a fictional name such as Avery Demo, the email `avery@campus.example`, ID `DEMO-001`, department Demo Sciences, and a new demo password. Signup starts a session immediately.
6. Choose a directory service, submit a request for today or later (UTC), and open **My appointments**.

To create a coordinator, set `ADMIN_EMAIL=coordinator@campus.example` and choose a different synthetic password in `ADMIN_PASSWORD`. In a second terminal run `npm run admin` once, then clear those two values from `.env`. Use a separate browser profile or sign out of the student account to sign in as the coordinator. Confirm the request in the dashboard. Return to the student session and select **Refresh** to see the updated status and history. The coordinator command creates an account and rejects duplicate emails. Each role uses the same login form.

### Run the built frontend

Run `npm run build`, change `APP_ORIGIN` to `http://127.0.0.1:5000` in `.env`, and run `npm start`. Open [the built local portal](http://127.0.0.1:5000). Express serves the Vite output and the API on the same origin. Stop the dev server before switching modes. If you changed `PORT`, update the built URL and origin accordingly.

### Use an institution-managed Atlas database

Ask the institution's Atlas administrator for a dedicated synthetic-data database, a database user scoped to that database with read/write permissions (including collection and index creation), and an approved network route. Use that route or have the administrator add your specific outbound IP to the project's access list. Copy the Atlas driver URI into `MONGODB_URI`, include the database name before its query string, and percent-encode any special characters in credentials. Keep TLS enabled and the connection string local to the API. Run the same local setup steps after editing the URI. [Atlas driver connection guide](https://www.mongodb.com/docs/atlas/driver-connection/)

### Host one link for the team

Create a Node web service from a repository containing the clean source. For Render, set the build command to `npm ci --include=dev && npm run build`, the start command to `npm start`, and the health check path to `/api/health`. Use a supported Node version from the range in `package.json`. Render assigns the service an HTTPS URL and provides `PORT`. [Render web services](https://render.com/docs/web-services)

Set these values in the host's private environment settings:

- `BIND_HOST=0.0.0.0` so the host can forward traffic to Express.
- Leave `APP_ORIGIN` unset on Render to use its automatically assigned `RENDER_EXTERNAL_URL`. For a custom domain, set `APP_ORIGIN` to the exact HTTPS origin with no subpath. [Render environment variables](https://render.com/docs/environment-variables)
- `TRUST_PROXY=1` when the app is reached through the host's single TLS-terminating proxy. This lets Express detect HTTPS for Secure session cookies.
- `SESSION_SECRET` to a newly generated secret and `MONGODB_URI` to the dedicated Atlas demo database URI.

Allow the hosting service to reach Atlas through your approved network configuration. Verify the database credentials before sharing the link. Then check the health endpoint and sign up with a fictional student before the team walkthrough. Each teammate uses an app login. The database connection string stays with the backend. Anyone who can reach the hosted URL can browse the fictional directory or register a demo student account.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `PORT` | Express loopback port. Defaults to `5000`. Vite uses it for the API proxy. |
| `APP_ORIGIN` | Exact browser origin with scheme and port. Default `http://127.0.0.1:5173`. State-changing JSON requests must match it. |
| `MONGODB_URI` | Required app database URI. Example `mongodb://127.0.0.1:27017/campuscare_demo`. |
| `SESSION_SECRET` | Required signing secret with at least 32 characters. Use generated randomness. Rotation invalidates existing browser cookies. |
| `ADMIN_EMAIL` | Fictional `@campus.example` address for the one-off administrator command. |
| `ADMIN_PASSWORD` | One-off administrator password, at least 12 characters and at most 72 UTF-8 bytes. |
| `OPENAI_API_KEY` | Optional server-only credential. Leave blank for the default offline guide. |
| `OPENAI_MODEL` | Optional Chat Completions model available to the supplied API project. Both AI variables are needed for provider calls. |
| `TEST_MONGODB_URI` | Optional local host and port for integration tests, without a database name. Defaults to `mongodb://127.0.0.1:27017`. |

## Architecture

- **Frontend** uses React, React Router, Vite and Tailwind CSS. The public directory has filters and preparation tips. Protected pages offer an account profile, student appointment tracking and a coordinator dashboard. The frontend uses same-origin Fetch requests.
- **Express API** parses size-limited JSON, validates inputs, checks the configured origin for writes and applies rate limits to authentication and guidance. Session middleware regenerates the session at login and destroys it at logout. Each protected request loads the current user and checks their role on the server.
- **MongoDB** persists app data through Mongoose. At API startup the app ensures model indexes and inserts missing fictional directory services. The session middleware uses connect-mongo and MongoDB expiration indexes.
- **Cookies** carry the signed session ID and use HttpOnly, SameSite=Lax and an eight-hour lifetime. The loopback HTTP demo omits the Secure flag so the browser can accept the cookie. An HTTPS origin enables Secure cookies and HSTS. This mode expects an actual HTTPS connection through a trusted loopback proxy that sets the forwarded protocol.
- **Passwords** use bcrypt with cost factor 12. MongoDB unique indexes enforce case-normalized email and normalized student ID uniqueness. Public signup always creates a student. The coordinator role is assigned by the CLI.
- **AI guidance** runs offline by default. When both server variables are set and a visitor explicitly selects optional AI routing, the API sends a static instruction and the selected category to the provider. It accepts only the matching allowlisted category and renders locally authored guidance. Missing configuration, unexpected output, timeouts and provider failures fall back to offline guidance. The app stores no guidance inputs or responses. Enabling an external model can incur usage charges. [OpenAI Chat Completions API](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create)

### MongoDB collections

| Collection | Contents |
| --- | --- |
| `users` | Fictional name, normalized email, optional demo student ID and department, bcrypt password hash, role and timestamps. |
| `services` | Unique slug, category, service name, description and a preparation resource. |
| `appointments` | Student and service references, preferred calendar day, current status, timestamped status history and record timestamps. |
| `sessions` | Server-side authentication session, associated user ID and expiry. |

### API

Paths below start with `/api`. Write routes require `Content-Type: application/json` and the configured `Origin`. A successful signup or login sets the session cookie. Ordinary browser requests handle it automatically.

| Method and path | Access | Input or result |
| --- | --- | --- |
| `GET /health` | Public | Database readiness. |
| `GET /services` | Public | Seeded directory and preparation tips. |
| `POST /guidance` | Public | `category` and optional boolean `useAI`. Returns a source and guidance. |
| `POST /auth/signup` | Public | `fullName`, `email`, `studentId`, `department`, `password`, `confirmPassword`. |
| `POST /auth/login` | Public | `email` and `password`. |
| `GET /auth/me` | Public | Public profile or JSON `null`. |
| `POST /auth/logout` | Public | Empty JSON object. Clears the session and cookie. |
| `GET /appointments` | Student | Only that student's requests and history. |
| `POST /appointments` | Student | `serviceId` and `preferredDay` in `YYYY-MM-DD`. |
| `GET /admin/appointments` | Admin | Queue without student identity fields. |
| `PATCH /admin/appointments/:id` | Admin | Expected current `from` and target `status`. Stale updates return 409. |

Allowed transitions are Requested → Confirmed or Cancelled, and Confirmed → Completed or Cancelled. Updates change the status and append history in one database operation. Terminal statuses have no outgoing transition.

## Tests

- `npm test` runs unit tests for input validation, cookie configuration and mocked AI success and fallback behavior. MongoDB and a provider key are unnecessary.
- `npm run test:integration` runs the API on an ephemeral loopback port using a running local MongoDB server. It creates and removes a randomly named test database. It checks signup, duplicates, bcrypt, login and logout, persisted sessions, role and ownership restrictions, directory data, offline guidance, and appointment status history and conflict handling.
- `npm run build` verifies the React and Tailwind production compilation.
- For a browser smoke check, follow the local student and coordinator walkthrough. Also try the support guide with AI disabled, reload the student session and confirm that a signed-out visit to the appointment page redirects to login.

## Prototype limits

Appointments are simulated requests. They do not reserve a time slot, send notifications or connect to a campus system. Directory entries and tips are fictional. The guide is a directory navigator with predefined topics. It offers no clinical evaluation, treatment guidance or emergency service. Use synthetic identities and passwords throughout.

The local prototype has no email verification, account recovery, identity provider, accessibility audit, institutional privacy review or production operations controls. The dashboard and data model are sized for a small demonstration. Hosting, Atlas provisioning and live AI requests are outside the local walkthrough.
