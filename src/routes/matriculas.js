const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Get all enrollments
router.get('/', async (req, res) => {
    try {
        const { periodo_id, grado_id, estado } = req.query;
        let query = `
            SELECT m.*, 
                   u.username as estudiante_username, u.email as estudiante_email,
                   e.cedula as estudiante_cedula, e.nombres as estudiante_nombres, e.apellidos as estudiante_apellidos,
                   pa.nombre as periodo_nombre, pa.anio_escolar,
                   g.nombre as grado_nombre, g.paralelo,
                   ne.nombre as nivel_educativo
            FROM matriculas m
            LEFT JOIN usuarios u ON m.estudiante_id = u.id
            LEFT JOIN estudiantes e ON u.id = e.usuario_id
            LEFT JOIN periodos_academicos pa ON m.periodo_academico_id = pa.id
            LEFT JOIN grados g ON m.grado_id = g.id
            LEFT JOIN niveles_educativos ne ON g.nivel_educativo_id = ne.id
            WHERE 1=1
        `;
        
        const params = [];
        if (periodo_id) {
            params.push(periodo_id);
            query += ` AND m.periodo_academico_id = $${params.length}`;
        }
        if (grado_id) {
            params.push(grado_id);
            query += ` AND m.grado_id = $${params.length}`;
        }
        if (estado) {
            params.push(estado);
            query += ` AND m.estado = $${params.length}`;
        }
        
        query += ' ORDER BY m.fecha_matricula DESC, g.nombre, g.paralelo';
        
        const result = await db.query(query, params);
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching matriculas:', error);
        res.status(500).json({ message: 'Error al obtener matrículas' });
    }
});

