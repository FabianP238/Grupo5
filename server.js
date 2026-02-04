require('dotenv').config();
const express = require('express');
const path = require('path');

// Import database configuration
const db = require('./src/config/database');

// Import routes
const authRoutes = require('./src/routes/auth');
const usuariosRoutes = require('./src/routes/usuarios');
const equiposRoutes = require('./src/routes/equipos');
const mantenimientosRoutes = require('./src/routes/mantenimientos');
const periodosRoutes = require('./src/routes/periodos');
const gradosRoutes = require('./src/routes/grados');
const materiasRoutes = require('./src/routes/materias');
const asignacionesRoutes = require('./src/routes/asignaciones');
const matriculasRoutes = require('./src/routes/matriculas');
const quimestresRoutes = require('./src/routes/quimestres');
const actividadesRoutes = require('./src/routes/actividades');
const calificacionesRoutes = require('./src/routes/calificaciones');
const configuracionesRoutes = require('./src/routes/configuraciones');
const promediosRoutes = require('./src/routes/promedios');
const estudianteRoutes = require('./src/routes/estudiante');

// Import middleware
const { authenticateToken, authorize } = require('./src/middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));
app.use('/js', express.static(path.join(__dirname, 'js')));

// Public API routes
app.use('/api/auth', authRoutes);

// Protected API routes
app.use('/api/usuarios', authenticateToken, authorize('admin'), usuariosRoutes);
app.use('/api/equipos', authenticateToken, authorize('admin', 'secretaria'), equiposRoutes);
app.use('/api/mantenimientos', authenticateToken, authorize('admin', 'secretaria'), mantenimientosRoutes);
app.use('/api/periodos', authenticateToken, authorize('admin', 'secretaria'), periodosRoutes);
app.use('/api/grados', authenticateToken, authorize('admin', 'secretaria'), gradosRoutes);
app.use('/api/materias', authenticateToken, authorize('admin', 'secretaria', 'docente'), materiasRoutes);
app.use('/api/asignaciones', authenticateToken, authorize('admin', 'secretaria', 'docente'), asignacionesRoutes);
app.use('/api/matriculas', authenticateToken, authorize('admin', 'secretaria'), matriculasRoutes);
app.use('/api/quimestres', authenticateToken, authorize('admin', 'secretaria', 'docente'), quimestresRoutes);
app.use('/api/actividades', authenticateToken, authorize('admin', 'secretaria', 'docente'), actividadesRoutes);
app.use('/api/calificaciones', authenticateToken, authorize('admin', 'secretaria', 'docente'), calificacionesRoutes);
app.use('/api/configuraciones', authenticateToken, authorize('admin', 'secretaria', 'docente'), configuracionesRoutes);
app.use('/api/promedios', authenticateToken, authorize('admin', 'secretaria', 'docente'), promediosRoutes);
app.use('/api/estudiante', authenticateToken, authorize('admin', 'estudiante'), estudianteRoutes);

// Protected static pages
app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public/admin.html'));
});

app.get('/secretaria', (req, res) => {
    res.sendFile(path.join(__dirname, 'public/secretaria.html'));
});

app.get('/docente', (req, res) => {
    res.sendFile(path.join(__dirname, 'public/docente.html'));
});

app.get('/inventario', (req, res) => {
    res.sendFile(path.join(__dirname, 'public/inventario.html'));
});

app.get('/estudiante', (req, res) => {
    res.sendFile(path.join(__dirname, 'public/estudiante.html'));
});

// Login page (root)
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public/index.html'));
});

// Export tables info endpoint
app.get('/api/tables', async (req, res) => {
    try {
        const tablesResult = await db.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public'
            ORDER BY table_name
        `);
        res.json({ tables: tablesResult.rows.map(r => r.table_name) });
    } catch (error) {
        console.error('Error fetching tables:', error);
        res.status(500).json({ message: 'Error al obtener tablas' });
    }
});

// Export table schema endpoint
app.get('/api/tables/:tableName', async (req, res) => {
    try {
        const { tableName } = req.params;
        
        // Get columns
        const columnsResult = await db.query(`
            SELECT column_name, data_type, is_nullable, column_default
            FROM information_schema.columns
            WHERE table_name = $1
            ORDER BY ordinal_position
        `, [tableName]);
        
        // Get primary key
        const pkResult = await db.query(`
            SELECT a.attname as column_name
            FROM pg_index i
            JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey)
            WHERE i.indrelid = $1::regclass AND i.indisprimary
        `, [tableName]);
        
        // Get foreign keys
        const fkResult = await db.query(`
            SELECT
                kcu.column_name,
                ccu.table_name AS foreign_table_name,
                ccu.column_name AS foreign_column_name
            FROM information_schema.table_constraints AS tc
            JOIN information_schema.key_column_usage AS kcu
                ON tc.constraint_name = kcu.constraint_name
            JOIN information_schema.constraint_column_usage AS ccu
                ON ccu.constraint_name = tc.constraint_name
            WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_name = $1
        `, [tableName]);
        
        res.json({
            table: tableName,
            columns: columnsResult.rows,
            primaryKey: pkResult.rows[0]?.column_name || null,
            foreignKeys: fkResult.rows
        });
    } catch (error) {
        console.error('Error fetching table schema:', error);
        res.status(500).json({ message: 'Error al obtener esquema de tabla' });
    }
});

// Export database info
app.get('/api/db-info', async (req, res) => {
    try {
        const dbInfo = {
            version: (await db.query('SELECT version()')).rows[0].version,
            currentDate: (await db.query('SELECT CURRENT_DATE')).rows[0].currentdate,
            currentTime: (await db.query('SELECT CURRENT_TIME')).rows[0].currenttime
        };
        res.json(dbInfo);
    } catch (error) {
        console.error('Error fetching DB info:', error);
        res.status(500).json({ message: 'Error al obtener información de la base de datos' });
    }
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ message: 'Error interno del servidor' });
});

// Start server
app.listen(PORT, () => {
    console.log(`\n╔═══════════════════════════════════════════════════════════╗`);
    console.log(`║                                                           ║`);
    console.log(`║   🚀 SERVIDOR INICIADO EXITOSAMENTE                     ║`);
    console.log(`║                                                           ║`);
    console.log(`║   📍 URL:     http://localhost:${PORT}                    ║`);
    console.log(`║   📦 Base:    ${process.env.DB_NAME || 'sga_db'}                           ║`);
    console.log(`║   🔧 Modo:    ${process.env.NODE_ENV || 'development'}                       ║`);
    console.log(`║                                                           ║`);
    console.log(`╚═══════════════════════════════════════════════════════════╝\n`);
});

// Export app for testing
module.exports = app;
