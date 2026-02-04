const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Get promedio for a student, materia and quimestre
router.get('/:matricula_id/:materia_id/:quimestre_id', async (req, res) => {
    try {
        const { matricula_id, materia_id, quimestre_id } = req.params;
        
        const result = await pool.query(`
            SELECT * FROM promedios_quimestrales 
            WHERE matricula_id = $1 AND materia_id = $2 AND quimestre_id = $3
        `, [matricula_id, materia_id, quimestre_id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Promedio no encontrado' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error fetching promedio:', error);
        res.status(500).json({ message: 'Error al obtener promedio' });
    }
});

// Get all promedios for a quimestre
router.get('/quimestre/:quimestre_id', async (req, res) => {
    try {
        const { quimestre_id } = req.params;
        const result = await pool.query(`
            SELECT pq.*, 
                   u.username, u.email,
                   m.nombre as materia_nombre
            FROM promedios_quimestrales pq
            LEFT JOIN usuarios u ON pq.matricula_id IN (SELECT id FROM matriculas WHERE estudiante_id = u.id)
            LEFT JOIN materias m ON pq.materia_id = m.id
            WHERE pq.quimestre_id = $1
            ORDER BY u.username, m.nombre
        `, [quimestre_id]);
        
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching promedios:', error);
        res.status(500).json({ message: 'Error al obtener promedios' });
    }
});

// Get promedios by student
router.get('/estudiante/:estudiante_id', async (req, res) => {
    try {
        const { estudiante_id } = req.params;
        const result = await pool.query(`
            SELECT pq.*, 
                   m.nombre as materia_nombre,
                   q.nombre as quimestre_nombre, q.numero as quimestre_numero
            FROM promedios_quimestrales pq
            LEFT JOIN materias m ON pq.materia_id = m.id
            LEFT JOIN quimestres q ON pq.quimestre_id = q.id
            WHERE pq.matricula_id IN (SELECT id FROM matriculas WHERE estudiante_id = $1)
            ORDER BY q.numero, m.nombre
        `, [estudiante_id]);
        
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching promedios:', error);
        res.status(500).json({ message: 'Error al obtener promedios' });
    }
});

// Get average by quimestre for all students in a grado
router.get('/grado/:grado_id/quimestre/:quimestre_id', async (req, res) => {
    try {
        const { grado_id, quimestre_id } = req.params;
        const result = await pool.query(`
            SELECT pq.materia_id, m.nombre as materia_nombre, AVG(pq.promedio_final) as promedio_grado
            FROM promedios_quimestrales pq
            LEFT JOIN materias m ON pq.materia_id = m.id
            WHERE pq.matricula_id IN (SELECT id FROM matriculas WHERE grado_id = $1)
              AND pq.quimestre_id = $2
            GROUP BY pq.materia_id, m.nombre
            ORDER BY m.nombre
        `, [grado_id, quimestre_id]);
        
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching promedios por grado:', error);
        res.status(500).json({ message: 'Error al obtener promedios del grado' });
    }
});

module.exports = router;
