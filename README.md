# 🍅 Pomodoro

A production-ready Pomodoro timer application built with **Next.js 14**, **TypeScript**, and **Tailwind CSS**, following **Clean Architecture** principles.

---

## Features

- ⏱ 25 / 5 / 15-minute focus, short-break, and long-break phases
- ▶ Start · Pause · Resume · Complete session lifecycle
- ⚙ Configurable durations and auto-start setting (persisted to localStorage)
- 📋 Session history with phase, duration, and status
- 🎨 Animated SVG countdown ring with phase-aware colour theming
- 🌐 REST API (`/api/sessions`, `/api/settings`) exposing all use cases
- 🏗 Strict Clean Architecture — domain, application, infrastructure, interfaces

---

## Getting Started

### Prerequisites

- Node.js ≥ 18
- npm ≥ 9 (or pnpm / yarn)

### Install dependencies

```bash
npm install
```

### Run in development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build for production

```bash
npm run build
npm start
```

### Lint & format

```bash
npm run lint          # ESLint
npm run lint:fix      # ESLint with auto-fix
npm run format        # Prettier (write)
npm run format:check  # Prettier (check only)
npm run type-check    # TypeScript (no emit)
```

---

## REST API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/sessions` | List all sessions |
| `POST` | `/api/sessions` | Start a new session (`{ phaseType? }`) |
| `GET` | `/api/sessions/:id` | Get session by ID |
| `POST` | `/api/sessions/:id/pause` | Pause a running session |
| `POST` | `/api/sessions/:id/resume` | Resume a paused session |
| `POST` | `/api/sessions/:id/complete` | Complete a session (`{ completedWorkCount? }`) |
| `GET` | `/api/settings` | Get current timer settings |
| `PATCH` | `/api/settings` | Update settings (partial) |

---

## Project Structure

```
pomodoro/
├── src/
│   ├── domain/               ← Business rules & abstractions
│   │   ├── entities/         ← PomodoroSession, TimerSettings
│   │   ├── value-objects/    ← SessionId, Duration, PhaseType
│   │   ├── repositories/     ← IPomodoroSessionRepository, ITimerSettingsRepository
│   │   ├── services/         ← PhaseScheduler (domain service)
│   │   └── errors/           ← DomainError
│   │
│   ├── application/          ← Use cases & orchestration
│   │   ├── use-cases/        ← StartSession, PauseSession, ResumeSession, …
│   │   ├── dtos/             ← SessionDto, TimerSettingsDto
│   │   ├── mappers/          ← SessionMapper
│   │   └── errors/           ← ApplicationError, NotFoundError
│   │
│   ├── infrastructure/       ← Concrete implementations & I/O
│   │   └── persistence/      ← InMemory & LocalStorage repository impls
│   │
│   ├── interfaces/           ← Entry points (HTTP controllers, React components)
│   │   ├── container.ts      ← Dependency injection wiring
│   │   ├── components/       ← React UI components (Client Components)
│   │   ├── hooks/            ← usePomodoro custom hook
│   │   └── http/             ← SessionController, SettingsController
│   │
│   ├── app/                  ← Next.js App Router
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── api/              ← Route handlers (thin glue to controllers)
│   │
│   └── styles/
│       └── globals.css
│
├── public/
├── CLAUDE.md                 ← Global architecture contract
├── architecture.json         ← Machine-readable layer rules
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

---

## Clean Architecture Layers

This project strictly follows [Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html). Dependencies always point **inward** — outer layers know about inner layers, but never the reverse.

```
┌──────────────────────────────────────────────────────┐
│  interfaces/   (Controllers, React components, hooks) │
│  ┌──────────────────────────────────────────────────┐ │
│  │  infrastructure/  (Repos, localStorage, HTTP)    │ │
│  │  ┌────────────────────────────────────────────┐  │ │
│  │  │  application/  (Use cases, DTOs, mappers)  │  │ │
│  │  │  ┌──────────────────────────────────────┐  │  │ │
│  │  │  │  domain/  (Entities, Value Objects,  │  │  │ │
│  │  │  │           Repo interfaces, Services)  │  │  │ │
│  │  │  └──────────────────────────────────────┘  │  │ │
│  │  └────────────────────────────────────────────┘  │ │
│  └──────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────┘
```

### `src/domain/`
The innermost layer. Contains **pure business rules** — entities, value objects, domain services, and repository *interfaces*. **Zero third-party dependencies.** Nothing from application, infrastructure, or interfaces may be imported here.

### `src/application/`
Orchestrates the domain to fulfil **use cases**. Each use case is a single class with an `execute(dto)` method. Receives repositories via constructor injection. Returns DTOs — never raw domain entities. May import from `domain/` only.

### `src/infrastructure/`
**Implements** interfaces defined in the domain. Houses all I/O: localStorage adapters, in-memory stores, future DB clients, HTTP clients, etc. May import from `domain/` and `application/`, but never from `interfaces/`.

### `src/interfaces/`
**Entry points** into the application. Contains HTTP route handlers, React components, and custom hooks. Controllers call use cases and translate inputs/outputs. Components are thin — no business logic. May import from `application/` only (not from `infrastructure/` or `domain/` directly).

---

## Environment Variables

Copy `.env.example` to `.env.local` and fill in any required values:

```bash
cp .env.example .env.local
```

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_BASE_URL` | `http://localhost:3000` | Base URL for API calls |

---

## Tech Stack

| Technology | Role |
|------------|------|
| [Next.js 14](https://nextjs.org) | React framework with App Router & API Routes |
| [TypeScript](https://www.typescriptlang.org) | Static typing across all layers |
| [Tailwind CSS](https://tailwindcss.com) | Utility-first styling |
| [ESLint](https://eslint.org) + [Prettier](https://prettier.io) | Linting & formatting |

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/my-feature`
3. Respect the layer dependency rules (enforced by ESLint `no-restricted-imports`)
4. Open a Pull Request

---

## License

MIT
