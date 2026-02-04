/**
 * Database Configuration - SGA System
 * Simple PostgreSQL connection with table creation
 */

require('dotenv').config();

const { Pool } = require('pg');

// 🔌 Conexión a PostgreSQL con variables de entorno
const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'sga_db',
  password: process.env.DB_PASSWORD || 'FJPRMPVR2023',
  port: process.env.DB_PORT || 5432,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Test de conexión
pool.on('connect', () => {
  console.log('✅ Conectado a PostgreSQL');
});

pool.on('error', (err) => {
  console.error('❌ Error en conexión PostgreSQL:', err.message);
});

// Query helper
const query = (text, params) => pool.query(text, params);

// Get client for transactions
const getClient = () => pool.connect();

// ============================================
// 🧱 CREAR TABLAS - Desde archivos SQL del proyecto
// ============================================

async function dropTablas() {
  try {
    console.log('🗑️ Eliminando tablas existentes...');
    
    // Eliminar en orden inverso para evitar errores de foreign keys
    await pool.query('DROP TABLE IF EXISTS recuperaciones CASCADE');
    await pool.query('DROP TABLE IF EXISTS promedios_quimestrales CASCADE');
    await pool.query('DROP TABLE IF EXISTS calificaciones CASCADE');
    await pool.query('DROP TABLE IF EXISTS configuracion_pesos CASCADE');
    await pool.query('DROP TABLE IF EXISTS actividades_formativas CASCADE');
    await pool.query('DROP TABLE IF EXISTS tipos_actividades CASCADE');
    await pool.query('DROP TABLE IF EXISTS quimestres CASCADE');
    await pool.query('DROP TABLE IF EXISTS matriculas CASCADE');
    await pool.query('DROP TABLE IF EXISTS asignaciones_docentes CASCADE');
    await pool.query('DROP TABLE IF EXISTS grado_materias CASCADE');
    await pool.query('DROP TABLE IF EXISTS materias CASCADE');
    await pool.query('DROP TABLE IF EXISTS grados CASCADE');
    await pool.query('DROP TABLE IF EXISTS periodos_academicos CASCADE');
    await pool.query('DROP TABLE IF EXISTS niveles_educativos CASCADE');
    await pool.query('DROP TABLE IF EXISTS mantenimientos CASCADE');
    await pool.query('DROP TABLE IF EXISTS equipos CASCADE');
    await pool.query('DROP TABLE IF EXISTS estudiantes CASCADE');
    await pool.query('DROP TABLE IF EXISTS secretarias CASCADE');
    await pool.query('DROP TABLE IF EXISTS docentes CASCADE');
    await pool.query('DROP TABLE IF EXISTS administradores CASCADE');
    await pool.query('DROP TABLE IF EXISTS usuarios CASCADE');
    
    console.log('✅ Tablas eliminadas');
    return true;
  } catch (error) {
    console.error('❌ Error al eliminar tablas:', error.message);
    throw error;
  }
}

async function recreateTablas() {
  await dropTablas();
  await crearTablas();
}

