const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Get all periods
router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM periodos_academicos ORDER BY anio_escolar DESC, nombre');
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching periodos:', error);
        res.status(500).json({ message: 'Error al obtener períodos académicos' });
    }
});

// Get active period
router.get('/activo', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM periodos_academicos WHERE activo = true LIMIT 1');
        res.json(result.rows[0] || null);
    } catch (error) {
        console.error('Error fetching periodo activo:', error);
        res.status(500).json({ message: 'Error al obtener período activo' });
    }
});

// Get period by ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('SELECT * FROM periodos_academicos WHERE id = $1', [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Período no encontrado' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error fetching periodo:', error);
        res.status(500).json({ message: 'Error al obtener período' });
    }
});

// Create new period
router.post('/', async (req, res) => {
    try {
        const { nombre, anio_escolar, fecha_inicio, fecha_fin } = req.body;
        
        const result = await pool.query(
            'INSERT INTO periodos_academicos (nombre, anio_escolar, fecha_inicio, fecha_fin) VALUES ($1, $2, $3, $4) RETURNING *',
            [nombre, anio_escolar, fecha_inicio, fecha_fin]
        );
        
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating periodo:', error);
        
        if (error.code === '23505') {
            res.status(400).json({ message: 'El período ya existe para ese año escolar' });
        } else {
            res.status(500).json({ message: 'Error al crear período académico' });
        }
    }
});

// Update period
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre, anio_escolar, fecha_inicio, fecha_fin, activo } = req.body;
        
        // If activating this period, deactivate others
        if (activo) {
            await pool.query('UPDATE periodos_academicos SET activo = false WHERE id != $1', [id]);
        }
        
        const result = await pool.query(
            'UPDATE periodos_academicos SET nombre = $1, anio_escolar = $2, fecha_inicio = $3, fecha_fin = $4, activo = $5, updated_at = CURRENT_TIMESTAMP WHERE id = $6 RETURNING *',
            [nombre, anio_escolar, fecha_inicio, fecha_fin, activo, id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Período no encontrado' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating periodo:', error);
        res.status(500).json({ message: 'Error al actualizar período académico' });
    }
});

// Deactivate all periods
router.put('/desactivar-todos', async (req, res) => {
    try {
        await pool.query('UPDATE periodos_academicos SET activo = false');
        res.json({ message: 'Todos los períodos han sido desactivados' });
    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ message: 'Error al desactivar períodos' });
    }
});

// Delete period
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM periodos_academicos WHERE id = $1 RETURNING *', [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Período no encontrado' });
        }
        
        res.json({ message: 'Período eliminado correctamente' });
    } catch (error) {
        console.error('Error deleting periodo:', error);
        
        if (error.code === '23503') {
            res.status(400).json({ message: 'No se puede eliminar el período porque tiene datos asociados' });
        } else {
            res.status(500).json({ message: 'Error al eliminar período académico' });
        }
    }
});

module.exports = router;
