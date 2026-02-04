const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Get student info and current enrollment
router.get('/:estudiante_id/info', async (req, res) => {
    try {
        const { estudiante_id } = req.params;
        
        const result = await pool.query(`
            SELECT u.id, u.username, u.email, 
                   e.nombres, e.apellidos, e.cedula,
                   pa.nombre as periodo_nombre, pa.anio_escolar,
                   g.nombre as grado_nombre, g.paralelo,
                   ne.nombre as nivel_educativo
            FROM usuarios u
            LEFT JOIN estudiantes e ON u.id = e.usuario_id
            LEFT JOIN matriculas mat ON u.id = mat.estudiante_id
            LEFT JOIN periodos_academicos pa ON mat.periodo_academico_id = pa.id
            LEFT JOIN grados g ON mat.grado_id = g.id
            LEFT JOIN niveles_educativos ne ON g.nivel_educativo_id = ne.id
            WHERE u.id = $1 AND mat.estado = 'activa'
            ORDER BY pa.activo DESC
            LIMIT 1
        `, [estudiante_id]);
        
        res.json(result.rows[0] || null);
    } catch (error) {
        console.error('Error fetching student info:', error);
        res.status(500).json({ message: 'Error al obtener información del estudiante' });
    }
});

// Get student's grades for all subjects
router.get('/:estudiante_id/calificaciones', async (req, res) => {
    try {
        const { estudiante_id } = req.params;
        const { quimestre_id } = req.query;
        
        // Get active period enrollment
        const enrollmentRes = await pool.query(`
            SELECT mat.id as matricula_id, g.id as grado_id
            FROM matriculas mat
            INNER JOIN periodos_academicos pa ON mat.periodo_academico_id = pa.id
            LEFT JOIN grados g ON mat.grado_id = g.id
            WHERE mat.estudiante_id = $1 AND mat.estado = 'activa' AND pa.activo = true
        `, [estudiante_id]);
        
        if (enrollmentRes.rows.length === 0) {
            return res.json({ message: 'No hay matrícula activa', calificaciones: [] });
        }
        
        const enrollment = enrollmentRes.rows[0];
        
        // Get quimestres
        let quimestresQuery = 'SELECT * FROM quimestres ORDER BY ano_escolar DESC, numero';
        let quimestresParams = [];
        
        if (quimestre_id) {
            quimestresQuery = 'SELECT * FROM quimestres WHERE id = $1';
            quimestresParams = [quimestre_id];
        }
        
        const quimestresRes = await pool.query(quimestresQuery, quimestresParams);
        
        // Get all grades by quimestre
        const calificacionesPorQuimestre = {};
        
        for (const q of quimestresRes.rows) {
            // Get activities and grades
            const actividadesRes = await pool.query(`
                SELECT af.id, af.titulo, af.descripcion, af.tipo_actividad, af.ponderacion, af.fecha_entrega,
                       m.nombre as materia_nombre
                FROM actividades_formativas af
                LEFT JOIN materias m ON af.materia_id = m.id
                WHERE af.grado_id = $1 AND af.quimestre_id = $2 AND af.activo = true
                ORDER BY m.nombre, af.fecha_entrega
            `, [enrollment.grado_id, q.id]);
            
            // Get grades for this student
            const calificacionesRes = await pool.query(`
                SELECT c.*, af.id as actividad_id
                FROM calificaciones c
                INNER JOIN actividades_formativas af ON c.actividad_id = af.id
                WHERE c.matricula_id = $1 AND af.quimestre_id = $2
            `, [enrollment.matricula_id, q.id]);
            
            // Organize calificaciones
            const calificacionesMap = {};
            calificacionesRes.rows.forEach(c => {
                calificacionesMap[c.actividad_id] = c;
            });
            
            // Calculate averages per subject
            const materiasMap = {};
            actividadesRes.rows.forEach(act => {
                if (!materiasMap[act.materia_nombre]) {
                    materiasMap[act.materia_nombre] = {
                        nombre: act.materia_nombre,
                        actividades: [],
                        promedio: null
                    };
                }
                
                const calif = calificacionesMap[act.id];
                materiasMap[act.materia_nombre].actividades.push({
                    ...act,
                    calificacion: calif ? calif.calificacion : null,
                    observacion: calif ? calif.observacion : null
                });
            });
            
            // Calculate subject averages
            Object.values(materiasMap).forEach(materia => {
                const calificaciones = materia.actividades.filter(a => a.calificacion !== null);
                if (calificaciones.length > 0) {
                    const suma = calificaciones.reduce((sum, a) => sum + parseFloat(a.calificacion), 0);
                    materia.promedio = (suma / calificaciones.length).toFixed(2);
                }
            });
            
            // Get exam and project grades
            const promediosRes = await pool.query(`
                SELECT * FROM promedios_quimestrales 
                WHERE matricula_id = $1 AND quimestre_id = $2
            `, [enrollment.matricula_id, q.id]);
            
            const promediosMap = {};
            promediosRes.rows.forEach(p => {
                // Find materia by activity
                promediosMap[p.materia_id] = p;
            });
            
            // Get final grades with recovery
            const recuperacionesRes = await pool.query(`
                SELECT r.*, pq.materia_id
                FROM recuperaciones r
                INNER JOIN promedios_quimestrales pq ON r.promedio_quimestral_id = pq.id
                WHERE pq.matricula_id = $1
            `, [enrollment.matricula_id]);
            
            const recuperacionesMap = {};
            recuperacionesRes.rows.forEach(r => {
                recuperacionesMap[r.materia_id] = r;
            });
            
            calificacionesPorQuimestre[q.id] = {
                quimestre: q,
                materias: Object.values(materiasMap),
                promedios: promediosMap,
                recuperaciones: recuperacionesMap
            };
        }
        
        res.json({
            matricula: enrollment,
            calificaciones: calificacionesPorQuimestre
        });
    } catch (error) {
        console.error('Error fetching calificaciones:', error);
        res.status(500).json({ message: 'Error al obtener calificaciones' });
    }
});