async function crearTablas() {
  try {
    console.log('🔄 Creando tablas desde archivos SQL...');
    console.log('🔄 Creando tablas desde archivos SQL...');

    // =====================================================
    // TABLAS DE USUARIOS (src/db/usuarios.sql)
    // =====================================================
    
    await pool.query(`
      CREATE TABLE IF NOT EXISTS usuarios (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        tipo_usuario VARCHAR(20) NOT NULL CHECK (tipo_usuario IN ('admin', 'docente', 'secretaria', 'estudiante')),
        activo BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Tabla: usuarios');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS administradores (
        id SERIAL PRIMARY KEY,
        usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE,
        nombres VARCHAR(100) NOT NULL,
        apellidos VARCHAR(100) NOT NULL,
        cedula VARCHAR(20) UNIQUE,
        telefono VARCHAR(20)
      );
    `);
    console.log('✅ Tabla: administradores');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS docentes (
        id SERIAL PRIMARY KEY,
        usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE,
        nombres VARCHAR(100) NOT NULL,
        apellidos VARCHAR(100) NOT NULL,
        cedula VARCHAR(20) UNIQUE,
        telefono VARCHAR(20),
        especialidad VARCHAR(100),
        titulo VARCHAR(100)
      );
    `);
    console.log('✅ Tabla: docentes');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS secretarias (
        id SERIAL PRIMARY KEY,
        usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE,
        nombres VARCHAR(100) NOT NULL,
        apellidos VARCHAR(100) NOT NULL,
        cedula VARCHAR(20) UNIQUE,
        telefono VARCHAR(20)
      );
    `);
    console.log('✅ Tabla: secretarias');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS estudiantes (
        id SERIAL PRIMARY KEY,
        usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE,
        nombres VARCHAR(100) NOT NULL,
        apellidos VARCHAR(100) NOT NULL,
        cedula VARCHAR(20) UNIQUE,
        fecha_nacimiento DATE,
        direccion TEXT,
        telefono VARCHAR(20),
        nombre_representante VARCHAR(200),
        telefono_representante VARCHAR(20)
      );
    `);
    console.log('✅ Tabla: estudiantes');

    // =====================================================
    // TABLAS DE INVENTARIO (src/db/schema.sql)
    // =====================================================
    
    await pool.query(`
      CREATE TABLE IF NOT EXISTS equipos (
        id SERIAL PRIMARY KEY,
        codigo_inventario VARCHAR(50) UNIQUE NOT NULL,
        nombre VARCHAR(100) NOT NULL,
        descripcion TEXT,
        estado VARCHAR(20) DEFAULT 'disponible' CHECK (estado IN ('disponible', 'mantenimiento', 'baja')),
        fecha_adquisicion DATE,
        valor DECIMAL(10, 2),
        ubicacion VARCHAR(100),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Tabla: equipos');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS mantenimientos (
        id SERIAL PRIMARY KEY,
        equipo_id INTEGER REFERENCES equipos(id) ON DELETE CASCADE,
        fecha_inicio DATE NOT NULL,
        fecha_fin DATE,
        tipo_mantenimiento VARCHAR(20) CHECK (tipo_mantenimiento IN ('preventivo', 'correctivo')),
        descripcion_problema TEXT,
        acciones_realizadas TEXT,
        costo DECIMAL(10, 2),
        tecnico_responsable VARCHAR(100),
        estado_mantenimiento VARCHAR(20) DEFAULT 'pendiente' CHECK (estado_mantenimiento IN ('pendiente', 'en_proceso', 'completado', 'cancelado')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Tabla: mantenimientos');

    // =====================================================
    // TABLAS ACADÉMICAS (src/db/schema_academico.sql)
    // =====================================================
    
    await pool.query(`
      CREATE TABLE IF NOT EXISTS niveles_educativos (
        id SERIAL PRIMARY KEY,
        nombre VARCHAR(100) NOT NULL,
        descripcion TEXT,
        orden INT DEFAULT 0,
        activo BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Tabla: niveles_educativos');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS periodos_academicos (
        id SERIAL PRIMARY KEY,
        nombre VARCHAR(100) NOT NULL,
        anio_escolar VARCHAR(20) NOT NULL,
        fecha_inicio DATE NOT NULL,
        fecha_fin DATE,
        activo BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(nombre, anio_escolar)
      );
    `);
    console.log('✅ Tabla: periodos_academicos');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS grados (
        id SERIAL PRIMARY KEY,
        nombre VARCHAR(50) NOT NULL,
        paralelo VARCHAR(10) NOT NULL,
        nivel_educativo_id INTEGER REFERENCES niveles_educativos(id),
        capacidad INT DEFAULT 30,
        activo BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(nombre, paralelo, nivel_educativo_id)
      );
    `);
    console.log('✅ Tabla: grados');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS materias (
        id SERIAL PRIMARY KEY,
        nombre VARCHAR(100) NOT NULL,
        codigo VARCHAR(20) UNIQUE,
        descripcion TEXT,
        horas_semanales INT DEFAULT 1,
        activo BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Tabla: materias');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS grado_materias (
        id SERIAL PRIMARY KEY,
        grado_id INTEGER REFERENCES grados(id) ON DELETE CASCADE,
        materia_id INTEGER REFERENCES materias(id) ON DELETE CASCADE,
        horas_asignadas INT DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(grado_id, materia_id)
      );
    `);
    console.log('✅ Tabla: grado_materias');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS asignaciones_docentes (
        id SERIAL PRIMARY KEY,
        periodo_academico_id INTEGER REFERENCES periodos_academicos(id) ON DELETE CASCADE,
        grado_id INTEGER REFERENCES grados(id) ON DELETE CASCADE,
        materia_id INTEGER REFERENCES materias(id) ON DELETE CASCADE,
        docente_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE,
        dia_semana VARCHAR(20),
        hora_inicio TIME,
        hora_fin TIME,
        aula VARCHAR(20),
        activo BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(periodo_academico_id, grado_id, materia_id, docente_id)
      );
    `);
    console.log('✅ Tabla: asignaciones_docentes');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS matriculas (
        id SERIAL PRIMARY KEY,
        estudiante_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE,
        periodo_academico_id INTEGER REFERENCES periodos_academicos(id) ON DELETE CASCADE,
        grado_id INTEGER REFERENCES grados(id) ON DELETE CASCADE,
        numero_matricula VARCHAR(20) UNIQUE,
        fecha_matricula DATE DEFAULT CURRENT_DATE,
        tipo_matricula VARCHAR(20) DEFAULT 'ordinaria' CHECK (tipo_matricula IN ('ordinaria', 'extraordinaria', 'repitente')),
        estado VARCHAR(20) DEFAULT 'activa' CHECK (estado IN ('activa', 'inactiva', 'retirada', 'finalizada')),
        observaciones TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Tabla: matriculas');

    // =====================================================
    // TABLAS DE CALIFICACIONES (src/db/schema_calificaciones.sql)
    // =====================================================
    
    await pool.query(`
      CREATE TABLE IF NOT EXISTS quimestres (
        id SERIAL PRIMARY KEY,
        nombre VARCHAR(50) NOT NULL,
        numero INT NOT NULL CHECK (numero BETWEEN 1 AND 3),
        ano_escolar VARCHAR(20) NOT NULL,
        fecha_inicio DATE NOT NULL,
        fecha_fin DATE NOT NULL,
        activo BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(numero, ano_escolar)
      );
    `);
    console.log('✅ Tabla: quimestres');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS tipos_actividades (
        id SERIAL PRIMARY KEY,
        nombre VARCHAR(50) NOT NULL,
        descripcion TEXT,
        ponderacion_default DECIMAL(5,2) DEFAULT 0,
        orden INT DEFAULT 0,
        activo BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Tabla: tipos_actividades');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS actividades_formativas (
        id SERIAL PRIMARY KEY,
        quimestre_id INTEGER REFERENCES quimestres(id) ON DELETE CASCADE,
        materia_id INTEGER REFERENCES materias(id) ON DELETE CASCADE,
        grado_id INTEGER REFERENCES grados(id) ON DELETE CASCADE,
        titulo VARCHAR(100) NOT NULL,
        descripcion TEXT,
        tipo_actividad VARCHAR(50) NOT NULL,
        fecha_asignacion DATE,
        fecha_entrega DATE,
        ponderacion DECIMAL(5,2) DEFAULT 10.00,
        activo BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Tabla: actividades_formativas');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS configuracion_pesos (
        id SERIAL PRIMARY KEY,
        materia_id INTEGER REFERENCES materias(id) ON DELETE CASCADE,
        grado_id INTEGER REFERENCES grados(id) ON DELETE CASCADE,
        quimestre_id INTEGER REFERENCES quimestres(id) ON DELETE CASCADE,
        peso_actividades_formativas DECIMAL(5,2) DEFAULT 70.00,
        peso_examen DECIMAL(5,2) DEFAULT 20.00,
        peso_proyecto DECIMAL(5,2) DEFAULT 10.00,
        creado_por INTEGER REFERENCES usuarios(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(materia_id, grado_id, quimestre_id)
      );
    `);
    console.log('✅ Tabla: configuracion_pesos');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS calificaciones (
        id SERIAL PRIMARY KEY,
        matricula_id INTEGER REFERENCES matriculas(id) ON DELETE CASCADE,
        actividad_id INTEGER REFERENCES actividades_formativas(id) ON DELETE CASCADE,
        calificacion DECIMAL(5,2) CHECK (calificacion >= 1 AND calificacion <= 10),
        observacion TEXT,
        fecha_calificacion DATE DEFAULT CURRENT_DATE,
        creado_por INTEGER REFERENCES usuarios(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(matricula_id, actividad_id)
      );
    `);
    console.log('✅ Tabla: calificaciones');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS promedios_quimestrales (
        id SERIAL PRIMARY KEY,
        matricula_id INTEGER REFERENCES matriculas(id) ON DELETE CASCADE,
        materia_id INTEGER REFERENCES materias(id) ON DELETE CASCADE,
        quimestre_id INTEGER REFERENCES quimestres(id) ON DELETE CASCADE,
        promedio_actividades DECIMAL(5,2),
        examen DECIMAL(5,2),
        proyecto DECIMAL(5,2),
        promedio_final DECIMAL(5,2),
        creado_por INTEGER REFERENCES usuarios(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(matricula_id, materia_id, quimestre_id)
      );
    `);
    console.log('✅ Tabla: promedios_quimestrales');

    await pool.query(`
      CREATE TABLE IF NOT EXISTS recuperaciones (
        id SERIAL PRIMARY KEY,
        promedio_quimestral_id INTEGER REFERENCES promedios_quimestrales(id) ON DELETE CASCADE,
        examen_recuperacion DECIMAL(5,2),
        nota_recuperacion DECIMAL(5,2),
        nota_final_recuperacion DECIMAL(5,2),
        activo BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);
    console.log('✅ Tabla: recuperaciones');

    // =====================================================
    // ÍNDICES
    // =====================================================
    
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_usuarios_tipo ON usuarios(tipo_usuario);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_usuarios_username ON usuarios(username);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_estudiantes_cedula ON estudiantes(cedula);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_docentes_cedula ON docentes(cedula);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_equipos_codigo ON equipos(codigo_inventario);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_equipos_estado ON equipos(estado);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_mantenimientos_equipo_id ON mantenimientos(equipo_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_mantenimientos_estado ON mantenimientos(estado_mantenimiento);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_periodos_activo ON periodos_academicos(activo);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_grados_nivel ON grados(nivel_educativo_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_grado_materias_grado ON grado_materias(grado_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_asignaciones_docentes ON asignaciones_docentes(periodo_academico_id, grado_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_matriculas_estudiante ON matriculas(estudiante_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_matriculas_periodo ON matriculas(periodo_academico_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_matriculas_grado ON matriculas(grado_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_actividades_quimestre ON actividades_formativas(quimestre_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_actividades_materia ON actividades_formativas(materia_id, grado_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_calificaciones_matricula ON calificaciones(matricula_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_calificaciones_actividad ON calificaciones(actividad_id);`);
    await pool.query(`CREATE INDEX IF NOT EXISTS idx_promedios_matricula ON promedios_quimestrales(matricula_id, materia_id, quimestre_id);`);

    console.log('\n🎉 ¡Todas las tablas creadas exitosamente!');
    return true;
  } catch (error) {
    console.error('❌ Error al crear tablas:', error.message);
    throw error;
  }
}

