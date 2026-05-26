# Diagnostico de errores criticos - FutbolStats Pro

## Contexto general

FutbolStats Pro es una API Node.js/Express con PostgreSQL. La tarea consiste en diagnosticar y corregir errores criticos de infraestructura, configuracion y automatizacion.

## Alcance de este diagnostico

Este diagnostico corresponde unicamente a la parte local:
- Dockerfile
- docker-compose.yml
- conexion local con PostgreSQL
- ejecucion de tests con npm test
- validacion local con docker compose up

## Errores encontrados

### Error 1: Imagen de Node desactualizada en Dockerfile

Archivo afectado: Dockerfile

Descripcion:
El Dockerfile usa una imagen antigua de Node.js, como node:14, lo cual puede generar incompatibilidades con dependencias modernas y no cumple el requisito tecnico de usar node:24-slim o superior.

Evidencia:
FROM node:14

Estado: Corregido.

Correccion aplicada:
Se cambio la imagen base de node:14 a node:24-slim.

Solucion propuesta:
Actualizar la imagen base a:
FROM node:24-slim

Comando de validacion:
docker compose build --no-cache

---

### Error 2: Puerto incorrecto expuesto en Dockerfile

Archivo afectado: Dockerfile

Descripcion:
El Dockerfile expone el puerto 8080, pero la aplicacion usa PORT o 3000 por defecto. Ademas, docker-compose.yml publica el puerto 3000:3000.

Evidencia:
EXPOSE 8080

Estado: Corregido.

Correccion aplicada:
Se cambio EXPOSE 8080 por EXPOSE 3000, de acuerdo con el puerto usado por la API.

Solucion propuesta:
Cambiarlo por:
EXPOSE 3000

Comando de validacion:
docker compose up --build
curl http://localhost:3000/api/health

---

### Error 3: Instalacion no reproducible de dependencias

Archivo afectado: Dockerfile / package.json

Descripcion:
No existe package-lock.json en la raiz del proyecto, por lo que las instalaciones no son completamente reproducibles. Ademas, el Dockerfile usa npm install en vez de npm ci.

Evidencia:
No se encontro package-lock.json ni npm-shrinkwrap.json en la raiz del proyecto.

Estado: Corregido.

Correccion aplicada:
Se genero package-lock.json mediante npm install y se actualizo el Dockerfile para usar npm ci, permitiendo instalaciones reproducibles.

Solucion propuesta:
Ejecutar npm install para generar package-lock.json, versionarlo en Git y luego actualizar el Dockerfile para usar npm ci.

Comando de validacion:
npm install
npm test

---

## Validacion del Dockerfile

Comandos ejecutados:
docker build -t futbol-stats-pro .
docker compose build --no-cache

Resultado:
Ambos comandos finalizaron correctamente.

### Error 4: Uso incorrecto de localhost en docker-compose.yml

Archivo afectado: docker-compose.yml

Descripcion:
La API dentro del contenedor intenta conectarse a PostgreSQL usando localhost. Dentro de Docker, localhost apunta al propio contenedor de la API, no al contenedor de PostgreSQL.

Evidencia:
DATABASE_URL=postgresql://postgres:password123@localhost:5432/futbol_db

Solucion propuesta:
Cambiar localhost por el nombre del servicio de PostgreSQL:
DATABASE_URL=postgresql://postgres:password123@db_futbol:5432/futbol_db

Comando de validacion:
docker compose up --build
curl http://localhost:3000/api/health

---

### Error 5: Volumen de PostgreSQL montado en ruta incorrecta

Archivo afectado: docker-compose.yml

Descripcion:
El volumen de PostgreSQL esta montado en /data/db, ruta comunmente usada por MongoDB, no por PostgreSQL.

Evidencia:
postgres_data:/data/db

Solucion propuesta:
Cambiar la ruta por:
postgres_data:/var/lib/postgresql/data

Comando de validacion:
docker compose down -v
docker compose up --build

---

### Error 6: PostgreSQL no tiene healthcheck antes de iniciar la API

Archivo afectado: docker-compose.yml

Descripcion:
depends_on solo controla el orden de inicio de contenedores, pero no garantiza que PostgreSQL este listo para aceptar conexiones.

