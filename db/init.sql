CREATE TABLE IF NOT EXISTS equipos (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(50) NOT NULL,
  puntos INT DEFAULT 0,
  diferencia_goles INT DEFAULT 0
);

INSERT INTO equipos (nombre, puntos, diferencia_goles) VALUES
  ('ITP F.C.', 9, 5),
  ('Putumayo FC', 6, 2),
  ('Mocoa United', 3, -1);
