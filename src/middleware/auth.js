const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../routes/auth');

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'No autorizado. Token requerido.' });
    }
    
    const token = authHeader.split(' ')[1];
    
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ message: 'Token expirado. Por favor inicie sesión nuevamente.' });
        }
        return res.status(403).json({ message: 'Token inválido.' });
    }
};

// Middleware to check user roles
const authorize = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ message: 'No autorizado' });
        }
        
        if (!allowedRoles.includes(req.user.tipo_usuario)) {
            return res.status(403).json({ 
                message: 'Acceso prohibido. No tiene permisos para esta acción.',
                required: allowedRoles,
                current: req.user.tipo_usuario
            });
        }
        
        next();
    };
};

// Middleware for admin only
const adminOnly = authenticateToken && ((req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ message: 'No autorizado' });
    }
    
    if (req.user.tipo_usuario !== 'admin') {
        return res.status(403).json({ message: 'Solo administradores pueden acceder' });
    }
    
    next();
});

// Middleware for staff (admin, secretaria, docente)
const staffOnly = authenticateToken && ((req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ message: 'No autorizado' });
    }
    
    const staffRoles = ['admin', 'secretaria', 'docente'];
    if (!staffRoles.includes(req.user.tipo_usuario)) {
        return res.status(403).json({ message: 'Acceso prohibido para estudiantes' });
    }
    
    next();
});

module.exports = {
    authenticateToken,
    authorize,
    adminOnly,
    staffOnly
};
