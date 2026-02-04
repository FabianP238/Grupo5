const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Get all equipos
router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM equipos ORDER BY nombre');
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching equipos:', error);
        res.status(500).json({ message: 'Error al obtener equipos' });
    }
});

// Get equipos by estado (e.g., 'mantenimiento')
router.get('/estado/:estado', async (req, res) => {
    try {
        const { estado } = req.params;
        const result = await pool.query(
            'SELECT * FROM equipos WHERE estado = $1 ORDER BY nombre',
            [estado]
        );
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching equipos by estado:', error);
        res.status(500).json({ message: 'Error al obtener equipos por estado' });
    }
});

// Get equipo by ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('SELECT * FROM equipos WHERE id = $1', [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Equipo no encontrado' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error fetching equipo:', error);
        res.status(500).json({ message: 'Error al obtener equipo' });
    }
});

// Create equipo
router.post('/', async (req, res) => {
    try {
        const { codigo_inventario, nombre, descripcion, estado, fecha_adquisicion, valor, ubicacion } = req.body;
        
        // Validation
        if (!codigo_inventario || !nombre) {
            return res.status(400).json({ message: 'Código de inventario y nombre son requeridos' });
        }
        
        const result = await pool.query(`
            INSERT INTO equipos (codigo_inventario, nombre, descripcion, estado, fecha_adquisicion, valor, ubicacion)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING *
        `, [codigo_inventario, nombre, descripcion || null, estado || 'mantenimiento', fecha_adquisicion || null, valor || null, ubicacion || null]);
        
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating equipo:', error);
        if (error.code === '23505') {
            res.status(400).json({ message: 'Ya existe un equipo con ese código de inventario' });
        } else if (error.code === '23502') {
            res.status(400).json({ message: 'Faltan campos requeridos' });
        } else {
            res.status(500).json({ message: 'Error al crear equipo: ' + error.message });
        }
    }
});

// Update equipo
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { codigo_inventario, nombre, descripcion, estado, fecha_adquisicion, valor, ubicacion } = req.body;
        
        const result = await pool.query(`
            UPDATE equipos
            SET codigo_inventario = $1, nombre = $2, descripcion = $3, estado = $4,
                fecha_adquisicion = $5, valor = $6, ubicacion = $7, updated_at = CURRENT_TIMESTAMP
            WHERE id = $8
            RETURNING *
        `, [codigo_inventario, nombre, descripcion, estado, fecha_adquisicion, valor, ubicacion, id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Equipo no encontrado' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating equipo:', error);
        res.status(500).json({ message: 'Error al actualizar equipo' });
    }
});

// Delete equipo (soft delete - set estado to 'baja')
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            'UPDATE equipos SET estado = $1 WHERE id = $2 RETURNING *',
            ['baja', id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Equipo no encontrado' });
        }
        
        res.json({ message: 'Equipo dado de baja correctamente' });
    } catch (error) {
        console.error('Error deleting equipo:', error);
        res.status(500).json({ message: 'Error al dar de baja equipo' });
    }
});

module.exports = router;
