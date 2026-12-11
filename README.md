# Sight Word App

Monorepo combining the frontend and backend of the Sight Word App.

## Structure

| Path        | Description                                           |
| ----------- | ----------------------------------------------------- |
| `frontend/` | React + TypeScript client (CRACO, Tailwind, Storybook) |
| `backend/`  | NestJS + TypeScript API (Docker / docker-compose)      |

## Getting started

Each project is self-contained with its own `package.json`, dependencies, and
scripts. See the README inside each folder for detailed setup.

### Frontend

```bash
cd frontend
yarn install
yarn start
```

### Backend

```bash
cd backend
yarn install
yarn start:dev
```

## Origins

This repository was created by merging two previously separate repositories:

- `project-sight-words/sw-frontend` → `frontend/`
- `project-sight-words/sw-backend` → `backend/`

## Deploying

### Backend on Heroku

Heroku has to build from `backend/`, either with the monorepo buildpack
(`APP_BASE=backend`) or by pushing only that folder
(`git subtree push --prefix backend heroku main`).

Config vars the backend needs:

| Name | Value |
| ---- | ----- |
| `IS_HEROKU` | `true` |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Set by Heroku Postgres |
| `JWT_SECRET` | A random 32 character string |
| `GOOGLE_OAUTH_CLIENT_ID` | The Google OAuth client ID |
| `GOOGLE_OAUTH_CLIENT_SECRET` | The Google OAuth client secret |
| `S3_ACCESS_KEY`, `S3_KEY_SECRET`, `S3_BUCKET` | The AWS S3 key, secret and bucket |
| `FIRST_ADMIN_EMAIL` | Email of the first admin (only used while no admin exists) |

On every start, the backend runs the database migrations and then, if the
database has no admin yet, makes `FIRST_ADMIN_EMAIL` an admin so that person
can log in and add everyone else.

### Frontend on Netlify

`netlify.toml` at the repo root builds `frontend/`. Set these environment
variables in Netlify, then redeploy:

- `REACT_APP_API_URL`: the Heroku backend's web address
- `REACT_APP_GOOGLE_CLIENT_ID`: the same Google OAuth client ID
- `REACT_APP_ENV`: `production`
