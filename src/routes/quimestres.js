const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Get all quimestres
router.get('/', async (req, res) => {
    try {
        const { ano_escolar } = req.query;
        let query = 'SELECT * FROM quimestres';
        const params = [];
        
        if (ano_escolar) {
            query += ' WHERE ano_escolar = $1';
            params.push(ano_escolar);
        }
        
        query += ' ORDER BY ano_escolar DESC, numero';
        
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching quimestres:', error);
        res.status(500).json({ message: 'Error al obtener quimestres' });
    }
});

// Get quimestre by ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('SELECT * FROM quimestres WHERE id = $1', [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Quimestre no encontrado' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error fetching quimestre:', error);
        res.status(500).json({ message: 'Error al obtener quimestre' });
    }
});

// Create quimestre
router.post('/', async (req, res) => {
    try {
        const { nombre, numero, ano_escolar, fecha_inicio, fecha_fin } = req.body;
        
        const result = await pool.query(
            'INSERT INTO quimestres (nombre, numero, ano_escolar, fecha_inicio, fecha_fin) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [nombre, numero, ano_escolar, fecha_inicio, fecha_fin]
        );
        
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating quimestre:', error);
        
        if (error.code === '23505') {
            res.status(400).json({ message: 'Ya existe un quimestre con ese número para el año escolar' });
        } else {
            res.status(500).json({ message: 'Error al crear quimestre' });
        }
    }
});

// Update quimestre
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre, numero, ano_escolar, fecha_inicio, fecha_fin, activo } = req.body;
        
        const result = await pool.query(
            'UPDATE quimestres SET nombre = $1, numero = $2, ano_escolar = $3, fecha_inicio = $4, fecha_fin = $5, activo = $6, updated_at = CURRENT_TIMESTAMP WHERE id = $7 RETURNING *',
            [nombre, numero, ano_escolar, fecha_inicio, fecha_fin, activo, id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Quimestre no encontrado' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating quimestre:', error);
        res.status(500).json({ message: 'Error al actualizar quimestre' });
    }
});

// Delete quimestre
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM quimestres WHERE id = $1 RETURNING *', [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Quimestre no encontrado' });
        }
        
        res.json({ message: 'Quimestre eliminado correctamente' });
    } catch (error) {
        console.error('Error deleting quimestre:', error);
        
        if (error.code === '23503') {
            res.status(400).json({ message: 'No se puede eliminar el quimestre porque tiene datos asociados' });
        } else {
            res.status(500).json({ message: 'Error al eliminar quimestre' });
        }
    }
});

module.exports = router;
