# Meridyan DM OS

Web app para Dungeon Masters y Jugadores. Stack: React + Vite, Postgres, Vercel.

## Setup (desarrollo con Docker)

1. Instalar dependencias: `npm install`
2. Copiar `.env.example` a `.env`
3. Levantar Postgres en Docker: `npm run docker:up`
4. Ejecutar migraciones: `npm run db:migrate`
5. Seed de datos (razas, clases, equipo): `npm run db:seed`
6. Crear la cuenta del DM (solo la primera vez): `npm run db:create-user`
7. Desarrollo (ejecutar ambos en terminales separadas):
   - API: `npm run dev:api` (puerto 3001)
   - Frontend: `npm run dev` (puerto 5173)

## Base de datos (Docker)

- **Levantar**: `npm run docker:up` (Postgres en localhost:5432)
- **Bajar**: `npm run docker:down`
- Conexión por defecto: `postgresql://meridyan:meridyan@localhost:5432/meridyan`

Para producción (Neon), configura `DATABASE_URL` en Vercel con tu URL de Neon.

## Scripts

- `npm run dev` - Frontend Vite
- `npm run dev:api` - API local (Hono)
- `npm run build` - Build frontend
- `npm run docker:up` - Levantar Postgres en Docker
- `npm run docker:down` - Bajar Docker
- `npm run db:migrate` - Ejecutar migraciones
- `npm run db:seed` - Seed datos de referencia Meridyan
- `npm run db:create-user` - Crear cuenta DM inicial (desde terminal). Luego el DM crea jugadores desde la web.
- `npm run db:studio` - Abrir Drizzle Studio (visor de DB en tiempo real, similar a Prisma Studio)
