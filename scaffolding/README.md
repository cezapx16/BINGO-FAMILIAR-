# Proyecto Bingo

| Componente | Tecnologia |
|---|---|
| Aplicacion | Next.js + TypeScript |
| Interfaz | React + Tailwind CSS |
| Backend | Next.js Route Handlers (`src/app/api`) |
| Tiempo real | Socket.IO en servicio persistente (`server.ts`) |
| Base de datos | PostgreSQL en Railway |
| ORM | Prisma |
| CI/CD | GitHub Actions (`.github/workflows/ci.yml`) |
| Hosting | Railway |

## Desarrollo

```bash
cp .env.example .env
docker compose up -d        # PostgreSQL local
npm install
npm run db:migrate          # crea tablas
npm run dev                 # Next.js + Socket.IO en http://localhost:3000
```

## Despliegue en Railway

1. Crear servicio PostgreSQL y un servicio desde el repo de GitHub.
2. Definir `DATABASE_URL` en el servicio web (referencia a la variable de Postgres).
3. `railway.json` ejecuta las migraciones antes de cada deploy y arranca `server.ts`.

Se usa un servidor Node persistente (no serverless) porque WebSockets requiere conexiones de larga duracion.