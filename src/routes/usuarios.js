const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Get all users
router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM usuarios ORDER BY id');
        res.json(result.rows);
    } catch (error) {
        console.error('Error fetching usuarios:', error);
        res.status(500).json({ message: 'Error al obtener usuarios' });
    }
});

// Get user by ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('SELECT * FROM usuarios WHERE id = $1', [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Usuario no encontrado' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error fetching usuario:', error);
        res.status(500).json({ message: 'Error al obtener usuario' });
    }
});

// Create new user
router.post('/', async (req, res) => {
    try {
        const { username, password, email, tipo_usuario, activo } = req.body;
        
        // Hash password
        const bcrypt = require('bcrypt');
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);
        
        const result = await pool.query(
            'INSERT INTO usuarios (username, password, email, tipo_usuario, activo) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [username, hashedPassword, email, tipo_usuario, activo || true]
        );
        
        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Error creating usuario:', error);
        
        if (error.code === '23505') {
            res.status(400).json({ message: 'El usuario o email ya existe' });
        } else {
            res.status(500).json({ message: 'Error al crear usuario' });
        }
    }
});

// Update user
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { username, email, tipo_usuario, activo, password } = req.body;
        
        let query, params;
        
        if (password) {
            const bcrypt = require('bcrypt');
            const saltRounds = 10;
            const hashedPassword = await bcrypt.hash(password, saltRounds);
            
            query = 'UPDATE usuarios SET username = $1, email = $2, tipo_usuario = $3, activo = $4, password = $5, updated_at = CURRENT_TIMESTAMP WHERE id = $6 RETURNING *';
            params = [username, email, tipo_usuario, activo, hashedPassword, id];
        } else {
            query = 'UPDATE usuarios SET username = $1, email = $2, tipo_usuario = $3, activo = $4, updated_at = CURRENT_TIMESTAMP WHERE id = $5 RETURNING *';
            params = [username, email, tipo_usuario, activo, id];
        }
        
        const result = await pool.query(query, params);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Usuario no encontrado' });
        }
        
        res.json(result.rows[0]);
    } catch (error) {
        console.error('Error updating usuario:', error);
        
        if (error.code === '23505') {
            res.status(400).json({ message: 'El usuario o email ya existe' });
        } else {
            res.status(500).json({ message: 'Error al actualizar usuario' });
        }
    }
});

// Delete user
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM usuarios WHERE id = $1 RETURNING *', [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Usuario no encontrado' });
        }
        
        res.json({ message: 'Usuario eliminado correctamente' });
    } catch (error) {
        console.error('Error deleting usuario:', error);
        res.status(500).json({ message: 'Error al eliminar usuario' });
    }
});

module.exports = router;
