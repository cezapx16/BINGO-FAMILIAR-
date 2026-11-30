# Bingo Party

Bingo online multijugador: el anfitrión crea una sala y comparte un enlace; los jugadores entran desde el celular, compran cartillas con monedas y juegan en tiempo real.

| Componente | Tecnología |
|---|---|
| Aplicación | Next.js (App Router) + TypeScript |
| Backend | Route Handlers (`src/app/api`) + servicios por módulo |
| Tiempo real | Socket.IO sobre un servidor Node persistente (`server.ts`) |
| Base de datos | PostgreSQL (Railway) |
| ORM | Prisma 7 |
| Hosting | Railway |

El negocio está descrito en [`docs/`](./docs). La versión anterior (Node + `data.json`) se conserva en [`legacy/`](./legacy).

## Estructura (arquitectura modular simple)

```
server.ts                 Servidor Node: Next.js + Socket.IO en un solo proceso
prisma/schema.prisma      Modelo de datos
src/
  app/                    Rutas: páginas (/, /p/[code], /host/[code]) y API (/api/...)
  modules/
    games/                Sala: crear, modo, nueva ronda, finalizar (service.ts, info.ts, types.ts, ui/)
    players/              Ingreso del jugador y su estado (service.ts, ui/)
    purchases/            Compra de cartillas (service.ts, ui/)
    cards/                Generador de cartillas y componente de cartillas
    draws/                Sorteo, detección de ganadores (patterns.ts, service.ts)
    realtime/             Socket.IO: servidor, difusión (bus.ts), presencia del anfitrión
  shared/                 Prisma, errores, HTTP, seguridad, constantes y utilidades de interfaz
```

Regla de dependencias: `app/api` → `modules/*/service.ts` → `shared`. Los route handlers solo leen la petición y llaman al servicio; las reglas de negocio viven en los servicios.

## Variables de entorno (`.env`)

Copia `.env.example` a `.env` (está en `.gitignore`; nunca se sube).

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Conexión a PostgreSQL |
| `PORT` | Puerto (Railway lo define) |
| `PUBLIC_URL` | Opcional: base del enlace que se comparte |
| `TUNNEL=off` | Opcional: desactiva el túnel de Cloudflare en desarrollo |

## Desarrollo local

```powershell
npm install
npm run db:migrate     # aplica el esquema a la base de DATABASE_URL
npm run dev            # http://localhost:3000 (+ túnel público de Cloudflare)
npm test               # pruebas unitarias
npm run typecheck && npm run lint
```

Para una base local en vez de Railway: `docker compose up -d` y usa la `DATABASE_URL` de `.env.example`.

Desde tu PC, la base de Railway se alcanza con la `DATABASE_PUBLIC_URL` del servicio Postgres.

## Despliegue en Railway

1. Servicio Postgres y servicio web desde el repo de GitHub (raíz del repo).
2. En el servicio web, variable `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`.
3. `railway.json` ejecuta `prisma migrate deploy` antes de cada despliegue y arranca `server.ts` (proceso persistente, necesario para WebSockets).
4. Genera el dominio en *Settings → Networking*. El enlace compartido usa `RAILWAY_PUBLIC_DOMAIN` automáticamente.
