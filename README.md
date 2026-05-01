# Nuxt Shopping Lists

Nuxt 4 SPA backed by Firebase (Firestore + Auth) via VueFire, with Pinia for state and Tailwind 4 for styling. Deployed to Firebase Hosting.

## Requirements

- Node.js **20+** (Nuxt 4 requirement)
- A Firebase project with Firestore and Authentication enabled
- The Firebase CLI for deploys: `npm install -g firebase-tools`

## Setup

Install dependencies:

```bash
npm install
```

### Environment variables

Create a `.env` file in the project root with the Firebase Web SDK config:

```
NUXT_PUBLIC_FIREBASE_APIKEY=
NUXT_PUBLIC_FIREBASE_AUTHDOMAIN=
NUXT_PUBLIC_FIREBASE_DATABASEURL=
NUXT_PUBLIC_FIREBASE_PROJECTID=
NUXT_PUBLIC_FIREBASE_STORAGEBUCKET=
NUXT_PUBLIC_FIREBASE_MESSAGINGSENDERID=
NUXT_PUBLIC_FIREBASE_APPID=
```

These values come from the Firebase Console:

1. Open your project at <https://console.firebase.google.com/>
2. Go to **Project settings** (gear icon) → **General** tab
3. Scroll to **Your apps** and select the web app
4. Under **SDK setup and configuration**, copy each `firebaseConfig` field into the matching `NUXT_PUBLIC_FIREBASE_*` variable

The `NUXT_PUBLIC_` prefix exposes these to the client at runtime — required because this is a SPA. The `apiKey` is not a secret in this context (Firebase enforces access via security rules), but `.env` is gitignored anyway.

## Development

```bash
npm run dev
```

Runs at <http://localhost:3000>.

## Production build

```bash
npm run generate   # static SPA build → .output/public
npm run preview    # preview the build locally
```

## Deploy to Firebase Hosting

The project is configured to deploy to the Firebase project listed in `.firebaserc`.

```bash
firebase login          # one-time
npm run generate
firebase deploy --only hosting
```

`firebase.json` points hosting at `.output/public` and rewrites all routes to `/index.html` so client-side routing works.
