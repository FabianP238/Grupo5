const pool = require('./db');

// ============ EQUIPOS ============

// Obtener todos los equipos
const getEquipos = async () => {
    const result = await pool.query('SELECT * FROM equipos ORDER BY id DESC');
    return result.rows;
};

// Obtener equipo por ID
const getEquipoById = async (id) => {
    const result = await pool.query('SELECT * FROM equipos WHERE id = $1', [id]);
    return result.rows[0];
};

// Obtener equipo por código de inventario
const getEquipoByCodigo = async (codigo) => {
    const result = await pool.query('SELECT * FROM equipos WHERE codigo_inventario = $1', [codigo]);
    return result.rows[0];
};

// Crear equipo
const createEquipo = async (equipo) => {
    const { codigo_inventario, nombre, descripcion, estado, fecha_adquisicion, valor, ubicacion } = equipo;
    const result = await pool.query(
        `INSERT INTO equipos (codigo_inventario, nombre, descripcion, estado, fecha_adquisicion, valor, ubicacion)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [codigo_inventario, nombre, descripcion, estado || 'disponible', fecha_adquisicion, valor, ubicacion]
    );
    return result.rows[0];
};

// Actualizar equipo
const updateEquipo = async (id, equipo) => {
    const { codigo_inventario, nombre, descripcion, estado, fecha_adquisicion, valor, ubicacion } = equipo;
    const result = await pool.query(
        `UPDATE equipos SET codigo_inventario = $1, nombre = $2, descripcion = $3, estado = $4,
         fecha_adquisicion = $5, valor = $6, ubicacion = $7, updated_at = CURRENT_TIMESTAMP
         WHERE id = $8 RETURNING *`,
        [codigo_inventario, nombre, descripcion, estado, fecha_adquisicion, valor, ubicacion, id]
    );
    return result.rows[0];
};

// Eliminar equipo
const deleteEquipo = async (id) => {
    const result = await pool.query('DELETE FROM equipos WHERE id = $1 RETURNING *', [id]);
    return result.rows[0];
};

// ============ MANTENIMIENTOS ============

// Obtener todos los mantenimientos
const getMantenimientos = async () => {
    const result = await pool.query(
        `SELECT m.*, e.nombre as equipo_nombre, e.codigo_inventario
         FROM mantenimientos m
         JOIN equipos e ON m.equipo_id = e.id
         ORDER BY m.id DESC`
    );
    return result.rows;
};

// Obtener mantenimientos por equipo
const getMantenimientosByEquipo = async (equipo_id) => {
    const result = await pool.query(
        'SELECT * FROM mantenimientos WHERE equipo_id = $1 ORDER BY id DESC',
        [equipo_id]
    );
    return result.rows;
};

// Obtener mantenimiento por ID
const getMantenimientoById = async (id) => {
    const result = await pool.query(
        `SELECT m.*, e.nombre as equipo_nombre, e.codigo_inventario
         FROM mantenimientos m
         JOIN equipos e ON m.equipo_id = e.id
         WHERE m.id = $1`,
        [id]
    );
    return result.rows[0];
};

// Crear mantenimiento
const createMantenimiento = async (mantenimiento) => {
    const { equipo_id, fecha_inicio, fecha_fin, tipo_mantenimiento, descripcion_problema, acciones_realizadas, costo, tecnico_responsable, estado_mantenimiento } = mantenimiento;
    const result = await pool.query(
        `INSERT INTO mantenimientos (equipo_id, fecha_inicio, fecha_fin, tipo_mantenimiento, descripcion_problema, acciones_realizadas, costo, tecnico_responsable, estado_mantenimiento)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
        [equipo_id, fecha_inicio, fecha_fin, tipo_mantenimiento, descripcion_problema, acciones_realizadas, costo, tecnico_responsable, estado_mantenimiento || 'pendiente']
    );
    return result.rows[0];
};

// Actualizar mantenimiento
const updateMantenimiento = async (id, mantenimiento) => {
    const { equipo_id, fecha_inicio, fecha_fin, tipo_mantenimiento, descripcion_problema, acciones_realizadas, costo, tecnico_responsable, estado_mantenimiento } = mantenimiento;
    const result = await pool.query(
        `UPDATE mantenimientos SET equipo_id = $1, fecha_inicio = $2, fecha_fin = $3, tipo_mantenimiento = $4,
         descripcion_problema = $5, acciones_realizadas = $6, costo = $7, tecnico_responsable = $8,
         estado_mantenimiento = $9, updated_at = CURRENT_TIMESTAMP
         WHERE id = $10 RETURNING *`,
        [equipo_id, fecha_inicio, fecha_fin, tipo_mantenimiento, descripcion_problema, acciones_realizadas, costo, tecnico_responsable, estado_mantenimiento, id]
    );
    return result.rows[0];
};

// Eliminar mantenimiento
const deleteMantenimiento = async (id) => {
    const result = await pool.query('DELETE FROM mantenimientos WHERE id = $1 RETURNING *', [id]);
    return result.rows[0];
};

module.exports = {
    // Equipos
    getEquipos,
    getEquipoById,
    getEquipoByCodigo,
    createEquipo,
    updateEquipo,
    deleteEquipo,
    // Mantenimientos
    getMantenimientos,
    getMantenimientosByEquipo,
    getMantenimientoById,
    createMantenimiento,
    updateMantenimiento,
    deleteMantenimiento
};
