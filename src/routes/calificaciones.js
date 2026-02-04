const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Get calificaciones for a specific activity and students
router.get('/actividad/:actividad_id', async (req, res) => {
    try {
        const { actividad_id } = req.params;
        const result = await pool.query(`
            SELECT c.*, 
                   u.username, u.email,
                   e.nombres, e.apellidos
            FROM calificaciones c
            LEFT JOIN matriculas mat ON c.matricula_id = mat.id
            LEFT JOIN usuarios u ON mat.estudiante_id = u.id
            LEFT JOIN estudiantes e ON u.id = e.usuario_id
            WHERE c.actividad_id = $1
            ORDER BY e.apellidos, e.nombres
        `, [actividad_id]);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching calificaciones:', error);
        res.status(500).json({ message: 'Error al obtener calificaciones' });
    }
});

// Get all calificaciones for a student, materia and quimestre
router.get('/estudiante/:estudiante_id/materia/:materia_id/quimestre/:quimestre_id', async (req, res) => {
    try {
        const { estudiante_id, materia_id, quimestre_id } = req.params;
        
        const result = await pool.query(`
            SELECT c.*, af.titulo, af.descripcion, af.tipo_actividad, af.ponderacion, af.fecha_entrega
            FROM calificaciones c
            INNER JOIN matriculas mat ON c.matricula_id = mat.id
            INNER JOIN actividades_formativas af ON c.actividad_id = af.id
            WHERE mat.estudiante_id = $1 AND af.materia_id = $2 AND af.quimestre_id = $3
            ORDER BY af.fecha_entrega, af.titulo
        `, [estudiante_id, materia_id, quimestre_id]);
        
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching calificaciones:', error);
        res.status(500).json({ message: 'Error al obtener calificaciones' });
    }
});

// Save/update calificacion
router.post('/', async (req, res) => {
    try {
        const { matricula_id, actividad_id, calificacion, observacion } = req.body;
        
        const result = await pool.query(`
            INSERT INTO calificaciones (matricula_id, actividad_id, calificacion, observacion) 
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (matricula_id, actividad_id) 
            DO UPDATE SET calificacion = $3, observacion = $4, updated_at = CURRENT_TIMESTAMP
            RETURNING *
        `, [matricula_id, actividad_id, calificacion, observacion]);
        
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error saving calificacion:', error);
        res.status(500).json({ message: 'Error al guardar calificación' });
    }
});

// Bulk save calificaciones (for spreadsheet-like editing)
router.post('/bulk', async (req, res) => {
    try {
        const { calificaciones } = req.body;
        const results = [];
        
        for (const cal of calificaciones) {
            const result = await pool.query(`
                INSERT INTO calificaciones (matricula_id, actividad_id, calificacion, observacion) 
                VALUES ($1, $2, $3, $4)
                ON CONFLICT (matricula_id, actividad_id) 
                DO UPDATE SET calificacion = $3, observacion = $4, updated_at = CURRENT_TIMESTAMP
                RETURNING *
            `, [cal.matricula_id, cal.actividad_id, cal.calificacion, cal.observacion || null]);
            results.push(result.rows[0]);
        }
        
        res.json(results);
    } catch (error) {
        console.error('Error saving calificaciones bulk:', error);
        res.status(500).json({ message: 'Error al guardar calificaciones' });
    }
});

// Delete calificacion
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM calificaciones WHERE id = $1 RETURNING *', [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Calificación no encontrada' });
        }
        
        res.json({ message: 'Calificación eliminada correctamente' });
    } catch (error) {
        console.error('Error deleting calificacion:', error);
        res.status(500).json({ message: 'Error al eliminar calificación' });
    }
});

// Get grades table for a specific materia, grado and quimestre
router.get('/tabla/:materia_id/:grado_id/:quimestre_id', async (req, res) => {
    try {
        const { materia_id, grado_id, quimestre_id } = req.params;
        
        // Get all students enrolled in this grade for active period
        const estudiantesResult = await pool.query(`
            SELECT u.id as usuario_id, u.username, u.email, 
                   e.nombres, e.apellidos,
                   mat.id as matricula_id
            FROM usuarios u
            INNER JOIN estudiantes e ON u.id = e.usuario_id
            INNER JOIN matriculas mat ON u.id = mat.estudiante_id
            WHERE mat.grado_id = $1 
              AND mat.estado = 'activa'
              AND mat.periodo_academico_id IN (SELECT id FROM periodos_academicos WHERE activo = true)
            ORDER BY e.apellidos, e.nombres
        `, [grado_id]);
        
        // Get all activities for this materia, grado and quimestre
        const actividadesResult = await pool.query(`
            SELECT * FROM actividades_formativas 
            WHERE materia_id = $1 AND grado_id = $2 AND quimestre_id = $3 AND activo = true
            ORDER BY fecha_entrega, titulo
        `, [materia_id, grado_id, quimestre_id]);
        
        // Get all calificaciones
        const calificacionesResult = await pool.query(`
            SELECT c.* FROM calificaciones c
            INNER JOIN actividades_formativas af ON c.actividad_id = af.id
            WHERE af.materia_id = $1 AND af.grado_id = $2 AND af.quimestre_id = $3
        `, [materia_id, grado_id, quimestre_id]);
        
        // Get exam and project grades
        const examenResult = await pool.query(`
            SELECT matricula_id, examen, proyecto FROM promedios_quimestrales
            WHERE materia_id = $1 AND quimestre_id = $2
        `, [materia_id, quimestre_id]);
        
        res.json({
            estudiantes: estudiantesResult.rows,
            actividades: actividadesResult.rows,
            calificaciones: calificacionesResult.rows,
            examenes: examenResult.rows
        });
    } catch (error) {
        console.error('Error fetching tabla calificaciones:', error);
        res.status(500).json({ message: 'Error al obtener tabla de calificaciones' });
    }
});

