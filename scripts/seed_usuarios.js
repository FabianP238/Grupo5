/**
 * Script para crear usuarios de prueba
 * Ejecutar: node scripts/seed_usuarios.js
 */

const bcrypt = require('bcrypt');
const pool = require('../src/config/database');

async function crearUsuariosPrueba() {
    try {
        console.log('🔄 Creando usuarios de prueba...');
        
        const saltRounds = 10;
        const password = 'password123'; // Contraseña para todos los usuarios de prueba
        
        // Hash de la contraseña
        const hashedPassword = await bcrypt.hash(password, saltRounds);
        
        // Verificar si ya existen usuarios y eliminarlos
        console.log('🗑️ Eliminando usuarios existentes...');
        await pool.query('DELETE FROM estudiantes');
        await pool.query('DELETE FROM secretarias');
        await pool.query('DELETE FROM docentes');
        await pool.query('DELETE FROM administradores');
        await pool.query('DELETE FROM usuarios');
        console.log('✅ Usuarios existentes eliminados');
        
        // Usuarios de prueba
        const usuarios = [
            {
                username: 'admin',
                password: hashedPassword,
                email: 'admin@school.edu',
                tipo_usuario: 'admin',
                nombres: 'Administrador',
                apellidos: 'Sistema',
                cedula: '0102030405',
                telefono: '0991234567'
            },
            {
                username: 'secretaria',
                password: hashedPassword,
                email: 'secretaria@school.edu',
                tipo_usuario: 'secretaria',
                nombres: 'María',
                apellidos: 'García',
                cedula: '0102030406',
                telefono: '0991234568'
            },
            {
                username: 'docente1',
                password: hashedPassword,
                email: 'docente1@school.edu',
                tipo_usuario: 'docente',
                nombres: 'Juan',
                apellidos: 'Pérez',
                cedula: '0102030407',
                telefono: '0991234569',
                especialidad: 'Matemáticas',
                titulo: 'Lic. en Matemáticas'
            },
            {
                username: 'docente2',
                password: hashedPassword,
                email: 'docente2@school.edu',
                tipo_usuario: 'docente',
                nombres: 'Ana',
                apellidos: 'López',
                cedula: '0102030408',
                telefono: '0991234570',
                especialidad: 'Lenguaje',
                titulo: 'Lic. en Lenguaje'
            },
            {
                username: 'estudiante1',
                password: hashedPassword,
                email: 'estudiante1@school.edu',
                tipo_usuario: 'estudiante',
                nombres: 'Carlos',
                apellidos: 'Rodríguez',
                cedula: '0102030409',
                fecha_nacimiento: '2010-05-15',
                direccion: 'Calle Principal 123',
                telefono: '0991234571',
                nombre_representante: 'Pedro Rodríguez',
                telefono_representante: '0991234572'
            },
            {
                username: 'estudiante2',
                password: hashedPassword,
                email: 'estudiante2@school.edu',
                tipo_usuario: 'estudiante',
                nombres: 'Laura',
                apellidos: 'Martínez',
                cedula: '0102030410',
                fecha_nacimiento: '2010-08-20',
                direccion: 'Avenida Central 456',
                telefono: '0991234573',
                nombre_representante: 'Ana Martínez',
                telefono_representante: '0991234574'
            }
        ];
        
        for (const usuario of usuarios) {
            // Insertar en tabla usuarios
            const userResult = await pool.query(
                `INSERT INTO usuarios (username, password, email, tipo_usuario, activo) 
                 VALUES ($1, $2, $3, $4, true) 
                 RETURNING id`,
                [usuario.username, usuario.password, usuario.email, usuario.tipo_usuario]
            );
            
            const usuarioId = userResult.rows[0].id;
            
            // Insertar en tabla correspondiente según tipo
            switch (usuario.tipo_usuario) {
                case 'admin':
                    await pool.query(
                        `INSERT INTO administradores (usuario_id, nombres, apellidos, cedula, telefono) 
                         VALUES ($1, $2, $3, $4, $5)`,
                        [usuarioId, usuario.nombres, usuario.apellidos, usuario.cedula, usuario.telefono]
                    );
                    console.log(`✅ Admin creado: ${usuario.username}`);
                    break;
                    
                case 'secretaria':
                    await pool.query(
                        `INSERT INTO secretarias (usuario_id, nombres, apellidos, cedula, telefono) 
                         VALUES ($1, $2, $3, $4, $5)`,
                        [usuarioId, usuario.nombres, usuario.apellidos, usuario.cedula, usuario.telefono]
                    );
                    console.log(`✅ Secretaria creada: ${usuario.username}`);
                    break;
                    
                case 'docente':
                    await pool.query(
                        `INSERT INTO docentes (usuario_id, nombres, apellidos, cedula, telefono, especialidad, titulo) 
                         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                        [usuarioId, usuario.nombres, usuario.apellidos, usuario.cedula, usuario.telefono, usuario.especialidad, usuario.titulo]
                    );
                    console.log(`✅ Docente creado: ${usuario.username}`);
                    break;
                    
                case 'estudiante':
                    await pool.query(
                        `INSERT INTO estudiantes (usuario_id, nombres, apellidos, cedula, fecha_nacimiento, direccion, telefono, nombre_representante, telefono_representante) 
                         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
                        [usuarioId, usuario.nombres, usuario.apellidos, usuario.cedula, usuario.fecha_nacimiento, usuario.direccion, usuario.telefono, usuario.nombre_representante, usuario.telefono_representante]
                    );
                    console.log(`✅ Estudiante creado: ${usuario.username}`);
                    break;
            }
        }
        
        console.log('\n🎉 Usuarios de prueba creados exitosamente!');
        console.log('\n📋 Credenciales de acceso:');
        console.log('   Admin: admin / password123');
        console.log('   Secretaria: secretaria / password123');
        console.log('   Docente 1: docente1 / password123');
        console.log('   Docente 2: docente2 / password123');
        console.log('   Estudiante 1: estudiante1 / password123');
        console.log('   Estudiante 2: estudiante2 / password123');
        
    } catch (error) {
        console.error('❌ Error creando usuarios:', error);
    } finally {
        await pool.end();
    }
}

crearUsuariosPrueba();