// ============================================
// EXPORTAR TABLAS COMO FUNCIONES
// ============================================

// Usuarios
const getUsuarios = () => pool.query('SELECT * FROM usuarios ORDER BY id');
const getUsuarioById = (id) => pool.query('SELECT * FROM usuarios WHERE id = $1', [id]);
const getUsuarioByUsername = (username) => pool.query('SELECT * FROM usuarios WHERE username = $1', [username]);
const createUsuario = async (data) => {
  const bcrypt = require('bcrypt');
  const saltRounds = 10;
  const hashedPassword = await bcrypt.hash(data.password, saltRounds);
  return pool.query(
    'INSERT INTO usuarios (username, password, email, tipo_usuario, activo) VALUES ($1, $2, $3, $4, $5) RETURNING *',
    [data.username, hashedPassword, data.email, data.tipo_usuario, data.activo !== false]
  );
};
const updateUsuario = (id, data) => pool.query(
  'UPDATE usuarios SET username=$1, email=$2, tipo_usuario=$3, activo=$4, updated_at=NOW() WHERE id=$5 RETURNING *',
  [data.username, data.email, data.tipo_usuario, data.activo, id]
);
const deleteUsuario = (id) => pool.query('DELETE FROM usuarios WHERE id = $1', [id]);

// Administradores
const getAdministradores = () => pool.query('SELECT * FROM administradores');
const getAdministradorById = (id) => pool.query('SELECT * FROM administradores WHERE id = $1', [id]);
const createAdministrador = (data) => pool.query(
  'INSERT INTO administradores (usuario_id, nombres, apellidos, cedula, telefono) VALUES ($1, $2, $3, $4, $5) RETURNING *',
  [data.usuario_id, data.nombres, data.apellidos, data.cedula, data.telefono]
);

