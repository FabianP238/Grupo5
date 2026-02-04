const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');

const JWT_SECRET = process.env.JWT_SECRET || 'sga_secret_key_2024';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

// Login
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        
        // Find user
        const result = await pool.query(`
            SELECT u.*, 
                   CASE 
                        WHEN u.tipo_usuario = 'admin' THEN a.nombres || ' ' || a.apellidos
                        WHEN u.tipo_usuario = 'docente' THEN d.nombres || ' ' || d.apellidos
                        WHEN u.tipo_usuario = 'secretaria' THEN s.nombres || ' ' || s.apellidos
                        WHEN u.tipo_usuario = 'estudiante' THEN e.nombres || ' ' || e.apellidos
                   END as nombre_completo
            FROM usuarios u
            LEFT JOIN administradores a ON u.id = a.usuario_id AND u.tipo_usuario = 'admin'
            LEFT JOIN docentes d ON u.id = d.usuario_id AND u.tipo_usuario = 'docente'
            LEFT JOIN secretarias s ON u.id = s.usuario_id AND u.tipo_usuario = 'secretaria'
            LEFT JOIN estudiantes e ON u.id = e.usuario_id AND u.tipo_usuario = 'estudiante'
            WHERE u.username = $1 AND u.activo = true
        `, [username]);
        
        if (result.rows.length === 0) {
            return res.status(401).json({ message: 'Usuario no encontrado o inactivo' });
        }
        
        const user = result.rows[0];
        
        // Verify password
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ message: 'Contraseña incorrecta' });
        }
        
        // Generate JWT token
        const token = jwt.sign(
            {
                id: user.id,
                username: user.username,
                email: user.email,
                tipo_usuario: user.tipo_usuario,
                nombre_completo: user.nombre_completo
            },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRES_IN }
        );
        
        res.json({
            message: 'Login exitoso',
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                tipo_usuario: user.tipo_usuario,
                nombre_completo: user.nombre_completo
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Error en el servidor' });
    }
});

// Verify token and get current user
router.get('/me', async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ message: 'No autorizado' });
        }
        
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, JWT_SECRET);
        
        res.json({ user: decoded });
    } catch (error) {
        console.error('Auth check error:', error);
        res.status(401).json({ message: 'Token inválido o expirado' });
    }
});

// Logout (client-side token removal, but we can log it)
router.post('/logout', (req, res) => {
    res.json({ message: 'Sesión cerrada exitosamente' });
});

// Refresh token
router.post('/refresh', async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ message: 'No autorizado' });
        }
        
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, JWT_SECRET, { ignoreExpiration: true });
        
        // Generate new token
        const newToken = jwt.sign(
            {
                id: decoded.id,
                username: decoded.username,
                email: decoded.email,
                tipo_usuario: decoded.tipo_usuario,
                nombre_completo: decoded.nombre_completo
            },
            JWT_SECRET,
            { expiresIn: JWT_EXPIRES_IN }
        );
        
        res.json({ token: newToken });
    } catch (error) {
        console.error('Token refresh error:', error);
        res.status(401).json({ message: 'Error al renovar token' });
    }
});

module.exports = router;
module.exports.JWT_SECRET = JWT_SECRET;
