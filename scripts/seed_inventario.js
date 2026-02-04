-- ============================================
-- EQUIPOS DE PRUEBA
-- ============================================

INSERT INTO equipos (codigo_inventario, nombre, descripcion, estado, ubicacion, fecha_adquisicion, valor) VALUES
('EQ-001', 'Computadora Dell OptiPlex', 'CPU Dell OptiPlex 7060, 16GB RAM, SSD 256GB', 'disponible', 'Laboratorio 1', '2023-01-15', 850.00),
('EQ-002', 'Computadora HP ProDesk', 'CPU HP ProDesk 400, 8GB RAM, SSD 512GB', 'disponible', 'Laboratorio 1', '2023-01-15', 750.00),
('EQ-003', 'Computadora Lenovo ThinkCentre', 'CPU Lenovo ThinkCentre M720, 16GB RAM', 'disponible', 'Laboratorio 2', '2023-02-20', 900.00),
('EQ-004', 'Proyector Epson PowerLite', 'Proyector EPSON XGA 3400 lumens', 'mantenimiento', 'Aula 101', '2022-06-10', 650.00),
('EQ-005', 'Proyector BenQ MW526', 'Proyector BenQ Full HD 3200 lumens', 'disponible', 'Aula 102', '2022-08-15', 580.00),
('EQ-006', 'Impresora HP LaserJet Pro', 'Impresora laser color M454dw', 'disponible', 'Secretaria', '2023-03-01', 420.00),
('EQ-007', 'Impresora Canon imageRUNNER', 'Impresora multifuncion laser', 'mantenimiento', 'Oficina Admin', '2021-11-20', 890.00),
('EQ-008', 'Router Cisco Meraki', 'Router Meraki MR46 Enterprise', 'disponible', 'Sala de Servidores', '2023-01-10', 1200.00),
('EQ-009', 'Switch TP-Link TL-SG1016', 'Switch de red 16 puertos Gigabit', 'disponible', 'Sala de Servidores', '2022-05-15', 180.00),
('EQ-010', 'Pizarra Digital Interactiva', 'Pizarra Smart Board 4275V', 'disponible', 'Aula 201', '2022-09-01', 2500.00),
('EQ-011', 'Tablet Samsung Galaxy Tab A', 'Tablet 10.1" 64GB WiFi', 'disponible', 'Biblioteca', '2023-04-20', 280.00),
('EQ-012', 'Computadora Mac mini', 'Apple Mac mini M2, 8GB RAM, 256GB SSD', 'disponible', 'Laboratorio 3', '2023-06-15', 750.00),
('EQ-013', 'Monitor LG 27"', 'Monitor LG 27UK850 4K IPS', 'baja', 'Bodega', '2020-03-10', 350.00),
('EQ-014', 'Bocinas JBL Flip 5', 'Bocina Bluetooth portatil', 'disponible', 'Aula de Musica', '2023-02-28', 120.00),
('EQ-015', 'Camara Web Logitech C920', 'Camara HD 1080p para videoconferencias', 'mantenimiento', 'Aula Virtual', '2022-12-05', 95.00);

-- ============================================
-- MANTENIMIENTOS DE PRUEBA
-- ============================================

INSERT INTO mantenimientos (equipo_id, tipo_mantenimiento, fecha_inicio, descripcion_problema, estado_mantenimiento, tecnico_responsable) VALUES
(4, 'preventivo', '2024-01-10', 'Limpieza de lente y cambio de foco', 'en_proceso', 'Juan Perez'),
(7, 'correctivo', '2024-01-05', 'Rodillo de alimentacion danado', 'pendiente', 'Carlos Gomez'),
(15, 'correctivo', '2024-01-08', 'Enfoque automatico no funciona', 'completado', 'Juan Perez');
