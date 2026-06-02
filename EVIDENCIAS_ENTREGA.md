# Evidencias de entrega - FutbolStats Pro

## Issues atendidas

- Corregir flujo de CI en GitHub Actions.
- Crear Blueprint de Render para despliegue.
- Agregar diagrama de arquitectura y preparar evidencia final.

La validacion real del despliegue publico requiere crear/verificar el servicio en Render desde la cuenta del equipo. El repositorio queda preparado con `render.yaml`, `healthCheckPath` y conexion por `DATABASE_URL`.

## Siete errores corregidos

1. Dockerfile usaba una imagen de Node desactualizada.
   - Correccion: `FROM node:24-slim`.

2. Dockerfile exponia un puerto distinto al de la API.
   - Correccion: `EXPOSE 3000`.

3. Instalacion de dependencias no reproducible.
   - Correccion: uso de `package-lock.json` y `npm ci`.

4. La API en Docker intentaba conectar PostgreSQL usando `localhost`.
   - Correccion: `DATABASE_URL` apunta al servicio `db_futbol` en Compose.

5. El volumen de PostgreSQL estaba montado en una ruta incorrecta.
   - Correccion: `postgres_data:/var/lib/postgresql/data`.

6. El backend arrancaba antes de que PostgreSQL estuviera listo.
   - Correccion: healthcheck con `pg_isready` y `depends_on: condition: service_healthy`.

7. La prueba de Jest tenia una asercion incorrecta y el CI no inyectaba entorno de test.
   - Correccion: aserciones validas, `NODE_ENV=test`, `DATABASE_URL` y PostgreSQL temporal en GitHub Actions.

## Evidencia local

Comandos de validacion:

```bash
npm ci
npm test
docker compose up -d --build
curl http://localhost:3000/api/health
curl http://localhost:3000/api/posiciones
```

Resultados esperados:

- `npm test`: suite completa en verde.
- `/api/health`: `{"status":"UP","database":"CONNECTED"}`.
- `/api/posiciones`: retorna `ITP F.C.`, `Putumayo FC` y `Mocoa United`.

## Evidencia para Render

- Archivo Blueprint: `render.yaml`.
- Servicio web: `futbolstats-pro-api`.
- Base de datos gestionada: `futbolstats-pro-db`.
- Build command: `npm ci`.
- Start command: `npm start`.
- Health check: `/api/health`.
- Conexion: `DATABASE_URL` inyectada desde Render PostgreSQL.

Despues de crear el Blueprint en Render, activar en el servicio la opcion de desplegar despues de que los checks de CI pasen.