// Save exam and project grades
router.post('/examen-proyecto', async (req, res) => {
    try {
        const { matricula_id, materia_id, quimestre_id, examen, proyecto } = req.body;
        
        // Get config weights
        const configResult = await pool.query(`
            SELECT peso_actividades_formativas, peso_examen, peso_proyecto 
            FROM configuracion_pesos 
            WHERE materia_id = $1 AND quimestre_id = $2
        `, [materia_id, quimestre_id]);
        
        let pesos = { peso_actividades_formativas: 70, peso_examen: 20, peso_proyecto: 10 };
        if (configResult.rows.length > 0) {
            pesos = configResult.rows[0];
        }
        
        // Calculate final grade
        // First get promedio actividades (would need to calculate from calificaciones)
        const promedioResult = await pool.query(`
            SELECT AVG(c.calificacion) as promedio 
            FROM calificaciones c
            INNER JOIN actividades_formativas af ON c.actividad_id = af.id
            WHERE c.matricula_id = $1 AND af.quimestre_id = $2 AND af.tipo_actividad != 'Examen' AND af.tipo_actividad != 'Proyecto'
        `, [matricula_id, quimestre_id]);
        
        const promedioActividades = promedioResult.rows[0].promedio || 0;
        const promedioFinal = (promedioActividades * pesos.peso_actividades_formativas / 100) + 
                            (examen * pesos.peso_examen / 100) + 
                            (proyecto * pesos.peso_proyecto / 100);
        
        const result = await pool.query(`
            INSERT INTO promedios_quimestrales (matricula_id, materia_id, quimestre_id, promedio_actividades, examen, proyecto, promedio_final) 
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            ON CONFLICT (matricula_id, materia_id, quimestre_id) 
            DO UPDATE SET promedio_actividades = $4, examen = $5, proyecto = $6, promedio_final = $7, updated_at = CURRENT_TIMESTAMP
            RETURNING *
        `, [matricula_id, materia_id, quimestre_id, promedioActividades, examen, proyecto, promedioFinal.toFixed(2)]);
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error saving examen/proyecto:', error);
        res.status(500).json({ message: 'Error al guardar examen/proyecto' });
    }
});

// Calculate and save recovery grade
router.post('/recuperacion', async (req, res) => {
    try {
        const { promedio_quimestral_id, examen_recuperacion } = req.body;
        
        // Get current promedio
        const promedioResult = await pool.query('SELECT * FROM promedios_quimestrales WHERE id = $1', [promedio_quimestral_id]);
        
        if (promedioResult.rows.length === 0) {
            return res.status(404).json({ message: 'Promedio no encontrado' });
        }
        
        const promedio = promedioResult.rows[0];
        const notaRecuperacion = parseFloat(examen_recuperacion);
        
        // Calculate improved final grade: (nota_final + recuperacion) / 2
        let notaFinalRecuperacion = (parseFloat(promedio.promedio_final) + notaRecuperacion) / 2;
        
        // If recovery improves the grade, use it
        if (notaRecuperacion > parseFloat(promedio.promedio_final)) {
            notaFinalRecuperacion = notaRecuperacion;
        }
        
        const result = await pool.query(`
            INSERT INTO recuperaciones (promedio_quimestral_id, examen_recuperacion, nota_recuperacion, nota_final_recuperacion) 
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (promedio_quimestral_id) 
            DO UPDATE SET examen_recuperacion = $2, nota_recuperacion = $3, nota_final_recuperacion = $4
            RETURNING *
        `, [promedio_quimestral_id, examen_recuperacion, notaRecuperacion, notaFinalRecuperacion.toFixed(2)]);
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error saving recuperacion:', error);
        res.status(500).json({ message: 'Error al guardar recuperación' });
    }
});

module.exports = router;
