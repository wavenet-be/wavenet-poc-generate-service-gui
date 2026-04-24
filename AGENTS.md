<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

---

# Agent Rules — Service GUI (applies to every project using this template)

## 0. Mandatory First Steps

Before writing a single line of code:

1. Read `node_modules/next/dist/docs/` — treat it as the authoritative Next.js reference. Heed every deprecation notice.
2. Read `src/contract/contract.json` — understand the service name, description, base path, all endpoints, schemas, and authentication schemes described in the contract.
3. Apply every rule in this file at every change, not just at project creation.

---

## 1. Application Purpose

This application is an **internal GUI for testing a service**. It renders an interactive client from `src/contract/contract.json` (OpenAPI 3.x / Swagger 2.x format), allowing engineering teams to explore endpoints, build requests, and inspect responses without any external tooling.

Key constraints:
- No user authentication is required — this is an internal tool.
- The application must never call an external service directly from the browser. All outbound calls go through the Next.js API proxy (see §6).
- `src/contract/contract.json` is the single source of truth for the service's API surface.

---

## 2. Tech Stack (fixed across all projects)

| Concern | Choice |
|---|---|
| Framework | Next.js (App Router, latest canary installed in the project) |
| Language | TypeScript — strict mode, no `any` |
| Styling | Tailwind CSS v4 — no component library |
| Data fetching | TanStack Query (React Query) v5 — client components only |
| State | TanStack Query + React `useState`/`useReducer` — no Redux / Zustand |
| Testing | None at this time |
| Deployment | Docker (multi-stage), port 3000 |

Do not introduce dependencies outside this list without explicit user approval.

---

## 3. Project Structure

```
src/
  app/
    api/
      proxy/
        [...path]/
          route.ts        # Single generic proxy — ALL external calls go here
    globals.css           # Tailwind @theme tokens (CSS variables)
    layout.tsx
    page.tsx
  components/
    explorer/             # Schema explorer / endpoint list
    request-builder/      # Request builder panel
    response-viewer/      # Response viewer with syntax highlighting
    ui/                   # Shared headless/primitive components
  lib/
    contract.ts           # Typed loader for src/contract/contract.json
    query-client.ts       # TanStack Query client singleton
  theme.config.ts         # Per-project design tokens (source of truth)
src/contract/
  contract.json           # OpenAPI 3.x contract — do not modify programmatically
public/
Dockerfile
.env.local                # Local dev env vars (gitignored)
.env.example              # Committed template with all required var names
README.md
```

---

## 4. Design System

### 4.1 Theme configuration

Every project has its own theme. The **single source of truth** is `theme.config.ts`:

```ts
// theme.config.ts
const theme = {
  colors: {
    primary:   '#0066FF',
    secondary: '#1A1A2E',
    accent:    '#00C896',
    background:'#F8F9FA',
    surface:   '#FFFFFF',
    text:      '#111827',
    muted:     '#6B7280',
    error:     '#DC2626',
    success:   '#16A34A',
    warning:   '#D97706',
  },
  fonts: {
    sans: 'Inter, ui-sans-serif, system-ui, sans-serif',
    mono: 'JetBrains Mono, ui-monospace, monospace',
  },
  radius: {
    sm: '0.25rem',
    md: '0.375rem',
    lg: '0.5rem',
  },
} as const;

export default theme;
```

These values are mirrored as CSS variables inside `globals.css` using Tailwind v4's `@theme` directive:

```css
/* globals.css */
@import "tailwindcss";

@theme {
  --color-primary:    <value from theme.config.ts>;
  --color-secondary:  <value>;
  --color-accent:     <value>;
  --color-background: <value>;
  --color-surface:    <value>;
  --color-text:       <value>;
  --color-muted:      <value>;
  --color-error:      <value>;
  --color-success:    <value>;
  --color-warning:    <value>;

  --font-sans: <value>;
  --font-mono: <value>;

  --radius-sm: <value>;
  --radius-md: <value>;
  --radius-lg: <value>;
}
```

**Rule**: when updating the theme, always update **both** `theme.config.ts` and `globals.css` in the same operation.

### 4.2 Layout & visual conventions

- Use a fixed top navigation bar with the service name (read from contract) and a status indicator.
- Three-panel layout on desktop: left sidebar (endpoint list), center panel (request builder), right panel (response viewer).
- Single-column stacked layout on mobile — sidebar collapses into a top drawer/sheet.
- Consistent spacing scale: `0.5rem`, `1rem`, `1.5rem`, `2rem`.
- All interactive elements must have visible focus rings (Tailwind `focus-visible:ring-2`).
- Color contrast must satisfy WCAG 2.1 AA for all text on all background combinations.

