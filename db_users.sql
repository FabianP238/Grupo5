-- Usuarios de prueba (password: 123456 para todos)

-- Docente
INSERT INTO docentes (usuario_id, nombres, apellidos, cedula, telefono, especialidad, titulo) VALUES 
(2, 'María', 'García', '0987654321', '0999876543', 'Matemáticas', 'Licenciatura en Matemáticas');

-- Secretaria
INSERT INTO secretarias (usuario_id, nombres, apical, cedula, telefono) VALUES 
(3, 'Ana', 'López', '1122334455', '0995544332');

-- Estudiante
INSERT INTO estudiantes (usuario_id, nombres, apical, cedula, fecha_nacimiento, direccion, telefono, nombre_representante, telefono_representante) VALUES 
(4, 'Carlos', 'Muñoz', '5566778899', '2010-05-15', 'Calle Principal 123', '0991112222', 'Roberto Muñoz', '0993334444');
