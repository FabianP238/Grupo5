const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Get all mantenimientos
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT m.*, e.nombre as equipo_nombre, e.codigo_inventario
            FROM mantenimientos m
            LEFT JOIN equipos e ON m.equipo_id = e.id
            ORDER BY m.fecha_inicio DESC
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching mantenimientos:', error);
        res.status(500).json({ message: 'Error al obtener mantenimientos' });
    }
});

// Get mantenimientos by estado
router.get('/estado/:estado', async (req, res) => {
    try {
        const { estado } = req.params;
        const result = await pool.query(`
            SELECT m.*, e.nombre as equipo_nombre
            FROM mantenimientos m
            LEFT JOIN equipos e ON m.equipo_id = e.id
            WHERE m.estado_mantenimiento = $1
            ORDER BY m.fecha_inicio DESC
        `, [estado]);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching mantenimientos by estado:', error);
        res.status(500).json({ message: 'Error al obtener mantenimientos por estado' });
    }
});

// Get mantenimiento by ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(`
            SELECT m.*, e.nombre as equipo_nombre, e.codigo_inventario
            FROM mantenimientos m
            LEFT JOIN equipos e ON m.equipo_id = e.id
            WHERE m.id = $1
        `, [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Mantenimiento no encontrado' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error fetching mantenimiento:', error);
        res.status(500).json({ message: 'Error al obtener mantenimiento' });
    }
});

// Create mantenimiento
router.post('/', async (req, res) => {
    try {
        const { equipo_id, fecha_inicio, tipo_mantenimiento, descripcion_problema } = req.body;
        
        const result = await pool.query(`
            INSERT INTO mantenimientos (equipo_id, fecha_inicio, tipo_mantenimiento, descripcion_problema, estado_mantenimiento)
            VALUES ($1, $2, $3, $4, 'pendiente')
            RETURNING *
        `, [equipo_id, fecha_inicio, tipo_mantenimiento, descripcion_problema]);
        
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating mantenimiento:', error);
        res.status(500).json({ message: 'Error al crear mantenimiento' });
    }
});

// Update mantenimiento
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { fecha_fin, tipo_mantenimiento, descripcion_problema, acciones_realizadas, costo, tecnico_responsable, estado_mantenimiento } = req.body;
        
        const result = await pool.query(`
            UPDATE mantenimientos
            SET fecha_fin = $1, tipo_mantenimiento = $2, descripcion_problema = $3, 
                acciones_realizadas = $4, costo = $5, tecnico_responsable = $6, 
                estado_mantenimiento = $7, updated_at = CURRENT_TIMESTAMP
            WHERE id = $8
            RETURNING *
        `, [fecha_fin, tipo_mantenimiento, descripcion_problema, acciones_realizadas, costo, tecnico_responsable, estado_mantenimiento, id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Mantenimiento no encontrado' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating mantenimiento:', error);
        res.status(500).json({ message: 'Error al actualizar mantenimiento' });
    }
});

// Delete mantenimiento
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM mantenimientos WHERE id = $1 RETURNING *', [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Mantenimiento no encontrado' });
        }
        
        res.json({ message: 'Mantenimiento eliminado correctamente' });
    } catch (error) {
        console.error('Error deleting mantenimiento:', error);
        res.status(500).json({ message: 'Error al eliminar mantenimiento' });
    }
});

// Complete mantenimiento (mark as completed and set equipo as disponible)
router.put('/:id/completar', async (req, res) => {
    const client = await pool.connect();
    try {
        const { id } = req.params;
        const { acciones_realizadas, tecnico_responsable, costo } = req.body;
        
        await client.query('BEGIN');
        
        // Get mantenimiento info
        const mantenimientoResult = await client.query(
            'SELECT equipo_id FROM mantenimientos WHERE id = $1',
            [id]
        );
        
        if (mantenimientoResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ message: 'Mantenimiento no encontrado' });
        }
        
        const equipo_id = mantenimientoResult.rows[0].equipo_id;
        
        // Update mantenimiento to completed
        await client.query(`
            UPDATE mantenimientos
            SET estado_mantenimiento = 'completado',
                fecha_fin = CURRENT_DATE,
                acciones_realizadas = $1,
                tecnico_responsable = $2,
                costo = $3,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $4
        `, [acciones_realizadas || 'Mantenimiento completado', tecnico_responsable || null, costo || null, id]);
        
        // Update equipo to disponible
        await client.query(
            'UPDATE equipos SET estado = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
            ['disponible', equipo_id]
        );
        
        await client.query('COMMIT');
        
        res.json({ message: 'Mantenimiento completado correctamente' });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error completing mantenimiento:', error);
        res.status(500).json({ message: 'Error al completar mantenimiento' });
    } finally {
        client.release();
    }
});

module.exports = router;
