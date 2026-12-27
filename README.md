# Dev Interview Preparation

A React single-page app for practicing technical interview questions across 25+ topics. It uses Firebase Authentication for sign-in and Cloud Firestore for topics, questions, users, and private notes.

**Live site:** [dev-interview-preparation.web.app](https://dev-interview-preparation.web.app/)

## Run the project

From the project root, start the app with Docker Compose:

```bash
docker compose up --build
```

Compose reads its file selection and settings from the root `.env` file. To get started, copy the example and check the development settings:

```bash
cp .env.example .env
```

With the development settings below, open [http://localhost:4444](http://localhost:4444). Stop the app with `Ctrl+C`; run `docker compose down` to remove its container.

## Development with Docker

The development Compose file runs Vite with hot reload. In the root `.env`, use:

```dotenv
COMPOSE_FILE=docker-compose.dev.yml
WEB_HTTP_PUBLISH_PORT=4444
```

Select **only** `docker-compose.dev.yml` for development; do not include `docker-compose.yml`. The dev file is a complete Compose configuration and does not need the production file. The root `.env.example` also lists the `VITE_FIREBASE_*` settings that the app needs; fill those in with the Firebase web app configuration.

After updating `.env`, run `docker compose up --build` from the project root. Vite serves the app at `http://localhost:4444` (or the port set by `WEB_HTTP_PUBLISH_PORT`).

### Run without Docker

Install dependencies and start Vite from the client directory:

```bash
cd client
npm install
npm run dev
```

For local Firebase configuration, put the `VITE_FIREBASE_*` values in `client/.env.local`.

## Production deployment

The production site is hosted on **Firebase Hosting** and uses **Cloud Firestore**:

https://dev-interview-preparation.web.app/

Before deploying, install the Firebase CLI, sign in with `firebase login`, and make sure the CLI is targeting the `dev-interview-preparation` project. Set the Firebase web app values in `client/.env.production`; Vite includes these values in the production bundle.

Build the client, then deploy from the repository root:

```bash
cd client
npm run build
cd ..
firebase deploy
```

Production Firebase deployments (Firebase Hosting and Firestore) use the Firebase/Google account `zi****@g***.com`. Sign in to the Firebase CLI with this account (`firebase login`) before running `firebase deploy`.

The build output is written to `client/dist`, which Firebase Hosting serves. The root `firebase.json` also configures Firestore rules and indexes for deployment.

## Features

- Browse topics and filter/search the topic list.
- Read Markdown-formatted questions and answers, with difficulty labels.
- Track completed questions in browser local storage.
- Sign in with Google to save private notes per question.
- Use the protected `/admin` area to manage topics and questions.
- Switch between dark and light themes.
- Practice mode (`/practice`, Google sign-in required): spaced-repetition flashcards (FSRS). Recall first, reveal the answer, then rate Again/Hard/Good/Easy; missed cards return sooner. Progress and streaks are saved per user in Firestore.

## Install on your phone (PWA)

Open the deployed site in Safari on iPhone, tap Share, then **Add to Home Screen**. On Android/desktop Chrome use **Install app**. The app updates itself after each deploy.

## Technology

| Area | Technology |
| --- | --- |
| Frontend | React 18, React Router 7 |
| Development/build | Vite 5 |
| Styling | CSS with custom properties |
| Authentication | Firebase Authentication |
| Data | Cloud Firestore |
| Hosting | Firebase Hosting |
| Container development | Docker Compose and Vite HMR |

## Firebase and access

The app's Firebase client configuration is read from `VITE_FIREBASE_*` environment variables. These are client-side values included in the browser bundle; never put server credentials or private secrets in them.

Firestore has four root collections:

| Collection | Purpose |
| --- | --- |
| `topics` | Topic cards and question counts |
| `questions` | Questions, answers, difficulty, and topic references |
| `users` | User profiles and roles |
| `notes` | Private per-user notes, keyed by user and question |

Practice mode also stores per-user subcollections under `users/{uid}`: `reviews/{questionId}` (FSRS card state) and `practice/stats` (streak and daily counters). They are owner-only; deploy `firestore.rules` (`firebase deploy --only firestore:rules`) after pulling this feature.

Topics and questions are publicly readable and writable only by admins. Notes are restricted to their owner by `firestore.rules`. Google sign-in creates a regular user profile; an admin must be provisioned manually in Firebase Authentication and Firestore with `role: "admin"` on their `users/{uid}` document.

## Project layout

```text
.
├── client/
│   ├── src/
│   │   ├── components/     # Shared UI, including header and note editor
│   │   ├── contexts/       # Authentication context
│   │   ├── hooks/          # Firestore data, progress, notes, and theme
│   │   ├── lib/            # Firebase client setup
│   │   └── pages/          # Public pages and admin screens
│   └── vite.config.js
├── docker/client/          # Multi-stage Dockerfile and nginx config
├── scripts/                # Firestore maintenance scripts
├── docker-compose.yml      # Production-style local nginx container
├── docker-compose.dev.yml  # Development Vite container with hot reload
├── firebase.json           # Hosting, Firestore rules, and indexes config
└── firestore.rules         # Firestore access control
```

## Useful commands

| Command | Run from | Purpose |
| --- | --- | --- |
| `docker compose up --build` | Project root | Build and run the selected Compose configuration |
| `docker compose down` | Project root | Stop and remove the Compose container |
| `npm run dev` | `client/` | Start the local Vite development server |
| `npm test` | `client/` | Run unit tests (Vitest) |
| `npm run build` | `client/` | Build the production bundle into `client/dist` |
| `npm run lint` | `client/` | Run ESLint |
| `npm run sync-counts` | Project root | Reconcile topic question counts with Firestore |