// Get student's final averages for all subjects
router.get('/:estudiante_id/promedios-finales', async (req, res) => {
    try {
        const { estudiante_id } = req.params;
        
        const enrollmentRes = await pool.query(`
            SELECT mat.id as matricula_id
            FROM matriculas mat
            INNER JOIN periodos_academicos pa ON mat.periodo_academico_id = pa.id
            WHERE mat.estudiante_id = $1 AND mat.estado = 'activa' AND pa.activo = true
        `, [estudiante_id]);
        
        if (enrollmentRes.rows.length === 0) {
            return res.json([]);
        }
        
        const matricula_id = enrollmentRes.rows[0].matricula_id;
        
        const result = await pool.query(`
            SELECT pq.*, q.nombre as quimestre_nombre, q.numero as quimestre_numero,
                   m.nombre as materia_nombre,
                   r.nota_final_recuperacion,
                   CASE 
                        WHEN r.nota_final_recuperacion IS NOT NULL AND r.nota_final_recuperacion > pq.promedio_final 
                        THEN r.nota_final_recuperacion 
                        ELSE pq.promedio_final 
                   END as nota_mejorada
            FROM promedios_quimestrales pq
            LEFT JOIN quimestres q ON pq.quimestre_id = q.id
            LEFT JOIN materias m ON pq.materia_id = m.id
            LEFT JOIN recuperaciones r ON pq.id = r.promedio_quimestral_id
            WHERE pq.matricula_id = $1
            ORDER BY q.numero, m.nombre
        `, [matricula_id]);
        
        // Group by materia
        const promediosPorMateria = {};
        result.rows.forEach(row => {
            if (!promediosPorMateria[row.materia_nombre]) {
                promediosPorMateria[row.materia_nombre] = {
                    materia: row.materia_nombre,
                    quimestres: [],
                    promedio_anual: null
                };
            }
            
            promediosPorMateria[row.materia_nombre].quimestres.push({
                nombre: row.quimestre_nombre,
                promedio: row.promedio_final,
                examen: row.examen,
                proyecto: row.proyecto,
                recuperacion: row.nota_final_recuperacion,
                nota_final: row.nota_mejorada
            });
        });
        
        // Calculate annual average per subject
        Object.values(promediosPorMateria).forEach(materia => {
            const notas = materia.quimestres.filter(q => q.nota_final !== null).map(q => parseFloat(q.nota_final));
            if (notas.length > 0) {
                materia.promedio_anual = (notas.reduce((sum, n) => sum + n, 0) / notas.length).toFixed(2);
            }
        });
        
        res.json(Object.values(promediosPorMateria));
    } catch (error) {
        console.error('Error fetching promedios finales:', error);
        res.status(500).json({ message: 'Error al obtener promedios finales' });
    }
});

// Get student's enrollment certificate data
router.get('/:estudiante_id/certificado', async (req, res) => {
    try {
        const { estudiante_id } = req.params;
        
        const result = await pool.query(`
            SELECT u.username, u.email, e.nombres, e.apellidos, e.cedula,
                   pa.nombre as periodo_nombre, pa.anio_escolar,
                   g.nombre as grado_nombre, g.paralelo,
                   ne.nombre as nivel_educativo,
                   mat.numero_matricula, mat.fecha_matricula
            FROM usuarios u
            LEFT JOIN estudiantes e ON u.id = e.usuario_id
            LEFT JOIN matriculas mat ON u.id = mat.estudiante_id
            LEFT JOIN periodos_academicos pa ON mat.periodo_academico_id = pa.id
            LEFT JOIN grados g ON mat.grado_id = g.id
            LEFT JOIN niveles_educativos ne ON g.nivel_educativo_id = ne.id
            WHERE u.id = $1 AND mat.estado = 'activa'
            ORDER BY pa.activo DESC
            LIMIT 1
        `, [estudiante_id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'No se encontró matrícula activa' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error fetching certificado:', error);
        res.status(500).json({ message: 'Error al obtener certificado' });
    }
});

module.exports = router;