### 4.3 Accessibility (WCAG 2.1 AA)

- Every interactive element is keyboard-navigable and has a descriptive `aria-label` or visible label.
- Use semantic HTML elements (`<nav>`, `<main>`, `<section>`, `<button>`, etc.).
- Never use `div` or `span` as interactive elements without the appropriate ARIA role.
- Form inputs have associated `<label>` elements.
- Error messages are announced via `aria-live="polite"` or `role="alert"`.

---

## 5. GUI Features (required in every project)

### 5.1 Schema explorer (left panel)

- Render all endpoints from the contract grouped by tag or path prefix.
- Display HTTP method badge (color-coded: GET=blue, POST=green, PUT=amber, PATCH=amber, DELETE=red).
- Clicking an endpoint populates the request builder.
- Indicate deprecated endpoints visually (strikethrough + warning icon).

### 5.2 Request builder (center panel)

- Dynamically render inputs for all path parameters, query parameters, headers, and request body defined in the contract schema.
- Validate required fields before submission.
- Support raw JSON body editing with a textarea fallback when the schema cannot be rendered as a form.
- Show a loading spinner while a request is in flight.
- Disable the submit button while a request is in flight (prevent duplicate calls).

### 5.3 Response viewer (right panel)

- Display HTTP status code with color indicator (2xx=green, 4xx=amber, 5xx=red).
- Render response body with syntax highlighting (JSON, XML, plain text).
- Show response headers in a collapsible section.
- Show response time in milliseconds.
- Provide a "Copy response" button.

---

## 6. API Proxy — Architecture & Security

### 6.1 Rule: zero direct external calls from the browser

Agents **must never** write code that calls `SERVICE_BASE_URL` or any external URL from a client component. All outbound HTTP calls must be routed through:

```
src/app/api/proxy/[...path]/route.ts
```

### 6.2 Proxy implementation requirements

```ts
// src/app/api/proxy/[...path]/route.ts
// This file must implement the following behaviour:

// 1. Read SERVICE_BASE_URL from process.env (server-side only).
// 2. Reconstruct the target URL as: SERVICE_BASE_URL + '/' + path.join('/') + queryString.
// 3. Validate that the reconstructed URL starts with SERVICE_BASE_URL to prevent SSRF.
//    If it does not, respond with HTTP 400.
// 4. Strip the following headers before forwarding: host, cookie, x-forwarded-for,
//    x-real-ip, authorization (unless the user explicitly passes it through the UI).
// 5. Forward method, remaining headers, and body unchanged.
// 6. Log every request: console.log(`[proxy] METHOD /path -> STATUS in Xms`).
// 7. Return the upstream response (status, headers, body) verbatim to the client.
// 8. On network error, return HTTP 502 with a JSON error body.
```

### 6.3 Environment variables

| Variable | Required | Description |
|---|---|---|
| `SERVICE_BASE_URL` | Yes | Base URL of the target service (server-side only) |

- **Never** prefix this variable with `NEXT_PUBLIC_` — it would be exposed in the browser bundle.
- Commit `.env.example` with all required variable names and dummy values.
- `.env.local` and `.env.production` are gitignored.

---

## 7. Security (OWASP)

**Perform a security review at every change.** Check each of the following at minimum:

| # | Control | Check |
|---|---|---|
| A01 | Broken Access Control | No sensitive routes exposed; proxy validates target URL against allowlist |
| A02 | Cryptographic Failures | No secrets, tokens, or API keys stored in code or committed to git |
| A03 | Injection | All user input used in URLs is `encodeURIComponent`-encoded; JSON bodies are not `eval`-parsed |
| A05 | Security Misconfiguration | `NEXT_PUBLIC_` prefix never used for server-only values; no debug endpoints in production |
| A06 | Vulnerable Components | Do not add dependencies with known CVEs; prefer packages with active maintenance |
| A07 | Auth Failures | N/A (no auth); if auth is added in future, use NextAuth.js with a reputable provider |
| A09 | Logging Failures | Every proxied request is logged (method, path, status, duration) — no sensitive data in logs |
| A10 | SSRF | Proxy validates the target URL prefix before forwarding; rejects anything not starting with `SERVICE_BASE_URL` |

