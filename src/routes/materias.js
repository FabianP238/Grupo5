const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Get all subjects
router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM materias WHERE activo = true ORDER BY nombre');
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching materias:', error);
        res.status(500).json({ message: 'Error al obtener materias' });
    }
});

// Get subject by ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('SELECT * FROM materias WHERE id = $1', [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Materia no encontrada' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error fetching materia:', error);
        res.status(500).json({ message: 'Error al obtener materia' });
    }
});

// Create new subject
router.post('/', async (req, res) => {
    try {
        const { nombre, codigo, descripcion, horas_semanales } = req.body;
        
        const result = await pool.query(
            'INSERT INTO materias (nombre, codigo, descripcion, horas_semanales) VALUES ($1, $2, $3, $4) RETURNING *',
            [nombre, codigo, descripcion, horas_semanales || 1]
        );
        
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating materia:', error);
        
        if (error.code === '23505') {
            res.status(400).json({ message: 'El código de materia ya existe' });
        } else {
            res.status(500).json({ message: 'Error al crear materia' });
        }
    }
});

// Update subject
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre, codigo, descripcion, horas_semanales, activo } = req.body;
        
        const result = await pool.query(
            'UPDATE materias SET nombre = $1, codigo = $2, descripcion = $3, horas_semanales = $4, activo = $5, updated_at = CURRENT_TIMESTAMP WHERE id = $6 RETURNING *',
            [nombre, codigo, descripcion, horas_semanales, activo, id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Materia no encontrada' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating materia:', error);
        res.status(500).json({ message: 'Error al actualizar materia' });
    }
});

// Delete subject
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM materias WHERE id = $1 RETURNING *', [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Materia no encontrada' });
        }
        
        res.json({ message: 'Materia eliminada correctamente' });
    } catch (error) {
        console.error('Error deleting materia:', error);
        
        if (error.code === '23503') {
            res.status(400).json({ message: 'No se puede eliminar la materia porque tiene datos asociados' });
        } else {
            res.status(500).json({ message: 'Error al eliminar materia' });
        }
    }
});

module.exports = router;
