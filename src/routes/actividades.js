const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Get all activities
router.get('/', async (req, res) => {
    try {
        const { quimestre_id, materia_id, grado_id } = req.query;
        let query = `
            SELECT af.*, m.nombre as materia_nombre, g.nombre as grado_nombre, g.paralelo, q.nombre as quimestre_nombre
            FROM actividades_formativas af
            LEFT JOIN materias m ON af.materia_id = m.id
            LEFT JOIN grados g ON af.grado_id = g.id
            LEFT JOIN quimestres q ON af.quimestre_id = q.id
            WHERE af.activo = true
        `;
        
        const params = [];
        if (quimestre_id) {
            params.push(quimestre_id);
            query += ` AND af.quimestre_id = $${params.length}`;
        }
        if (materia_id) {
            params.push(materia_id);
            query += ` AND af.materia_id = $${params.length}`;
        }
        if (grado_id) {
            params.push(grado_id);
            query += ` AND af.grado_id = $${params.length}`;
        }
        
        query += ' ORDER BY q.numero, af.fecha_entrega, m.nombre';
        
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching actividades:', error);
        res.status(500).json({ message: 'Error al obtener actividades' });
    }
});

// Get activities by teacher (based on assignments)
router.get('/docente/:docente_id', async (req, res) => {
    try {
        const { docente_id } = req.params;
        const { quimestre_id } = req.query;
        
        let query = `
            SELECT af.*, m.nombre as materia_nombre, g.nombre as grado_nombre, g.paralelo, 
                   q.nombre as quimestre_nombre, q.numero as quimestre_numero
            FROM actividades_formativas af
            LEFT JOIN materias m ON af.materia_id = m.id
            LEFT JOIN grados g ON af.grado_id = g.id
            LEFT JOIN quimestres q ON af.quimestre_id = q.id
            INNER JOIN asignaciones_docentes ad ON af.materia_id = ad.materia_id AND af.grado_id = ad.grado_id
            WHERE ad.docente_id = $1 AND af.activo = true
        `;
        
        const params = [docente_id];
        
        if (quimestre_id) {
            params.push(quimestre_id);
            query += ` AND af.quimestre_id = $${params.length}`;
        }
        
        query += ' ORDER BY q.numero, g.nombre, g.paralelo, m.nombre, af.fecha_entrega';
        
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching actividades:', error);
        res.status(500).json({ message: 'Error al obtener actividades del docente' });
    }
});

// Get activity by ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(`
            SELECT af.*, m.nombre as materia_nombre, g.nombre as grado_nombre, g.paralelo
            FROM actividades_formativas af
            LEFT JOIN materias m ON af.materia_id = m.id
            LEFT JOIN grados g ON af.grado_id = g.id
            WHERE af.id = $1
        `, [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Actividad no encontrada' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error fetching actividad:', error);
        res.status(500).json({ message: 'Error al obtener actividad' });
    }
});

// Create activity
router.post('/', async (req, res) => {
    try {
        const { quimestre_id, materia_id, grado_id, titulo, descripcion, tipo_actividad, fecha_asignacion, fecha_entrega, ponderacion } = req.body;
        
        const result = await pool.query(`
            INSERT INTO actividades_formativas 
            (quimestre_id, materia_id, grado_id, titulo, descripcion, tipo_actividad, fecha_asignacion, fecha_entrega, ponderacion) 
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) 
            RETURNING *
        `, [quimestre_id, materia_id, grado_id, titulo, descripcion, tipo_actividad, fecha_asignacion, fecha_entrega, ponderacion || 10]);
        
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating actividad:', error);
        res.status(500).json({ message: 'Error al crear actividad' });
    }
});

// Update activity
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { quimestre_id, materia_id, grado_id, titulo, descripcion, tipo_actividad, fecha_asignacion, fecha_entrega, ponderacion, activo } = req.body;
        
        const result = await pool.query(`
            UPDATE actividades_formativas 
            SET quimestre_id = $1, materia_id = $2, grado_id = $3, titulo = $4, descripcion = $5, 
                tipo_actividad = $6, fecha_asignacion = $7, fecha_entrega = $8, ponderacion = $9, 
                activo = $10, updated_at = CURRENT_TIMESTAMP
            WHERE id = $11 
            RETURNING *
        `, [quimestre_id, materia_id, grado_id, titulo, descripcion, tipo_actividad, fecha_asignacion, fecha_entrega, ponderacion, activo, id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Actividad no encontrada' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating actividad:', error);
        res.status(500).json({ message: 'Error al actualizar actividad' });
    }
});

// Delete activity
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('UPDATE actividades_formativas SET activo = false WHERE id = $1 RETURNING *', [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Actividad no encontrada' });
        }
        
        res.json({ message: 'Actividad eliminada correctamente' });
    } catch (error) {
        console.error('Error deleting actividad:', error);
        res.status(500).json({ message: 'Error al eliminar actividad' });
    }
});

// Get students enrolled in a grade for a quimestre
router.get('/:quimestre_id/:materia_id/:grado_id/estudiantes', async (req, res) => {
    try {
        const { quimestre_id, materia_id, grado_id } = req.params;
        
        const result = await pool.query(`
            SELECT u.id as usuario_id, u.username, u.email, 
                   e.nombres, e.apellidos, e.cedula,
                   mat.id as matricula_id
            FROM usuarios u
            INNER JOIN estudiantes e ON u.id = e.usuario_id
            INNER JOIN matriculas mat ON u.id = mat.estudiante_id
            WHERE mat.periodo_academico_id IN (SELECT id FROM periodos_academicos WHERE activo = true)
              AND mat.grado_id = $3 
              AND mat.estado = 'activa'
            ORDER BY e.apellidos, e.nombres
        `, [quimestre_id, materia_id, grado_id]);
        
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching estudiantes:', error);
        res.status(500).json({ message: 'Error al obtener estudiantes' });
    }
});

module.exports = router;