// Docentes
const getDocentes = () => pool.query('SELECT * FROM docentes');
const getDocenteById = (id) => pool.query('SELECT * FROM docentes WHERE id = $1', [id]);
const createDocente = (data) => pool.query(
  'INSERT INTO docentes (usuario_id, nombres, apellidos, cedula, telefono, especialidad, titulo) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
  [data.usuario_id, data.nombres, data.apellidos, data.cedula, data.telefono, data.especialidad, data.titulo]
);

// Secretarias
const getSecretarias = () => pool.query('SELECT * FROM secretarias');
const getSecretariaById = (id) => pool.query('SELECT * FROM secretarias WHERE id = $1', [id]);
const createSecretaria = (data) => pool.query(
  'INSERT INTO secretarias (usuario_id, nombres, apellidos, cedula, telefono) VALUES ($1, $2, $3, $4, $5) RETURNING *',
  [data.usuario_id, data.nombres, data.apellidos, data.cedula, data.telefono]
);

// Estudiantes
const getEstudiantes = () => pool.query('SELECT * FROM estudiantes');
const getEstudianteById = (id) => pool.query('SELECT * FROM estudiantes WHERE id = $1', [id]);
const createEstudiante = (data) => pool.query(
  'INSERT INTO estudiantes (usuario_id, nombres, apellidos, cedula, fecha_nacimiento, direccion, telefono, nombre_representante, telefono_representante) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *',
  [data.usuario_id, data.nombres, data.apellidos, data.cedula, data.fecha_nacimiento, data.direccion, data.telefono, data.nombre_representante, data.telefono_representante]
);

