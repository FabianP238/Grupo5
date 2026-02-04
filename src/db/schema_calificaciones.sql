-- ============================================
-- ESQUEMA DE CALIFICACIONES Y NOTAS
-- ============================================

-- ============================================
-- QUIMESTRES/PERÍODOS DE EVALUACIÓN
-- ============================================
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

-- ============================================
-- TIPOS DE ACTIVIDADES
-- ============================================
CREATE TABLE IF NOT EXISTS tipos_actividades (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL,
    descripcion TEXT,
    ponderacion_default DECIMAL(5,2) DEFAULT 0,
    orden INT DEFAULT 0,
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insertar tipos de actividades por defecto
INSERT INTO tipos_actividades (nombre, descripcion, ponderacion_default, orden) VALUES
('Tarea', 'Tareas y trabajos asignados', 10.00, 1),
('Taller', 'Talleres prácticos', 10.00, 2),
('Leccion', 'Lecciones orales o escritas', 10.00, 3),
('Participacion', 'Participación en clase', 10.00, 4),
('Proyecto', 'Proyectos de investigación', 10.00, 5),
('Examen', 'Evaluación escrita', 20.00, 6),
('Proyecto Final', 'Proyecto final del quimestre', 10.00, 7)
ON CONFLICT DO NOTHING;

-- ============================================
-- ACTIVIDADES FORMATIVAS CONFIGURABLES
-- ============================================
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

-- ============================================
-- CONFIGURACIÓN DE PESOS POR MATERIA Y QUIMESTRE
-- ============================================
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

-- ============================================
-- CALIFICACIONES DE ESTUDIANTES
-- ============================================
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

-- ============================================
-- PROMEDIOS POR ESTUDIANTE, MATERIA Y QUIMESTRE
-- ============================================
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

-- ============================================
-- TABLA DE RECUPERACIÓN
-- ============================================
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

-- ============================================
-- ÍNDICES
-- ============================================
CREATE INDEX IF NOT EXISTS idx_actividades_quimestre ON actividades_formativas(quimestre_id);
CREATE INDEX IF NOT EXISTS idx_actividades_materia ON actividades_formativas(materia_id, grado_id);
CREATE INDEX IF NOT EXISTS idx_calificaciones_matricula ON calificaciones(matricula_id);
CREATE INDEX IF NOT EXISTS idx_calificaciones_actividad ON calificaciones(actividad_id);
CREATE INDEX IF NOT EXISTS idx_promedios_matricula ON promedios_quimestrales(matricula_id, materia_id, quimestre_id);

-- ============================================
-- VISTAS
-- ============================================

-- Vista completa de calificaciones
CREATE OR REPLACE VIEW vista_calificaciones_completa AS
SELECT 
    c.id,
    c.calificacion,
    c.observacion,
    c.fecha_calificacion,
    af.titulo,
    af.descripcion,
    af.tipo_actividad,
    af.ponderacion,
    af.fecha_entrega,
    u.username AS estudiante_username,
    u.email AS estudiante_email,
    m.nombre AS materia_nombre,
    g.nombre AS grado_nombre,
    g.paralelo,
    q.nombre AS quimestre_nombre,
    q.numero AS quimestre_numero
FROM calificaciones c
LEFT JOIN actividades_formativas af ON c.actividad_id = af.id
LEFT JOIN matriculas mat ON c.matricula_id = mat.id
LEFT JOIN usuarios u ON mat.estudiante_id = u.id
LEFT JOIN materias m ON af.materia_id = m.id
LEFT JOIN grados g ON af.grado_id = g.id
LEFT JOIN quimestres q ON af.quimestre_id = q.id;

-- Vista de promedios finales
CREATE OR REPLACE VIEW vista_promedios_finales AS
SELECT 
    pq.id,
    u.username AS estudiante_username,
    u.email AS estudiante_email,
    m.nombre AS materia_nombre,
    g.nombre AS grado_nombre,
    g.paralelo,
    q.nombre AS quimestre_nombre,
    q.numero AS quimestre_numero,
    pq.promedio_actividades,
    pq.examen,
    pq.proyecto,
    pq.promedio_final,
    r.examen_recuperacion,
    r.nota_final_recuperacion,
    CASE 
        WHEN r.nota_final_recuperacion IS NOT NULL AND r.nota_final_recuperacion > pq.promedio_final 
        THEN r.nota_final_recuperacion 
        ELSE pq.promedio_final 
    END AS nota_mejorada
FROM promedios_quimestrales pq
LEFT JOIN usuarios u ON pq.matricula_id IN (SELECT id FROM matriculas WHERE estudiante_id = u.id)
LEFT JOIN materias m ON pq.materia_id = m.id
LEFT JOIN grados g ON pq.materia_id IN (SELECT id FROM actividades_formativas WHERE grado_id = g.id)
LEFT JOIN quimestres q ON pq.quimestre_id = q.id
LEFT JOIN recuperaciones r ON pq.id = r.promedio_quimestral_id;

-- ============================================
-- DATOS DE PRUEBA - QUIMESTRES
-- ============================================
INSERT INTO quimestres (nombre, numero, ano_escolar, fecha_inicio, fecha_fin) VALUES
('Primer Quimestre', 1, '2024-2025', '2024-09-01', '2024-12-15'),
('Segundo Quimestre', 2, '2024-2025', '2025-01-15', '2025-04-15'),
('Tercer Quimestre', 3, '2024-2025', '2025-04-16', '2025-07-15')
ON CONFLICT DO NOTHING;
