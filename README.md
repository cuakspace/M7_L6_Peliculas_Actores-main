https://github.com/cuakspace/M7_L6_Peliculas_Actores-main

# Peliculas y actores

Aplicacion web con Node.js, Express, Sequelize y PostgreSQL para gestionar la relacion muchos a muchos entre peliculas y actores.

## Requisitos

- Node.js instalado
- PostgreSQL instalado y ejecutandose
- Una base de datos llamada `peliculas`

## Instalacion

Desde Git Bash, ubicado en la carpeta del proyecto:

```bash
npm install
```

Configura la conexion en un archivo `.env` local. Puedes copiar `.env.example` y reemplazar los valores:

```env
DATABASE_URL=postgres://usuario:contrasena@localhost:5432/peliculas
```

El archivo `.env` esta ignorado por Git y no debe subirse al repositorio.

## Ejecucion

```bash
npm start
```

Abre http://localhost:3000 en el navegador.

## Rutas de la API

- `GET /peliculas`: lista peliculas con sus actores.
- `POST /peliculas`: crea una pelicula. Recibe `titulo`, `anio` y, opcionalmente, `actor_ids` como una lista de IDs.
- `GET /actores`: lista actores con sus peliculas.
- `POST /actores`: crea un actor. Recibe `nombre` y `fecha_nacimiento`.
- `POST /asignar-actor`: asigna un actor a una pelicula con transaccion. Recibe `pelicula_id` y `actor_id`.

Las tablas se crean automaticamente al iniciar el servidor: `peliculas`, `actores` y `peliculas_actores`.
