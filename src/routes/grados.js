const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Get all grades with levels
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT g.*, ne.nombre as nivel_educativo 
            FROM grados g 
            LEFT JOIN niveles_educativos ne ON g.nivel_educativo_id = ne.id 
            ORDER BY ne.orden, g.nombre, g.paralelo
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching grados:', error);
        res.status(500).json({ message: 'Error al obtener grados' });
    }
});

// Get grades by level
router.get('/nivel/:nivel_id', async (req, res) => {
    try {
        const { nivel_id } = req.params;
        const result = await pool.query(`
            SELECT g.*, ne.nombre as nivel_educativo 
            FROM grados g 
            LEFT JOIN niveles_educativos ne ON g.nivel_educativo_id = ne.id 
            WHERE g.nivel_educativo_id = $1
            ORDER BY g.nombre, g.paralelo
        `, [nivel_id]);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching grados:', error);
        res.status(500).json({ message: 'Error al obtener grados por nivel' });
    }
});

// Get all levels
router.get('/niveles', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM niveles_educativos ORDER BY orden');
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching niveles:', error);
        res.status(500).json({ message: 'Error al obtener niveles educativos' });
    }
});

// Create new level
router.post('/niveles', async (req, res) => {
    try {
        const { nombre, descripcion, orden } = req.body;
        
        const result = await pool.query(
            'INSERT INTO niveles_educativos (nombre, descripcion, orden, activo) VALUES ($1, $2, $3, true) RETURNING *',
            [nombre, descripcion, orden || 0]
        );
        
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating nivel:', error);
        res.status(500).json({ message: 'Error al crear nivel educativo' });
    }
});

// Update level
router.put('/niveles/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre, descripcion, orden, activo } = req.body;
        
        const result = await pool.query(
            'UPDATE niveles_educativos SET nombre = $1, descripcion = $2, orden = $3, activo = $4, updated_at = CURRENT_TIMESTAMP WHERE id = $5 RETURNING *',
            [nombre, descripcion, orden, activo, id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Nivel educativo no encontrado' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating nivel:', error);
        res.status(500).json({ message: 'Error al actualizar nivel educativo' });
    }
});

// Delete level
router.delete('/niveles/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM niveles_educativos WHERE id = $1 RETURNING *', [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Nivel educativo no encontrado' });
        }
        
        res.json({ message: 'Nivel educativo eliminado correctamente' });
    } catch (error) {
        console.error('Error deleting nivel:', error);
        if (error.code === '23503') {
            res.status(400).json({ message: 'No se puede eliminar el nivel porque tiene grados asociados' });
        } else {
            res.status(500).json({ message: 'Error al eliminar nivel educativo' });
        }
    }
});

// Get grade by ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(`
            SELECT g.*, ne.nombre as nivel_educativo 
            FROM grados g 
            LEFT JOIN niveles_educativos ne ON g.nivel_educativo_id = ne.id 
            WHERE g.id = $1
        `, [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Grado no encontrado' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error fetching grado:', error);
        res.status(500).json({ message: 'Error al obtener grado' });
    }
});

// Create new grade
router.post('/', async (req, res) => {
    try {
        const { nombre, paralelo, nivel_educativo_id, capacidad } = req.body;
        
        const result = await pool.query(
            'INSERT INTO grados (nombre, paralelo, nivel_educativo_id, capacidad) VALUES ($1, $2, $3, $4) RETURNING *',
            [nombre, paralelo, nivel_educativo_id, capacidad || 30]
        );
        
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating grado:', error);
        
        if (error.code === '23505') {
            res.status(400).json({ message: 'El grado ya existe para ese nivel' });
        } else {
            res.status(500).json({ message: 'Error al crear grado' });
        }
    }
});

// Update grade
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre, paralelo, nivel_educativo_id, capacidad, activo } = req.body;
        
        const result = await pool.query(
            'UPDATE grados SET nombre = $1, paralelo = $2, nivel_educativo_id = $3, capacidad = $4, activo = $5, updated_at = CURRENT_TIMESTAMP WHERE id = $6 RETURNING *',
            [nombre, paralelo, nivel_educativo_id, capacidad, activo, id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Grado no encontrado' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating grado:', error);
        res.status(500).json({ message: 'Error al actualizar grado' });
    }
});

// Delete grade
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM grados WHERE id = $1 RETURNING *', [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Grado no encontrado' });
        }
        
        res.json({ message: 'Grado eliminado correctamente' });
    } catch (error) {
        console.error('Error deleting grado:', error);
        
        if (error.code === '23503') {
            res.status(400).json({ message: 'No se puede eliminar el grado porque tiene datos asociados' });
        } else {
            res.status(500).json({ message: 'Error al eliminar grado' });
        }
    }
});

// Get materias for a grade
router.get('/:id/materias', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(`
            SELECT m.*, gm.horas_asignadas
            FROM materias m
            LEFT JOIN grado_materias gm ON m.id = gm.materia_id AND gm.grado_id = $1
            WHERE m.activo = true
            ORDER BY m.nombre
        `, [id]);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching materias:', error);
        res.status(500).json({ message: 'Error al obtener materias del grado' });
    }
});

// Add materia to grade
router.post('/:id/materias', async (req, res) => {
    try {
        const { id } = req.params;
        const { materia_id, horas_asignadas } = req.body;
        
        const result = await pool.query(
            'INSERT INTO grado_materias (grado_id, materia_id, horas_asignadas) VALUES ($1, $2, $3) RETURNING *',
            [id, materia_id, horas_asignadas || 1]
        );
        
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error adding materia:', error);
        
        if (error.code === '23505') {
            res.status(400).json({ message: 'La materia ya está asignada a este grado' });
        } else {
            res.status(500).json({ message: 'Error al asignar materia' });
        }
    }
});

// Remove materia from grade
router.delete('/:id/materias/:materia_id', async (req, res) => {
    try {
        const { id, materia_id } = req.params;
        const result = await pool.query(
            'DELETE FROM grado_materias WHERE grado_id = $1 AND materia_id = $2 RETURNING *',
            [id, materia_id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Asignación no encontrada' });
        }
        
        res.json({ message: 'Materia removida del grado' });
    } catch (error) {
        console.error('Error removing materia:', error);
        res.status(500).json({ message: 'Error al remover materia' });
    }
});

module.exports = router;
