# Browser Agent Frontend

Next.js App Router frontend for the Browser Agent platform.

## Prerequisites

- Node.js 20+
- npm 10+

## Environment

```powershell
Copy-Item .env.example .env.local
```

Required values:

- `NEXT_PUBLIC_API_BASE_URL` (example: `http://localhost:4000/api`)

## Run

```powershell
npm install
npm run dev
```

Default URL: `http://localhost:3000`

## Build and test

```powershell
npm run typecheck
npm run test:smoke
npm run build
```