// Equipos (Inventario)
const getEquipos = () => pool.query('SELECT * FROM equipos ORDER BY id');
const getEquipoById = (id) => pool.query('SELECT * FROM equipos WHERE id = $1', [id]);
const getEquipoByCodigo = (codigo) => pool.query('SELECT * FROM equipos WHERE codigo_inventario = $1', [codigo]);
const createEquipo = (data) => pool.query(
  'INSERT INTO equipos (codigo_inventario, nombre, descripcion, estado, fecha_adquisicion, valor, ubicacion) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
  [data.codigo_inventario, data.nombre, data.descripcion, data.estado, data.fecha_adquisicion, data.valor, data.ubicacion]
);
const updateEquipo = (id, data) => pool.query(
  'UPDATE equipos SET nombre=$1, descripcion=$2, estado=$3, ubicacion=$4 WHERE id=$5 RETURNING *',
  [data.nombre, data.descripcion, data.estado, data.ubicacion, id]
);
const deleteEquipo = (id) => pool.query('DELETE FROM equipos WHERE id = $1', [id]);

// Mantenimientos
const getMantenimientos = () => pool.query('SELECT * FROM mantenimientos ORDER BY id');
const getMantenimientoById = (id) => pool.query('SELECT * FROM mantenimientos WHERE id = $1', [id]);
const getMantenimientosByEquipo = (equipo_id) => pool.query('SELECT * FROM mantenimientos WHERE equipo_id = $1 ORDER BY fecha_inicio DESC', [equipo_id]);
const createMantenimiento = (data) => pool.query(
  'INSERT INTO mantenimientos (equipo_id, fecha_inicio, fecha_fin, tipo_mantenimiento, descripcion_problema, acciones_realizadas, costo, tecnico_responsable, estado_mantenimiento) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *',
  [data.equipo_id, data.fecha_inicio, data.fecha_fin, data.tipo_mantenimiento, data.descripcion_problema, data.acciones_realizadas, data.costo, data.tecnico_responsable, data.estado_mantenimiento || 'pendiente']
);

// Niveles Educativos
const getNivelesEducativos = () => pool.query('SELECT * FROM niveles_educativos ORDER BY orden');
const getNivelEducativoById = (id) => pool.query('SELECT * FROM niveles_educativos WHERE id = $1', [id]);
const createNivelEducativo = (data) => pool.query(
  'INSERT INTO niveles_educativos (nombre, descripcion, orden, activo) VALUES ($1, $2, $3, $4) RETURNING *',
  [data.nombre, data.descripcion, data.orden, data.activo !== false]
);

// Períodos Académicos
const getPeriodosAcademicos = () => pool.query('SELECT * FROM periodos_academicos ORDER BY anio_escolar DESC, nombre');
const getPeriodoAcademicoById = (id) => pool.query('SELECT * FROM periodos_academicos WHERE id = $1', [id]);
const getPeriodoAcademicoActivo = () => pool.query('SELECT * FROM periodos_academicos WHERE activo = TRUE LIMIT 1');
const createPeriodoAcademico = (data) => pool.query(
  'INSERT INTO periodos_academicos (nombre, anio_escolar, fecha_inicio, fecha_fin, activo) VALUES ($1, $2, $3, $4, $5) RETURNING *',
  [data.nombre, data.anio_escolar, data.fecha_inicio, data.fecha_fin, data.activo || false]
);
const updatePeriodoAcademico = (id, data) => pool.query(
  'UPDATE periodos_academicos SET nombre=$1, fecha_inicio=$2, fecha_fin=$3, activo=$4 WHERE id=$5 RETURNING *',
  [data.nombre, data.fecha_inicio, data.fecha_fin, data.activo, id]
);

// Grados
const getGrados = () => pool.query('SELECT * FROM grados ORDER BY nombre, paralelo');
const getGradoById = (id) => pool.query('SELECT * FROM grados WHERE id = $1', [id]);
const getGradosByNivel = (nivel_educativo_id) => pool.query('SELECT * FROM grados WHERE nivel_educativo_id = $1 ORDER BY nombre, paralelo', [nivel_educativo_id]);
const createGrado = (data) => pool.query(
  'INSERT INTO grados (nombre, paralelo, nivel_educativo_id, capacidad, activo) VALUES ($1, $2, $3, $4, $5) RETURNING *',
  [data.nombre, data.paralelo, data.nivel_educativo_id, data.capacidad || 30, data.activo !== false]
);
const updateGrado = (id, data) => pool.query(
  'UPDATE grados SET nombre=$1, paralelo=$2, capacidad=$3, activo=$4 WHERE id=$5 RETURNING *',
  [data.nombre, data.paralelo, data.capacidad, data.activo, id]
);
const deleteGrado = (id) => pool.query('DELETE FROM grados WHERE id = $1', [id]);

