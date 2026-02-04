-- Tabla de usuarios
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

-- Tabla de administradores (extensión de usuarios)
CREATE TABLE IF NOT EXISTS administradores (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE,
    nombres VARCHAR(100) NOT NULL,
   apellidos VARCHAR(100) NOT NULL,
    cedula VARCHAR(20) UNIQUE,
    telefono VARCHAR(20)
);

-- Tabla de docentes (extensión de usuarios)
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

-- Tabla de secretarias (extensión de usuarios)
CREATE TABLE IF NOT EXISTS secretarias (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE,
    nombres VARCHAR(100) NOT NULL,
    apellidos VARCHAR(100) NOT NULL,
    cedula VARCHAR(20) UNIQUE,
    telefono VARCHAR(20)
);

-- Tabla de estudiantes (extensión de usuarios)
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

-- Índices
CREATE INDEX IF NOT EXISTS idx_usuarios_tipo ON usuarios(tipo_usuario);
CREATE INDEX IF NOT EXISTS idx_usuarios_username ON usuarios(username);
CREATE INDEX IF NOT EXISTS idx_estudiantes_cedula ON estudiantes(cedula);
CREATE INDEX IF NOT EXISTS idx_docentes_cedula ON docentes(cedula);

-- ============================================
-- USUARIOS DE PRUEBA (password: 123456)
-- ============================================

-- Admin
INSERT INTO usuarios (username, password, email, tipo_usuario) VALUES
('admin', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin@escuela.edu', 'admin')
ON CONFLICT (username) DO NOTHING;

INSERT INTO administradores (usuario_id, nombres, apellidos, cedula, telefono)
SELECT id, 'Juan', 'Pérez', '1234567890', '0991234567' FROM usuarios WHERE username = 'admin'
ON CONFLICT DO NOTHING;

-- Docente
INSERT INTO usuarios (username, password, email, tipo_usuario) VALUES
('docente1', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'maria@escuela.edu', 'docente')
ON CONFLICT (username) DO NOTHING;

INSERT INTO docentes (usuario_id, nombres, apellidos, cedula, telefono, especialidad, titulo)
SELECT id, 'María', 'García', '0987654321', '0999876543', 'Matemáticas', 'Licenciatura en Matemáticas' FROM usuarios WHERE username = 'docente1'
ON CONFLICT DO NOTHING;

-- Secretaria
INSERT INTO usuarios (username, password, email, tipo_usuario) VALUES
('secretaria1', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'ana@escuela.edu', 'secretaria')
ON CONFLICT (username) DO NOTHING;

INSERT INTO secretarias (usuario_id, nombres, apellidos, cedula, telefono)
SELECT id, 'Ana', 'López', '1122334455', '0995544332' FROM usuarios WHERE username = 'secretaria1'
ON CONFLICT DO NOTHING;

-- Estudiante
INSERT INTO usuarios (username, password, email, tipo_usuario) VALUES
('estudiante1', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'carlos@estudiante.edu', 'estudiante')
ON CONFLICT (username) DO NOTHING;

INSERT INTO estudiantes (usuario_id, nombres, apellidos, cedula, fecha_nacimiento, direccion, telefono, nombre_representante, telefono_representante)
SELECT id, 'Carlos', 'Muñoz', '5566778899', '2010-05-15', 'Calle Principal 123', '0991112222', 'Roberto Muñoz', '0993334444' FROM usuarios WHERE username = 'estudiante1'
ON CONFLICT DO NOTHING;
