-- ============================================
-- ESQUEMA ACADÉMICO COMPLETO
-- ============================================

-- Tabla de niveles educativos
CREATE TABLE IF NOT EXISTS niveles_educativos (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    orden INT DEFAULT 0,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insertar niveles educativos por defecto
INSERT INTO niveles_educativos (nombre, descripcion, orden) VALUES
('Educación Inicial', 'Nivel inicial para niños de 3 a 5 años', 1),
('Educación General Básica', 'Educación básica de primero a décimo', 2),
('Bachillerato', 'Educación secundaria', 3)
ON CONFLICT DO NOTHING;

-- ============================================
-- PERÍODOS ACADÉMICOS
-- ============================================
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

-- ============================================
-- GRADOS/PARALELOS CON NIVEL EDUCATIVO
-- ============================================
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

-- ============================================
-- MATERIAS/ASIGNATURAS
-- ============================================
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

-- Insertar materias básicas
INSERT INTO materias (nombre, codigo, horas_semanales) VALUES
('Matemáticas', 'MAT', 5),
('Lengua y Literatura', 'LCL', 5),
('Ciencias Naturales', 'CNA', 3),
('Estudios Sociales', 'ESS', 3),
(' Inglés', 'ING', 2),
('Educación Física', 'EFIS', 2),
('Arte', 'ART', 1),
('Computación', 'COMP', 2)
ON CONFLICT DO NOTHING;

-- ============================================
-- ASIGNACIÓN DE MATERIAS A GRADOS
-- ============================================
CREATE TABLE IF NOT EXISTS grado_materias (
    id SERIAL PRIMARY KEY,
    grado_id INTEGER REFERENCES grados(id) ON DELETE CASCADE,
    materia_id INTEGER REFERENCES materias(id) ON DELETE CASCADE,
    horas_asignadas INT DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(grado_id, materia_id)
);

-- ============================================
-- ASIGNACIÓN DE DOCENTES A MATERIAS EN GRADOS
-- ============================================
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

-- ============================================
-- MATRÍCULAS DE ESTUDIANTES
-- ============================================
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

-- ============================================
-- ÍNDICES PARA MEJORAR RENDIMIENTO
-- ============================================
CREATE INDEX IF NOT EXISTS idx_periodos_activo ON periodos_academicos(activo);
CREATE INDEX IF NOT EXISTS idx_grados_nivel ON grados(nivel_educativo_id);
CREATE INDEX IF NOT EXISTS idx_grado_materias_grado ON grado_materias(grado_id);
CREATE INDEX IF NOT EXISTS idx_asignaciones_docentes ON asignaciones_docentes(periodo_academico_id, grado_id);
CREATE INDEX IF NOT EXISTS idx_matriculas_estudiante ON matriculas(estudiante_id);
CREATE INDEX IF NOT EXISTS idx_matriculas_periodo ON matriculas(periodo_academico_id);
CREATE INDEX IF NOT EXISTS idx_matriculas_grado ON matriculas(grado_id);

-- ============================================
-- VISTAS ÚTILES
-- ============================================

-- Vista para mostrar grados con nivel educativo
CREATE OR REPLACE VIEW vista_grados_completa AS
SELECT 
    g.id,
    g.nombre || ' - ' || g.paralelo AS nombre_grado,
    g.nombre,
    g.paralelo,
    g.capacidad,
    ne.nombre AS nivel_educativo,
    ne.id AS nivel_educativo_id,
    g.activo
FROM grados g
LEFT JOIN niveles_educativos ne ON g.nivel_educativo_id = ne.id;

-- Vista para mostrar información completa de matrículas
CREATE OR REPLACE VIEW vista_matriculas_completa AS
SELECT 
    m.id,
    m.numero_matricula,
    m.fecha_matricula,
    m.tipo_matricula,
    m.estado,
    u.username AS estudiante_username,
    u.email AS estudiante_email,
    pa.nombre AS periodo_nombre,
    pa.anio_escolar,
    vc.nombre_grado,
    vc.nivel_educativo
FROM matriculas m
LEFT JOIN usuarios u ON m.estudiante_id = u.id
LEFT JOIN periodos_academicos pa ON m.periodo_academico_id = pa.id
LEFT JOIN vista_grados_completa vc ON m.grado_id = vc.id;

-- ============================================
-- FUNCIONES ÚTILES
-- ============================================

-- Función para generar número de matrícula automáticamente
CREATE OR REPLACE FUNCTION generar_numero_matricula(periodo_id INTEGER, grado_id INTEGER)
RETURNS VARCHAR AS $$
DECLARE
    periodo RECORD;
    grado RECORD;
    count_matriculas INTEGER;
    numero VARCHAR(20);
BEGIN
    SELECT * INTO periodo FROM periodos_academicos WHERE id = periodo_id;
    SELECT * INTO grado FROM grados WHERE id = grado_id;
    
    SELECT COUNT(*) INTO count_matriculas 
    FROM matriculas 
    WHERE periodo_academico_id = periodo_id AND grado_id = grado_id;
    
    numero := REPLACE(periodo.anio_escolar, '-', '') || '-' || 
              grado.nombre || grado.paralelo || '-' || 
              LPAD((count_matriculas + 1)::TEXT, 3, '0');
    
    RETURN numero;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- DATOS DE PRUEBA
-- ============================================

-- Período académico activo
INSERT INTO periodos_academicos (nombre, anio_escolar, fecha_inicio, fecha_fin, activo) VALUES
('Período Lectivo 2024-2025', '2024-2025', '2024-09-01', '2025-07-15', TRUE)
ON CONFLICT DO NOTHING;

-- Grados de ejemplo
INSERT INTO grados (nombre, paralelo, nivel_educativo_id, capacidad) VALUES
('Primero', 'A', 2, 25),
('Primero', 'B', 2, 25),
('Segundo', 'A', 2, 25),
('Tercero', 'A', 2, 25),
('Séptimo', 'A', 2, 30),
('Octavo', 'A', 2, 30),
('Primero', 'A', 3, 25),
('Segundo', 'A', 3, 25)
ON CONFLICT DO NOTHING;

-- Obtener docente para asignaciones (debe existir un docente en usuarios)
-- Las asignaciones se crearán cuando haya docentes registrados