// Materias
const getMaterias = () => pool.query('SELECT * FROM materias ORDER BY nombre');
const getMateriaById = (id) => pool.query('SELECT * FROM materias WHERE id = $1', [id]);
const getMateriaByCodigo = (codigo) => pool.query('SELECT * FROM materias WHERE codigo = $1', [codigo]);
const createMateria = (data) => pool.query(
  'INSERT INTO materias (nombre, codigo, descripcion, horas_semanales, activo) VALUES ($1, $2, $3, $4, $5) RETURNING *',
  [data.nombre, data.codigo, data.descripcion, data.horas_semanales || 1, data.activo !== false]
);
const updateMateria = (id, data) => pool.query(
  'UPDATE materias SET nombre=$1, codigo=$2, descripcion=$3, horas_semanales=$4, activo=$5 WHERE id=$6 RETURNING *',
  [data.nombre, data.codigo, data.descripcion, data.horas_semanales, data.activo, id]
);
const deleteMateria = (id) => pool.query('DELETE FROM materias WHERE id = $1', [id]);

// Grado Materias
const getGradoMaterias = (grado_id) => pool.query('SELECT * FROM grado_materias WHERE grado_id = $1', [grado_id]);
const createGradoMateria = (data) => pool.query(
  'INSERT INTO grado_materias (grado_id, materia_id, horas_asignadas) VALUES ($1, $2, $3) RETURNING *',
  [data.grado_id, data.materia_id, data.horas_asignadas || 1]
);
const deleteGradoMateria = (grado_id, materia_id) => pool.query('DELETE FROM grado_materias WHERE grado_id = $1 AND materia_id = $2', [grado_id, materia_id]);

// Asignaciones Docentes
const getAsignacionesDocentes = () => pool.query('SELECT * FROM asignaciones_docentes ORDER BY id');
const getAsignacionDocenteById = (id) => pool.query('SELECT * FROM asignaciones_docentes WHERE id = $1', [id]);
const getAsignacionesByDocente = (docente_id) => pool.query('SELECT * FROM asignaciones_docentes WHERE docente_id = $1', [docente_id]);
const getAsignacionesByGrado = (grado_id) => pool.query('SELECT * FROM asignaciones_docentes WHERE grado_id = $1', [grado_id]);
const createAsignacionDocente = (data) => pool.query(
  'INSERT INTO asignaciones_docentes (periodo_academico_id, grado_id, materia_id, docente_id, dia_semana, hora_inicio, hora_fin, aula, activo) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *',
  [data.periodo_academico_id, data.grado_id, data.materia_id, data.docente_id, data.dia_semana, data.hora_inicio, data.hora_fin, data.aula, data.activo !== false]
);

// Matrículas
const getMatriculas = () => pool.query('SELECT * FROM matriculas ORDER BY created_at DESC');
const getMatriculaById = (id) => pool.query('SELECT * FROM matriculas WHERE id = $1', [id]);
const getMatriculasByEstudiante = (estudiante_id) => pool.query('SELECT * FROM matriculas WHERE estudiante_id = $1 ORDER BY created_at DESC', [estudiante_id]);
const getMatriculasByGrado = (grado_id) => pool.query('SELECT * FROM matriculas WHERE grado_id = $1', [grado_id]);
const getMatriculasByPeriodo = (periodo_academico_id) => pool.query('SELECT * FROM matriculas WHERE periodo_academico_id = $1', [periodo_academico_id]);
const createMatricula = (data) => pool.query(
  'INSERT INTO matriculas (estudiante_id, periodo_academico_id, grado_id, numero_matricula, tipo_matricula, estado, observaciones) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
  [data.estudiante_id, data.periodo_academico_id, data.grado_id, data.numero_matricula, data.tipo_matricula || 'ordinaria', data.estado || 'activa', data.observaciones]
);
const updateMatricula = (id, data) => pool.query(
  'UPDATE matriculas SET estado=$1, observaciones=$2 WHERE id=$3 RETURNING *',
  [data.estado, data.observaciones, id]
);
const deleteMatricula = (id) => pool.query('DELETE FROM matriculas WHERE id = $1', [id]);

// Quimestres
const getQuimestres = () => pool.query('SELECT * FROM quimestres ORDER BY ano_escolar DESC, numero');
const getQuimestreById = (id) => pool.query('SELECT * FROM quimestres WHERE id = $1', [id]);
const getQuimestresByAno = (ano_escolar) => pool.query('SELECT * FROM quimestres WHERE ano_escolar = $1 ORDER BY numero', [ano_escolar]);
const createQuimestre = (data) => pool.query(
  'INSERT INTO quimestres (nombre, numero, ano_escolar, fecha_inicio, fecha_fin, activo) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
  [data.nombre, data.numero, data.ano_escolar, data.fecha_inicio, data.fecha_fin, data.activo !== false]
);

