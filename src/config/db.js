const { Pool } = require('pg');
require('dotenv').config();

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:password123@localhost:5432/futbol_db';

const pool = new Pool({
  connectionString,
  ssl: process.env.NODE_ENV === 'production'
    ? { rejectUnauthorized: false }
    : false,
});

pool.on('connect', () => {
  console.log('Conexion exitosa a la base de datos PostgreSQL');
});

pool.on('error', (err) => {
  console.error('Error inesperado en el pool de Postgres', err);
});

async function initializeDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS equipos (
      id SERIAL PRIMARY KEY,
      nombre VARCHAR(50) NOT NULL,
      puntos INT DEFAULT 0,
      diferencia_goles INT DEFAULT 0
    );
  `);

  await pool.query(`
    INSERT INTO equipos (nombre, puntos, diferencia_goles)
    SELECT seed.nombre, seed.puntos, seed.diferencia_goles
    FROM (VALUES
      ('ITP F.C.', 9, 5),
      ('Putumayo FC', 6, 2),
      ('Mocoa United', 3, -1)
    ) AS seed(nombre, puntos, diferencia_goles)
    WHERE NOT EXISTS (
      SELECT 1 FROM equipos WHERE equipos.nombre = seed.nombre
    );
  `);
}

module.exports = pool;
module.exports.initializeDatabase = initializeDatabase;
