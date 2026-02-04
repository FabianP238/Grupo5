-- Tabla de equipos electrónicos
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

-- Tabla de mantenimientos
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

-- Índices para mejorar rendimiento
CREATE INDEX IF NOT EXISTS idx_equipos_codigo ON equipos(codigo_inventario);
CREATE INDEX IF NOT EXISTS idx_equipos_estado ON equipos(estado);
CREATE INDEX IF NOT EXISTS idx_mantenimientos_equipo_id ON mantenimientos(equipo_id);
CREATE INDEX IF NOT EXISTS idx_mantenimientos_estado ON mantenimientos(estado_mantenimiento);

-- ============================================
-- EQUIPO DE PRUEBA
-- ============================================

INSERT INTO equipos (codigo_inventario, nombre, descripcion, estado, ubicacion, fecha_adquisicion, valor) VALUES
('EQ-001', 'Computadora Dell OptiPlex', 'CPU Dell OptiPlex 7060, 16GB RAM, SSD 256GB', 'disponible', 'Laboratorio 1', '2023-01-15', 850.00)
ON CONFLICT (codigo_inventario) DO NOTHING;