// Tipos de Actividades
const getTiposActividades = () => pool.query('SELECT * FROM tipos_actividades ORDER BY orden');
const getTipoActividadById = (id) => pool.query('SELECT * FROM tipos_actividades WHERE id = $1', [id]);
const createTipoActividad = (data) => pool.query(
  'INSERT INTO tipos_actividades (nombre, descripcion, ponderacion_default, orden, activo) VALUES ($1, $2, $3, $4, $5) RETURNING *',
  [data.nombre, data.descripcion, data.ponderacion_default, data.orden, data.activo !== false]
);

// Actividades Formativas
const getActividadesFormativas = () => pool.query('SELECT * FROM actividades_formativas ORDER BY created_at DESC');
const getActividadFormativaById = (id) => pool.query('SELECT * FROM actividades_formativas WHERE id = $1', [id]);
const getActividadesByQuimestre = (quimestre_id) => pool.query('SELECT * FROM actividades_formativas WHERE quimestre_id = $1 ORDER BY fecha_asignacion DESC', [quimestre_id]);
const getActividadesByGrado = (grado_id) => pool.query('SELECT * FROM actividades_formativas WHERE grado_id = $1', [grado_id]);
const createActividadFormativa = (data) => pool.query(
  'INSERT INTO actividades_formativas (quimestre_id, materia_id, grado_id, titulo, descripcion, tipo_actividad, fecha_asignacion, fecha_entrega, ponderacion, activo) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *',
  [data.quimestre_id, data.materia_id, data.grado_id, data.titulo, data.descripcion, data.tipo_actividad, data.fecha_asignacion, data.fecha_entrega, data.ponderacion || 10, data.activo !== false]
);
const updateActividadFormativa = (id, data) => pool.query(
  'UPDATE actividades_formativas SET titulo=$1, descripcion=$2, ponderacion=$3 WHERE id=$4 RETURNING *',
  [data.titulo, data.descripcion, data.ponderacion, id]
);

// Configuración de Pesos
const getConfiguracionPesos = () => pool.query('SELECT * FROM configuracion_pesos ORDER BY id');
const getConfiguracionPesosById = (id) => pool.query('SELECT * FROM configuracion_pesos WHERE id = $1', [id]);
const createConfiguracionPesos = (data) => pool.query(
  'INSERT INTO configuracion_pesos (materia_id, grado_id, quimestre_id, peso_actividades_formativas, peso_examen, peso_proyecto, creado_por) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
  [data.materia_id, data.grado_id, data.quimestre_id, data.peso_actividades_formativas || 70, data.peso_examen || 20, data.peso_proyecto || 10, data.creado_por]
);

// Calificaciones
const getCalificaciones = () => pool.query('SELECT * FROM calificaciones ORDER BY created_at DESC');
const getCalificacionById = (id) => pool.query('SELECT * FROM calificaciones WHERE id = $1', [id]);
const getCalificacionesByMatricula = (matricula_id) => pool.query('SELECT * FROM calificaciones WHERE matricula_id = $1 ORDER BY created_at DESC', [matricula_id]);
const getCalificacionesByActividad = (actividad_id) => pool.query('SELECT * FROM calificaciones WHERE actividad_id = $1', [actividad_id]);
const createCalificacion = (data) => pool.query(
  'INSERT INTO calificaciones (matricula_id, actividad_id, calificacion, observacion, fecha_calificacion, creado_por) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
  [data.matricula_id, data.actividad_id, data.calificacion, data.observacion, data.fecha_calificacion || new Date(), data.creado_por]
);
const updateCalificacion = (id, data) => pool.query(
  'UPDATE calificaciones SET calificacion=$1, observacion=$2 WHERE id=$3 RETURNING *',
  [data.calificacion, data.observacion, id]
);
const deleteCalificacion = (id) => pool.query('DELETE FROM calificaciones WHERE id = $1', [id]);

// Promedios Quimestrales
const getPromediosQuimestrales = () => pool.query('SELECT * FROM promedios_quimestrales ORDER BY id');
const getPromedioQuimestralById = (id) => pool.query('SELECT * FROM promedios_quimestrales WHERE id = $1', [id]);
const getPromediosByMatricula = (matricula_id) => pool.query('SELECT * FROM promedios_quimestrales WHERE matricula_id = $1', [matricula_id]);
const createPromedioQuimestral = (data) => pool.query(
  'INSERT INTO promedios_quimestrales (matricula_id, materia_id, quimestre_id, promedio_actividades, examen, proyecto, promedio_final, creado_por) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *',
  [data.matricula_id, data.materia_id, data.quimestre_id, data.promedio_actividades, data.examen, data.proyecto, data.promedio_final, data.creado_por]
);
const updatePromedioQuimestral = (id, data) => pool.query(
  'UPDATE promedios_quimestrales SET promedio_final=$1 WHERE id=$2 RETURNING *',
  [data.promedio_final, id]
);