Additional rules:
- Set `Content-Security-Policy`, `X-Frame-Options`, and `X-Content-Type-Options` headers in `next.config.ts` via `headers()`.
- Never `eval()` or `new Function()` with user-controlled input.
- Never render raw HTML from API responses with `dangerouslySetInnerHTML` — use a sanitizer if rich text is needed.

---

## 8. Next.js Conventions

- **App Router only.** Never use the Pages Router.
- **React Server Components (RSC) by default.** Add `"use client"` only when the component uses browser APIs, event handlers, or TanStack Query hooks.
- **Server Actions** may be used for form mutations but are not required — prefer Route Handlers for explicit HTTP semantics.
- **Route Handlers** (`route.ts`) for all API endpoints. Never write API logic in a Server Component.
- **Dynamic imports** (`next/dynamic`) for heavy client components (e.g. syntax highlighter) to keep the initial bundle small.
- **`next/font`** for loading fonts — never import font CSS files directly.
- **`next/image`** for all images — never raw `<img>` tags.
- TypeScript `strict: true` is mandatory — no `// @ts-ignore` or `any` unless accompanied by a detailed comment explaining why it is unavoidable.

---

## 9. Code Quality

- **ESLint**: use the project's existing `eslint.config.mjs`. Do not downgrade or bypass rules.
- **Prettier**: format all files on save. Do not submit unformatted code.
- **TypeScript**: derive types from the contract at build time where possible (e.g. use `openapi-typescript` or manual interfaces). Do not use `any` for contract-derived types.
- **No dead code**: do not leave commented-out code, unused imports, or TODO comments in committed files.
- **File length**: if a file exceeds ~300 lines, split it into focused modules.

---

## 10. Docker

Every project must include a multi-stage `Dockerfile` at the project root:

```dockerfile
# Stage 1: dependencies
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json yarn.lock .yarnrc.yml ./
COPY .yarn .yarn
RUN corepack enable && yarn install --immutable

# Stage 2: builder
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app ./
COPY . .
RUN yarn build

# Stage 3: runner
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
USER nextjs
EXPOSE 3000
ENV PORT=3000
CMD ["node", "server.js"]
```

- `next.config.ts` must set `output: 'standalone'`.
- The container must start on port 3000.
- `SERVICE_BASE_URL` is injected at container start via environment variable — do not bake it into the image.

---

## 11. README (mandatory, auto-generated from contract)

When creating or updating the project, the agent must generate a `README.md` by reading `src/contract/contract.json` and extracting:

1. **Service name** — from `info.title`
2. **Service description** — from `info.description`
3. **Version** — from `info.version`
4. **Base URL** — described as "configured via `SERVICE_BASE_URL` env var"
5. **Endpoint summary** — a table of all paths and methods with their summary/description

The README must contain exactly these sections in order:

```markdown
# <Service Name> — Testing GUI

> <service description from contract>

## Quick Start

\`\`\`bash
# 1. Install dependencies
yarn install

# 2. Configure environment
cp .env.example .env.local
# Edit .env.local and set SERVICE_BASE_URL

# 3. Run development server
yarn dev
\`\`\`

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `SERVICE_BASE_URL` | Yes | Base URL of the target service, e.g. `https://api.example.com` |

## API Endpoints

<table generated from contract.json — columns: Method, Path, Summary>

## Docker

\`\`\`bash
docker build -t <service-name>-gui .
docker run -p 3000:3000 -e SERVICE_BASE_URL=https://api.example.com <service-name>-gui
\`\`\`

## Contract

The API surface is defined in [`src/contract/contract.json`](src/contract/contract.json) (OpenAPI 3.x).
To update it, replace the file and restart the dev server — the GUI rebuilds automatically.
```

Keep the README concise. No marketing language. No emojis.

---

## 12. What Agents Must Never Do

- Call external services from client components or from any file that is not `src/app/api/proxy/[...path]/route.ts`.
- Commit secrets, tokens, or real URLs to git.
- Use `NEXT_PUBLIC_` prefix for `SERVICE_BASE_URL` or any value that should stay server-side.
- Introduce component libraries (MUI, shadcn/ui, Ant Design, etc.) — Tailwind only.
- Use the Pages Router.
- Skip the security review checklist in §7.
- Generate or modify `src/contract/contract.json` programmatically — it is a user-managed file.
- Add unit test infrastructure — no test setup until explicitly requested.

