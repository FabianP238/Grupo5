const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Get all assignments
router.get('/', async (req, res) => {
    try {
        const { periodo_id, grado_id } = req.query;
        let query = `
            SELECT ad.*, 
                   pa.nombre as periodo_nombre, pa.anio_escolar,
                   g.nombre as grado_nombre, g.paralelo,
                   m.nombre as materia_nombre, m.codigo as materia_codigo,
                   u.username as docente_username, u.email as docente_email,
                   d.nombres as docente_nombres, d.apellidos as docente_apellidos
            FROM asignaciones_docentes ad
            LEFT JOIN periodos_academicos pa ON ad.periodo_academico_id = pa.id
            LEFT JOIN grados g ON ad.grado_id = g.id
            LEFT JOIN materias m ON ad.materia_id = m.id
            LEFT JOIN usuarios u ON ad.docente_id = u.id
            LEFT JOIN docentes d ON u.id = d.usuario_id
            WHERE 1=1
        `;
        
        const params = [];
        if (periodo_id) {
            params.push(periodo_id);
            query += ` AND ad.periodo_academico_id = $${params.length}`;
        }
        if (grado_id) {
            params.push(grado_id);
            query += ` AND ad.grado_id = $${params.length}`;
        }
        
        query += ' ORDER BY pa.anio_escolar, g.nombre, g.paralelo, m.nombre';
        
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching asignaciones:', error);
        res.status(500).json({ message: 'Error al obtener asignaciones' });
    }
});

// Get assignments by period
router.get('/periodo/:periodo_id', async (req, res) => {
    try {
        const { periodo_id } = req.params;
        const result = await pool.query(`
            SELECT ad.*, 
                   g.nombre as grado_nombre, g.paralelo,
                   m.nombre as materia_nombre, m.codigo as materia_codigo,
                   u.username as docente_username, u.email as docente_email,
                   d.nombres as docente_nombres, d.apellidos as docente_apellidos
            FROM asignaciones_docentes ad
            LEFT JOIN grados g ON ad.grado_id = g.id
            LEFT JOIN materias m ON ad.materia_id = m.id
            LEFT JOIN usuarios u ON ad.docente_id = u.id
            LEFT JOIN docentes d ON u.id = d.usuario_id
            WHERE ad.periodo_academico_id = $1
            ORDER BY g.nombre, g.paralelo, m.nombre
        `, [periodo_id]);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching asignaciones:', error);
        res.status(500).json({ message: 'Error al obtener asignaciones del período' });
    }
});

// Get assignment by ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(`
            SELECT ad.*, 
                   pa.nombre as periodo_nombre, pa.anio_escolar,
                   g.nombre as grado_nombre, g.paralelo,
                   m.nombre as materia_nombre, m.codigo as materia_codigo,
                   u.username as docente_username, u.email as docente_email,
                   d.nombres as docente_nombres, d.apellidos as docente_apellidos
            FROM asignaciones_docentes ad
            LEFT JOIN periodos_academicos pa ON ad.periodo_academico_id = pa.id
            LEFT JOIN grados g ON ad.grado_id = g.id
            LEFT JOIN materias m ON ad.materia_id = m.id
            LEFT JOIN usuarios u ON ad.docente_id = u.id
            LEFT JOIN docentes d ON u.id = d.usuario_id
            WHERE ad.id = $1
        `, [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Asignación no encontrada' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error fetching asignacion:', error);
        res.status(500).json({ message: 'Error al obtener asignación' });
    }
});

// Create new assignment
router.post('/', async (req, res) => {
    try {
        const { periodo_academico_id, grado_id, materia_id, docente_id, dia_semana, hora_inicio, hora_fin, aula } = req.body;
        
        const result = await pool.query(`
            INSERT INTO asignaciones_docentes 
            (periodo_academico_id, grado_id, materia_id, docente_id, dia_semana, hora_inicio, hora_fin, aula) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
            RETURNING *
        `, [periodo_academico_id, grado_id, materia_id, docente_id, dia_semana, hora_inicio, hora_fin, aula]);
        
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating asignacion:', error);
        
        if (error.code === '23505') {
            res.status(400).json({ message: 'Esta asignación ya existe' });
        } else {
            res.status(500).json({ message: 'Error al crear asignación' });
        }
    }
});

// Update assignment
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { periodo_academico_id, grado_id, materia_id, docente_id, dia_semana, hora_inicio, hora_fin, aula, activo } = req.body;
        
        const result = await pool.query(`
            UPDATE asignaciones_docentes 
            SET periodo_academico_id = $1, grado_id = $2, materia_id = $3, docente_id = $4,
                dia_semana = $5, hora_inicio = $6, hora_fin = $7, aula = $8, activo = $9,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $10 
            RETURNING *
        `, [periodo_academico_id, grado_id, materia_id, docente_id, dia_semana, hora_inicio, hora_fin, aula, activo, id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Asignación no encontrada' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating asignacion:', error);
        res.status(500).json({ message: 'Error al actualizar asignación' });
    }
});

// Delete assignment
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM asignaciones_docentes WHERE id = $1 RETURNING *', [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Asignación no encontrada' });
        }
        
        res.json({ message: 'Asignación eliminada correctamente' });
    } catch (error) {
        console.error('Error deleting asignacion:', error);
        res.status(500).json({ message: 'Error al eliminar asignación' });
    }
});

// Get teachers (docentes)
router.get('/docentes/disponibles', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT u.id, u.username, u.email, 
                   d.nombres, d.apellidos, d.especialidad
            FROM usuarios u
            LEFT JOIN docentes d ON u.id = d.usuario_id
            WHERE u.tipo_usuario = 'docente' AND u.activo = true
            ORDER BY d.apellidos, d.nombres
        `);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching docentes:', error);
        res.status(500).json({ message: 'Error al obtener docentes' });
    }
});

module.exports = router;