// Get enrollment by ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await db.query(`
            SELECT m.*, 
                   u.username as estudiante_username, u.email as estudiante_email,
                   pa.nombre as periodo_nombre, pa.anio_escolar,
                   g.nombre as grado_nombre, g.paralelo,
                   ne.nombre as nivel_educativo
            FROM matriculas m
            LEFT JOIN usuarios u ON m.estudiante_id = u.id
            LEFT JOIN periodos_academicos pa ON m.periodo_academico_id = pa.id
            LEFT JOIN grados g ON m.grado_id = g.id
            LEFT JOIN niveles_educativos ne ON g.nivel_educativo_id = ne.id
            WHERE m.id = $1
        `, [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Matrícula no encontrada' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error fetching matricula:', error);
        res.status(500).json({ message: 'Error al obtener matrícula' });
    }
});

// Get enrollment by student and period
router.get('/estudiante/:estudiante_id/periodo/:periodo_id', async (req, res) => {
    try {
        const { estudiante_id, periodo_id } = req.params;
        const result = await db.query(`
            SELECT m.*, 
                   g.nombre as grado_nombre, g.paralelo,
                   ne.nombre as nivel_educativo
            FROM matriculas m
            LEFT JOIN grados g ON m.grado_id = g.id
            LEFT JOIN niveles_educativos ne ON g.nivel_educativo_id = ne.id
            WHERE m.estudiante_id = $1 AND m.periodo_academico_id = $2
        `, [estudiante_id, periodo_id]);
        
        res.json(result.rows[0] || null);
    } catch (error) {
        console.error('Error fetching matricula:', error);
        res.status(500).json({ message: 'Error al obtener matrícula' });
    }
});

// Create new enrollment
router.post('/', async (req, res) => {
    try {
        const { estudiante_id, periodo_academico_id, grado_id, tipo_matricula, observaciones } = req.body;
        
        // Generate enrollment number
        const periodoResult = await db.query('SELECT anio_escolar FROM periodos_academicos WHERE id = $1', [periodo_academico_id]);
        const gradoResult = await db.query('SELECT nombre, paralelo FROM grados WHERE id = $1', [grado_id]);
        
        const countResult = await db.query(
            'SELECT COUNT(*) as count FROM matriculas WHERE periodo_academico_id = $1 AND grado_id = $2',
            [periodo_academico_id, grado_id]
        );
        
        const count = parseInt(countResult.rows[0].count);
        const anio = periodoResult.rows[0].anio_escolar.substring(0, 4);
        const gradoCorto = gradoResult.rows[0].nombre.substring(0, 4);
        const numero_matricula = `${anio}-${gradoCorto}${gradoResult.rows[0].paralelo}-${String(count + 1).padStart(3, '0')}`;
        
        const result = await db.query(`
            INSERT INTO matriculas 
            (estudiante_id, periodo_academico_id, grado_id, numero_matricula, tipo_matricula, observaciones) 
            VALUES ($1, $2, $3, $4, $5, $6) 
            RETURNING *
        `, [estudiante_id, periodo_academico_id, grado_id, numero_matricula, tipo_matricula || 'ordinaria', observaciones]);
        
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating matricula:', error);
        
        if (error.code === '23505') {
            res.status(400).json({ message: 'El estudiante ya está matriculado en este período' });
        } else {
            res.status(500).json({ message: 'Error al crear matrícula' });
        }
    }
});

// Create matricula with new student (cedula, nombres, apellidos)
router.post('/crear-con-estudiante', async (req, res) => {
    const client = await db.getClient();
    try {
        const { periodo_academico_id, grado_id, tipo_matricula, observaciones, estudiante } = req.body;
        
        if (!estudiante || !estudiante.cedula || !estudiante.nombres || !estudiante.apellidos) {
            return res.status(400).json({ message: 'Datos del estudiante incompletos' });
        }
        
        await client.query('BEGIN');
        
        // Check if student with cedula already exists
        const existingStudent = await client.query(
            'SELECT id FROM estudiantes WHERE cedula = $1',
            [estudiante.cedula]
        );
        
        let estudiante_id;
        
        if (existingStudent.rows.length > 0) {
            // Student already exists, use existing id
            estudiante_id = existingStudent.rows[0].id;
        } else {
            // Create username from cedula
            const username = estudiante.cedula;
            
            // Create user first
            const userResult = await client.query(`
                INSERT INTO usuarios (username, password, email, tipo_usuario, activo)
                VALUES ($1, $2, $3, 'estudiante', true)
                RETURNING id
            `, [username, username + '@2024', username + '@est.edu']);
            
            const usuario_id = userResult.rows[0].id;
            
            // Create estudiante record
            const estudianteResult = await client.query(`
                INSERT INTO estudiantes (usuario_id, cedula, nombres, apellidos)
                VALUES ($1, $2, $3, $4)
                RETURNING id
            `, [usuario_id, estudiante.cedula.substring(0, 20), estudiante.nombres, estudiante.apellidos]);
            
            estudiante_id = estudianteResult.rows[0].id;
        }
        
        // Get grado info for matricula number
        const gradoResult = await client.query(
            'SELECT nombre, paralelo FROM grados WHERE id = $1',
            [grado_id]
        );
        
        const periodoResult = await client.query(
            'SELECT anio_escolar FROM periodos_academicos WHERE id = $1',
            [periodo_academico_id]
        );
        
        const countResult = await client.query(
            'SELECT COUNT(*) as count FROM matriculas WHERE periodo_academico_id = $1 AND grado_id = $2',
            [periodo_academico_id, grado_id]
        );
        
        const count = parseInt(countResult.rows[0].count);
        const anio = periodoResult.rows[0].anio_escolar.substring(0, 4);
        const gradoCorto = gradoResult.rows[0].nombre.substring(0, 4);
        const numero_matricula = `${anio}-${gradoCorto}${gradoResult.rows[0].paralelo}-${String(count + 1).padStart(3, '0')}`;
        
        // Create matricula
        const matriculaResult = await client.query(`
            INSERT INTO matriculas 
            (estudiante_id, periodo_academico_id, grado_id, numero_matricula, tipo_matricula, observaciones) 
            VALUES ($1, $2, $3, $4, $5, $6) 
            RETURNING *
        `, [estudiante_id, periodo_academico_id, grado_id, numero_matricula, tipo_matricula || 'ordinaria', observaciones]);
        
        await client.query('COMMIT');
        
        res.status(201).json(matriculaResult.rows[0]);
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error creating matricula with student:', error);
        
        if (error.code === '23505') {
            res.status(400).json({ message: 'El estudiante ya está matriculado en este período o ya existe un estudiante con esa cédula' });
        } else if (error.code === '23503') {
            res.status(400).json({ message: 'El período o grado no existe' });
        } else {
            res.status(500).json({ message: 'Error al crear matrícula: ' + error.message });
        }
    } finally {
        client.release();
    }
});

// Check or create student by cedula (for autocomplete)
router.post('/crear-estudiante-rapido', async (req, res) => {
    const client = await db.getClient();
    try {
        const { cedula, nombres, apellidos, email } = req.body;
        
        if (!cedula || !nombres || !apellidos) {
            return res.status(400).json({ message: 'Cédula, nombres y apellidos son requeridos' });
        }
        
        await client.query('BEGIN');
        
        // Check if student with cedula already exists
        const existingResult = await client.query(`
            SELECT u.id, u.username, e.nombres, e.apellidos, e.cedula
            FROM estudiantes e
            JOIN usuarios u ON e.usuario_id = u.id
            WHERE e.cedula = $1
        `, [cedula]);
        
        if (existingResult.rows.length > 0) {
            await client.query('ROLLBACK');
            return res.json({ 
                success: true, 
                exists: true,
                estudiante: existingResult.rows[0] 
            });
        }
        
        // Create new student
        const username = cedula;
        
        const userResult = await client.query(`
            INSERT INTO usuarios (username, password, email, tipo_usuario, activo)
            VALUES ($1, $2, $3, 'estudiante', true)
            RETURNING id
        `, [username, username + '@2024', username + '@est.edu']);
        
        const usuario_id = userResult.rows[0].id;
        
        const estudianteResult = await client.query(`
            INSERT INTO estudiantes (usuario_id, cedula, nombres, apellidos)
            VALUES ($1, $2, $3, $4)
            RETURNING id
        `, [usuario_id, cedula.substring(0, 20), nombres, apellidos]);
        
        await client.query('COMMIT');
        
        res.json({
            success: true,
            exists: false,
            estudiante: {
                id: estudianteResult.rows[0].id,
                username: username,
                cedula: cedula,
                nombres: nombres,
                apellidos: apellidos
            }
        });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Error creating student:', error);
        
        if (error.code === '23505') {
            res.status(400).json({ message: 'Ya existe un usuario con esa cédula' });
        } else {
            res.status(500).json({ message: 'Error al crear estudiante: ' + error.message });
        }
    } finally {
        client.release();
    }
});

// Update enrollment
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { periodo_academico_id, grado_id, tipo_matricula, estado, observaciones } = req.body;
        
        const result = await db.query(`
            UPDATE matriculas 
            SET periodo_academico_id = $1, grado_id = $2, tipo_matricula = $3, 
                estado = $4, observaciones = $5, updated_at = CURRENT_TIMESTAMP
            WHERE id = $6 
            RETURNING *
        `, [periodo_academico_id, grado_id, tipo_matricula, estado, observaciones, id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Matrícula no encontrada' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating matricula:', error);
        res.status(500).json({ message: 'Error al actualizar matrícula' });
    }
});

// Update enrollment status
router.patch('/:id/estado', async (req, res) => {
    try {
        const { id } = req.params;
        const { estado } = req.body;
        
        const result = await db.query(
            'UPDATE matriculas SET estado = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
            [estado, id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Matrícula no encontrada' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating estado:', error);
        res.status(500).json({ message: 'Error al actualizar estado de matrícula' });
    }
});

// Delete enrollment
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await db.query('DELETE FROM matriculas WHERE id = $1 RETURNING *', [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Matrícula no encontrada' });
        }
        
        res.json({ message: 'Matrícula eliminada correctamente' });
    } catch (error) {
        console.error('Error deleting matricula:', error);
        res.status(500).json({ message: 'Error al eliminar matrícula' });
    }
});

// Get students available for enrollment (active students not enrolled in the period)
router.get('/estudiantes/disponibles/:periodo_id', async (req, res) => {
    try {
        const { periodo_id } = req.params;
        
        const result = await db.query(`
            SELECT u.id, u.username, u.email, 
                   e.nombres, e.apellidos, e.cedula
            FROM usuarios u
            LEFT JOIN estudiantes e ON u.id = e.usuario_id
            WHERE u.tipo_usuario = 'estudiante' 
              AND u.activo = true
              AND u.id NOT IN (
                  SELECT estudiante_id FROM matriculas 
                  WHERE periodo_academico_id = $1 AND estado = 'activa'
              )
            ORDER BY e.apellidos, e.nombres
        `, [periodo_id]);
        
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching estudiantes disponibles:', error);
        res.status(500).json({ message: 'Error al obtener estudiantes disponibles' });
    }
});

// Get students count by grade
router.get('/contar/grado/:grado_id/periodo/:periodo_id', async (req, res) => {
    try {
        const { grado_id, periodo_id } = req.params;
        const result = await db.query(`
            SELECT COUNT(*) as total, 
                   COUNT(CASE WHEN estado = 'activa' THEN 1 END) as activas
            FROM matriculas 
            WHERE grado_id = $1 AND periodo_academico_id = $2
        `, [grado_id, periodo_id]);
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error counting matriculas:', error);
        res.status(500).json({ message: 'Error al contar matrículas' });
    }
});

module.exports = router;
