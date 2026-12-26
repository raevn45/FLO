# FLO

Personal reproductive health tracker. React + TypeScript + Firebase + installable PWA.

## Setup

1. `npm install`
2. Copy `.env.example` to `.env.local` and add Firebase Web App configuration.
3. Enable Google Authentication and create a Cloud Firestore database in Firebase.
4. Publish `firestore.rules` to Firestore Rules.
5. `npm run dev`

Health records are stored under `/users/{uid}/...`; rules restrict each account to its own records. Never commit `.env.local`.