// Recuperaciones
const getRecuperaciones = () => pool.query('SELECT * FROM recuperaciones ORDER BY id');
const getRecuperacionById = (id) => pool.query('SELECT * FROM recuperaciones WHERE id = $1', [id]);
const getRecuperacionesByPromedio = (promedio_quimestral_id) => pool.query('SELECT * FROM recuperaciones WHERE promedio_quimestral_id = $1', [promedio_quimestral_id]);
const createRecuperacion = (data) => pool.query(
  'INSERT INTO recuperaciones (promedio_quimestral_id, examen_recuperacion, nota_recuperacion, nota_final_recuperacion, activo) VALUES ($1, $2, $3, $4, $5) RETURNING *',
  [data.promedio_quimestral_id, data.examen_recuperacion, data.nota_recuperacion, data.nota_final_recuperacion, data.activo !== false]
);

// Export all
module.exports = {
  pool,
  query,
  getClient,
  dropTablas,
  recreateTablas,
  crearTablas,
  
  // Usuarios
  getUsuarios,
  getUsuarioById,
  getUsuarioByUsername,
  createUsuario,
  updateUsuario,
  deleteUsuario,
  
  // Administradores
  getAdministradores,
  getAdministradorById,
  createAdministrador,
  
  // Docentes
  getDocentes,
  getDocenteById,
  createDocente,
  
  // Secretarias
  getSecretarias,
  getSecretariaById,
  createSecretaria,
  
  // Estudiantes
  getEstudiantes,
  getEstudianteById,
  createEstudiante,
  
  // Equipos (Inventario)
  getEquipos,
  getEquipoById,
  getEquipoByCodigo,
  createEquipo,
  updateEquipo,
  deleteEquipo,
  
  // Mantenimientos
  getMantenimientos,
  getMantenimientoById,
  getMantenimientosByEquipo,
  createMantenimiento,
  
  // Niveles Educativos
  getNivelesEducativos,
  getNivelEducativoById,
  createNivelEducativo,
  
  // Períodos Académicos
  getPeriodosAcademicos,
  getPeriodoAcademicoById,
  getPeriodoAcademicoActivo,
  createPeriodoAcademico,
  updatePeriodoAcademico,
  
  // Grados
  getGrados,
  getGradoById,
  getGradosByNivel,
  createGrado,
  updateGrado,
  deleteGrado,
  
  // Materias
  getMaterias,
  getMateriaById,
  getMateriaByCodigo,
  createMateria,
  updateMateria,
  deleteMateria,
  
  // Grado Materias
  getGradoMaterias,
  createGradoMateria,
  deleteGradoMateria,
  
  // Asignaciones Docentes
  getAsignacionesDocentes,
  getAsignacionDocenteById,
  getAsignacionesByDocente,
  getAsignacionesByGrado,
  createAsignacionDocente,
  
  // Matrículas
  getMatriculas,
  getMatriculaById,
  getMatriculasByEstudiante,
  getMatriculasByGrado,
  getMatriculasByPeriodo,
  createMatricula,
  updateMatricula,
  deleteMatricula,
  
  // Quimestres
  getQuimestres,
  getQuimestreById,
  getQuimestresByAno,
  createQuimestre,
  
  // Tipos de Actividades
  getTiposActividades,
  getTipoActividadById,
  createTipoActividad,
  
  // Actividades Formativas
  getActividadesFormativas,
  getActividadFormativaById,
  getActividadesByQuimestre,
  getActividadesByGrado,
  createActividadFormativa,
  updateActividadFormativa,
  
  // Configuración de Pesos
  getConfiguracionPesos,
  getConfiguracionPesosById,
  createConfiguracionPesos,
  
  // Calificaciones
  getCalificaciones,
  getCalificacionById,
  getCalificacionesByMatricula,
  getCalificacionesByActividad,
  createCalificacion,
  updateCalificacion,
  deleteCalificacion,
  
  // Promedios Quimestrales
  getPromediosQuimestrales,
  getPromedioQuimestralById,
  getPromediosByMatricula,
  createPromedioQuimestral,
  updatePromedioQuimestral,
  
  // Recuperaciones
  getRecuperaciones,
  getRecuperacionById,
  getRecuperacionesByPromedio,
  createRecuperacion
};
