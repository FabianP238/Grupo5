const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Get all configuration weights
router.get('/pesos', async (req, res) => {
    try {
        const { materia_id, grado_id, quimestre_id } = req.query;
        let query = `
            SELECT cp.*, m.nombre as materia_nombre, g.nombre as grado_nombre, g.paralelo, q.nombre as quimestre_nombre
            FROM configuracion_pesos cp
            LEFT JOIN materias m ON cp.materia_id = m.id
            LEFT JOIN grados g ON cp.grado_id = g.id
            LEFT JOIN quimestres q ON cp.quimestre_id = q.id
            WHERE 1=1
        `;
        
        const params = [];
        if (materia_id) {
            params.push(materia_id);
            query += ` AND cp.materia_id = $${params.length}`;
        }
        if (grado_id) {
            params.push(grado_id);
            query += ` AND cp.grado_id = $${params.length}`;
        }
        if (quimestre_id) {
            params.push(quimestre_id);
            query += ` AND cp.quimestre_id = $${params.length}`;
        }
        
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching configuraciones:', error);
        res.status(500).json({ message: 'Error al obtener configuraciones' });
    }
});

// Get or create config for a specific materia, grado and quimestre
router.get('/pesos/:materia_id/:grado_id/:quimestre_id', async (req, res) => {
    try {
        const { materia_id, grado_id, quimestre_id } = req.params;
        
        let result = await pool.query(`
            SELECT cp.*, m.nombre as materia_nombre, g.nombre as grado_nombre, g.paralelo, q.nombre as quimestre_nombre
            FROM configuracion_pesos cp
            LEFT JOIN materias m ON cp.materia_id = m.id
            LEFT JOIN grados g ON cp.grado_id = g.id
            LEFT JOIN quimestres q ON cp.quimestre_id = q.id
            WHERE cp.materia_id = $1 AND cp.grado_id = $2 AND cp.quimestre_id = $3
        `, [materia_id, grado_id, quimestre_id]);
        
        if (result.rows.length === 0) {
            // Create default config
            const newConfig = await pool.query(`
                INSERT INTO configuracion_pesos (materia_id, grado_id, quimestre_id, peso_actividades_formativas, peso_examen, peso_proyecto) 
                VALUES ($1, $2, $3, 70.00, 20.00, 10.00)
                RETURNING *
            `, [materia_id, grado_id, quimestre_id]);
            res.json(newConfig.rows[0]);
        } else {
            res.json(result.rows[0]);
        }
    } catch (error) {
        console.error('Error fetching config:', error);
        res.status(500).json({ message: 'Error al obtener configuración' });
    }
});

// Save/update config weights
router.post('/pesos', async (req, res) => {
    try {
        const { materia_id, grado_id, quimestre_id, peso_actividades_formativas, peso_examen, peso_proyecto, creado_por } = req.body;
        
        const result = await pool.query(`
            INSERT INTO configuracion_pesos (materia_id, grado_id, quimestre_id, peso_actividades_formativas, peso_examen, peso_proyecto, creado_por) 
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            ON CONFLICT (materia_id, grado_id, quimestre_id) 
            DO UPDATE SET peso_actividades_formativas = $4, peso_examen = $5, peso_proyecto = $6, updated_at = CURRENT_TIMESTAMP
            RETURNING *
        `, [materia_id, grado_id, quimestre_id, peso_actividades_formativas, peso_examen, peso_proyecto, creado_por]);
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error saving config:', error);
        res.status(500).json({ message: 'Error al guardar configuración' });
    }
});

// Get teacher's assigned subjects
router.get('/mis-asignaciones/:docente_id', async (req, res) => {
    try {
        const { docente_id } = req.params;
        
        const result = await pool.query(`
            SELECT DISTINCT ad.*, 
                   m.id as materia_id, m.nombre as materia_nombre, m.codigo,
                   g.id as grado_id, g.nombre as grado_nombre, g.paralelo,
                   pa.id as periodo_id, pa.nombre as periodo_nombre, pa.anio_escolar,
                   ne.nombre as nivel_educativo
            FROM asignaciones_docentes ad
            LEFT JOIN materias m ON ad.materia_id = m.id
            LEFT JOIN grados g ON ad.grado_id = g.id
            LEFT JOIN periodos_academicos pa ON ad.periodo_academico_id = pa.id
            LEFT JOIN niveles_educativos ne ON g.nivel_educativo_id = ne.id
            WHERE ad.docente_id = $1 AND ad.activo = true AND pa.activo = true
            ORDER BY g.nombre, g.paralelo, m.nombre
        `, [docente_id]);
        
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching mis asignaciones:', error);
        res.status(500).json({ message: 'Error al obtener asignaciones' });
    }
});

module.exports = router;