Evidencia:
depends_on:
  - db_futbol

Solucion propuesta:
Agregar un healthcheck al servicio db_futbol usando pg_isready y configurar el backend para depender de service_healthy.

Comando de validacion:
docker compose up --build
curl http://localhost:3000/api/health

---

### Error 7: Error tipografico en test de Jest

Archivo afectado: tests/app.test.js

Descripcion:
Existe un error de escritura en una asercion de Jest. Se usa colose(200), pero ese metodo no existe.

Evidencia:
expect(res.statusCode).colose(200)

Evidencia adicional:
Al ejecutar npm test, la suite falla antes de validar el endpoint /api/posiciones porque tests/app.test.js intenta ejecutar consultas SQL con pool.query y no logra conectar con PostgreSQL.

Salida observada:
FAIL tests/app.test.js
AggregateError
at pool.query(...)

Evidencia real al ejecutar npm test:
TypeError: expect(...).colose is not a function

tests/app.test.js:33
expect(res.statusCode).colose(200);

Solucion propuesta:
Cambiarlo por:
expect(res.statusCode).toBe(200)

Comando de validacion:
npm test

## Comandos generales de validacion local

npm install
npm test
docker compose down -v
docker compose up --build
curl http://localhost:3000/api/health

## Avance de validacion de Docker Compose

Estado: Validado.

Resultado parcial:
El endpoint /api/health respondio correctamente con estado 200 OK:
{"status":"UP","database":"CONNECTED"}

### Inicializacion automatica de PostgreSQL

Estado: Corregido y validado.

Problema encontrado:
Aunque Docker Compose levantaba correctamente la API y PostgreSQL, el endpoint /api/posiciones fallaba porque la base de datos iniciaba vacia y no existia la tabla equipos.

Evidencia inicial:
Al ejecutar:
docker exec -it futbol-postgres psql -U postgres -d futbol_db -c "\dt"

se obtuvo:
Did not find any relations.

Tambien el endpoint /api/posiciones respondia:
{"error":"Error al obtener la tabla de posiciones"}

Correccion aplicada:
Se creo el archivo db/init.sql para inicializar automaticamente la base de datos de PostgreSQL al crear el volumen por primera vez.

El script crea la tabla equipos con las columnas:
- id SERIAL PRIMARY KEY
- nombre VARCHAR(50) NOT NULL
- puntos INT DEFAULT 0
- diferencia_goles INT DEFAULT 0

Tambien se agregaron datos iniciales:
- ITP F.C.
- Putumayo FC
- Mocoa United

Adicionalmente, se modifico docker-compose.yml para montar el script en:
/docker-entrypoint-initdb.d/init.sql

Comandos de validacion ejecutados:
docker compose down -v
docker compose up --build
curl -UseBasicParsing http://localhost:3000/api/health
curl -UseBasicParsing http://localhost:3000/api/posiciones
docker exec -it futbol-postgres psql -U postgres -d futbol_db -c "\dt"
docker exec -it futbol-postgres psql -U postgres -d futbol_db -c "SELECT * FROM equipos ORDER BY puntos DESC, diferencia_goles DESC;"

Resultado obtenido:
El endpoint /api/health respondio con estado 200 OK:
{"status":"UP","database":"CONNECTED"}

El endpoint /api/posiciones respondio con estado 200 OK y retorno los equipos:
- ITP F.C. con 9 puntos
- Putumayo FC con 6 puntos
- Mocoa United con 3 puntos

PostgreSQL mostro que la tabla equipos fue creada correctamente.

## Estado de avance

| Tarea | Estado |
| --- | --- |
| Diagnostico inicial | Completado |
| Correccion de Dockerfile | Completado |
| Validacion del build de Dockerfile | Completado |
| Correccion de docker-compose.yml | Completado |
| Correccion de tests locales | Completado |
| Validacion con npm test | Completado |
| Validacion con docker compose up | Completado |
| Prueba de /api/health local | Completado |
| Prueba de /api/posiciones local | Completado |
| Inicializacion local de PostgreSQL | Completado |

Estado: Corregido.

Validacion:
Despues de cambiar expect(res.statusCode).colose(200) por una asercion valida de Jest, se ejecuto:

npm test
