const express = require('express');
const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public'))); // Sirve la página web

if (!process.env.DATABASE_URL) {
    console.error('Falta DATABASE_URL. Configúrala en el archivo .env antes de iniciar.');
    process.exit(1);
}

const sequelize = new Sequelize(process.env.DATABASE_URL, {
    logging: false
});

// Modelos basados en las guías técnicas del profesor
const Pelicula = sequelize.define('Pelicula', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    titulo: { type: DataTypes.STRING(150), allowNull: false },
    anio: { type: DataTypes.INTEGER, allowNull: false }
}, { tableName: 'peliculas', timestamps: false });

const Actor = sequelize.define('Actor', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    nombre: { type: DataTypes.STRING(120), allowNull: false },
    fecha_nacimiento: { type: DataTypes.DATEONLY, allowNull: false }
}, { tableName: 'actores', timestamps: false });

const PeliculasActores = sequelize.define('PeliculasActores', {}, {
    tableName: 'peliculas_actores', timestamps: false
});

// Asociaciones N-N
Pelicula.belongsToMany(Actor, { through: PeliculasActores, foreignKey: 'pelicula_id', otherKey: 'actor_id' });
Actor.belongsToMany(Pelicula, { through: PeliculasActores, foreignKey: 'actor_id', otherKey: 'pelicula_id' });

// ===================
// ENDPOINTS
// ===================

// GET /peliculas -> Lista películas con sus actores
app.get('/peliculas', async (req, res) => {
    try {
        const peliculas = await Pelicula.findAll({ 
            include: { model: Actor, through: { attributes: [] } } 
        });
        res.json(peliculas);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST /peliculas -> Crea una película
app.post('/peliculas', async (req, res) => {
    try {
        const { titulo, anio, actor_ids = [] } = req.body;
        if (!titulo || !Number.isInteger(Number(anio))) {
            return res.status(400).json({ error: 'El título y un año válido son obligatorios.' });
        }

        const actorIds = Array.isArray(actor_ids) ? actor_ids : String(actor_ids).split(',').map((id) => id.trim()).filter(Boolean);
        const ids = [...new Set(actorIds.map(Number))];
        if (ids.some((id) => !Number.isInteger(id) || id < 1)) {
            return res.status(400).json({ error: 'Los IDs de actores deben ser números enteros positivos.' });
        }
        const nuevaPelicula = await sequelize.transaction(async (transaction) => {
            const pelicula = await Pelicula.create({ titulo: titulo.trim(), anio: Number(anio) }, { transaction });
            if (ids.length) {
                const actores = await Actor.findAll({ where: { id: ids }, transaction });
                if (actores.length !== ids.length) {
                    throw new Error('Uno o más actores no existen.');
                }
                await pelicula.addActors(actores, { transaction });
            }
            return pelicula;
        });
        res.status(201).json(nuevaPelicula);
    } catch (error) {
        res.status(error.message.includes('no existen') ? 400 : 500).json({ error: error.message });
    }
});

// GET /actores -> Lista actores con sus películas
app.get('/actores', async (req, res) => {
    try {
        const actores = await Actor.findAll({ 
            include: { model: Pelicula, through: { attributes: [] } } 
        });
        res.json(actores);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST /actores -> Crea un actor
app.post('/actores', async (req, res) => {
    try {
        const { nombre, fecha_nacimiento } = req.body;
        if (!nombre || !fecha_nacimiento) {
            return res.status(400).json({ error: 'El nombre y la fecha de nacimiento son obligatorios.' });
        }
        const nuevoActor = await Actor.create({ nombre, fecha_nacimiento });
        res.status(201).json(nuevoActor);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST /asignar-actor -> Asignar actor a película con transacción
app.post('/asignar-actor', async (req, res) => {
    try {
        const pelicula_id = Number(req.body.pelicula_id);
        const actor_id = Number(req.body.actor_id);
        if (!Number.isInteger(pelicula_id) || !Number.isInteger(actor_id)) {
            return res.status(400).json({ error: 'Selecciona una película y un actor válidos.' });
        }
        
        await sequelize.transaction(async (t) => {
            const [pelicula, actor] = await Promise.all([
                Pelicula.findByPk(pelicula_id, { transaction: t }),
                Actor.findByPk(actor_id, { transaction: t })
            ]);
            if (!pelicula || !actor) throw new Error('La película o el actor no existen.');
            await PeliculasActores.create({ pelicula_id, actor_id }, { transaction: t });
        });

        res.status(201).json({ message: 'Actor asignado correctamente a la película.' });
    } catch (error) {
        const status = error.name === 'SequelizeUniqueConstraintError' ? 409 : error.message.includes('no existen') ? 400 : 500;
        res.status(status).json({ error: status === 409 ? 'Ese actor ya está asignado a la película.' : error.message });
    }
});

// Sincronizar base de datos e iniciar servidor
sequelize.sync().then(() => {
    console.log("Base de datos sincronizada correctamente.");
    app.listen(3000, () => {
        console.log("Servidor ejecutándose en http://localhost:3000");
    });
}).catch(err => {
    console.error("Error al sincronizar:", err);
});