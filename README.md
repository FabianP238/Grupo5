# Sistema de Gestión Académica (SGA)

Sistema web completo para la gestión académica de instituciones educativas, desarrollado con Node.js, Express y PostgreSQL.

![SGA](https://img.shields.io/badge/Node.js-18+-green)
![Express](https://img.shields.io/badge/Express-4.x-blue)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14+-blue)

---

## 🏗️ Arquitectura MVT/MVC del Sistema

### ¿Qué es la Arquitectura MVT/MVC?

La arquitectura **MVT (Model-View-Template)** o **MVC (Model-View-Controller)** es un patrón de diseño que separa la lógica de negocio de la presentación, facilitando el desarrollo, mantenimiento y escalabilidad de aplicaciones web.

### Componentes de la Arquitectura en SGA

```
┌─────────────────────────────────────────────────────────────┐
│                    ARQUITECTURA SGA                         │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐   │
│  │   VIEWS     │    │ CONTROLLERS │    │    MODELS    │   │
│  │  (Frontend) │◄──►│   (Routes)  │◄──►│  (Database)  │   │
│  └─────────────┘    └─────────────┘    └─────────────┘   │
│        │                   │                   │           │
│   public/           src/routes/          src/db/         │
│   index.html          api.js            schema.sql        │
│   admin.html       auth.js               usuarios.sql      │
│   secretaria.js    grados.js            schema_*.sql      │
│   docente.js       periodos.js                            │
│   ...              calificaciones.js                       │
│                    ...                                     │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │              PRESENTATION LAYER (HTML/CSS/JS)        │   │
│  │   public/*.html + js/*.js + CSS                     │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 1. MODEL (Modelos de Datos) - `src/db/`

Los modelos definen la estructura de datos y las relaciones entre entidades:

```sql
-- Ejemplo: Relación entre entidades académicas
niveles_educativos (1) ──────► grados (N)
                               │
                               ▼
                         grado_materias (N)
                               │
                               ▼
                              materias (1)
```

**Facilidades para IE:**
- **Esquema modular**: Cada área funcional tiene su propio archivo SQL
- **Integridad referencial**: Claves foreign keys garantizan consistencia
- **Extensibilidad**: Nuevas tablas sin modificar código existente

### 2. VIEW (Vistas/Frontend) - `public/`

Las vistas son la capa de presentación HTML/JavaScript:

```
public/
├── index.html        # Login unificado
├── admin.html        # PanelAdministración
├── secretaria.html   # Gestión Académica
├── docente.html      # Calificaciones
├── estudiante.html   # Portal Alumno
└── inventario.html  # Equipos
```

**Facilidades para IE:**
- **Interfaz por roles**: Cada usuario ve solo lo que necesita
- **Responsive design**: Funciona en cualquier dispositivo
- **Modales interactivos**: CRUD sin navegación compleja

### 3. CONTROLLER (Controladores/API) - `src/routes/` + `js/`

Los controladores manejan la lógica de negocio y las solicitudes:

```javascript
// Ejemplo: Endpoint RESTful para matrículas
router.post('/matriculas', async (req, res) => {
    // Validación → Lógica → Respuesta
    const { estudiante_id, periodo_id, grado_id } = req.body;
    const matricula = await crearMatricula(estudiante_id, periodo_id, grado_id);
    res.json({ success: true, data: matricula });
});
```

**Facilidades para IE:**
- **API RESTful**: Integración con otros sistemas
- **Middleware de autenticación**: Seguridad integrada
- **Validación centralizada**: Datos consistentes

---

## 📈 Escalabilidad y Adaptabilidad para Instituciones Educativas

### Características que Facilitan la Escalabilidad

| Característica | Beneficio para IE |
|---------------|-------------------|
| **Arquitectura modular** | Agregar nuevos módulos (biblioteca, comedor) sin afectar lo existente |
| **API RESTful** | Integración con aplicaciones móviles, portales externos |
| **Base de datos relacional** | Consultas complejas para reportes académicos |
| **Roles granulares** | Adaptación a diferentes estructuras organizacionales |
| **Código JavaScript/Node.js** | Gran comunidad y pool de desarrolladores disponible |
| **Frontend separado** | Actualizaciones de interfaz sin afectar lógica de negocio |

### Adaptabilidad a Diferentes IE

```mermaid
graph TD
    A[Institución Educativa] --> B[Colegio Pequeño]
    A --> C[Instituto Médio]
    A --> D[Universidad]
    
    B --> E[Configuración Básica]
    C --> F[Más períodos académicos]
    D --> G[Sistema de cupos complejo]
    
    E --> H[Mismos componentes, diferentes datos]
    F --> H
    G --> H
```

### Flexibilidad del Sistema

- **Configuración por períodos**: Cada IE define sus años escolares
- **Niveles educativos personalizables**: Inicial, Básica, Bachillerato, etc.
- **Pesos de evaluación configurables**: Cada materia puede tener diferentes ponderaciones
- **Reportes adaptables**: Consultas SQL para generar diferentes reportes

---

## 🔐 Autonomía Tecnológica para GESINFRA-WEB

### ¿Qué es la Autonomía Tecnológica?

La **autonomía tecnológica** significa que la institución tiene control total sobre su infraestructura digital sin depender de proveedores externos, servicios en la nube propietarios o licenciamiento costoso.

### Ventajas de la Elección de esta Plataforma

```
┌─────────────────────────────────────────────────────────────────┐
│              AUTONOMÍA TECNOLÓGICA                               │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ✅ CÓDIGO ABIERTO                                             │
│     • Node.js - Apache License 2.0                             │
│     • Express.js - MIT License                                 │
│     • PostgreSQL - PostgreSQL License                          │
│     • Sin costos de licenciamiento                             │
│                                                                 │
│  ✅ INFRAESTRUCTURA PROPIA                                     │
│     • Servidor local o VPS propio                              │
│     • Base de datos en tus servidores                          │
│     • Sin dependencia de AWS, Azure, GCP                       │
│     • Sin SaaS externo                                         │
│                                                                 │
│  ✅ MANTENIMIENTO AUTÓNOMO                                     │
│     • Modificaciones sin restricciones                          │
│     • Personalización completa                                 │
│     • Comunidades de soporte activas                          │
│     • Documentación extensiva                                   │
│                                                                 │
│  ✅ MIGRACIÓN SIN LOCK-IN                                      │
│     • Datos exportables en formato estándar                    │
│     • API documentada                                          │
│     • Código fuente disponible                                 │
│     • Cambios de proveedor sin pérdida de datos               │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### Comparación: Solución Propietaria vs. Esta Plataforma

| Aspecto | Solución Propietaria | Esta Plataforma |
|---------|---------------------|-----------------|
| **Costo de licenciamiento** | Alto (por usuario/año) | $0 |
| **Dependencia del proveedor** | Alta | Ninguna |
| **Personalización** | Limitada | Total |
| **Portabilidad de datos** | Difícil/exportación costosa | SQL estándar |
| **Actualizaciones** | Cuando el proveedor quiera | Cuando tú quieras |
| **Soporte** | Del proveedor | Comunidad + desarrollo propio |
| **A largo plazo** | Costos crecientes | Costos fijos (solo servidor) |

### Adecuación para GESINFRA-WEB

GESINFRA-WEB es un sistema de gestión de infraestructura web que requiere:

1. **Control total sobre datos institucionales** ✓
2. **Personalización según necesidades locales** ✓
3. **Integración con sistemas existentes** ✓
4. **Costo total de propiedad bajo** ✓
5. **Independencia de proveedores** ✓

### Recomendaciones para Maximizar la Autonomía

```
1. SERVIDOR PROPIO
   └── Linux + Nginx + Node.js + PostgreSQL

2. BACKUPS AUTOMÁTICOS
   └── pg_dump diario + almacenamiento externo

3. DOCUMENTACIÓN INTERNA
   └── Mantener registro de personalizaciones

4. CAPACITACIÓN INTERNA
   └── Personal técnico capaz de mantener el sistema

5. USO DE ESTÁNDARES
   └── APIs REST, SQL estándar, formatos abiertos
```

---

## 🚀 Características Principales

### Autenticación y Seguridad
- **JWT (JSON Web Tokens)** para sesiones seguras
- **bcrypt** para hashear contraseñas
- **Roles de usuario** con permisos granulares
- **Middleware** de autorización por endpoint

### Gestión Académica
- **Períodos académicos** - Años escolares con fechas
- **Niveles educativos** - Inicial, Básica, Bachillerato
- **Grados** - Cursos con paralelo (ej: Primero A)
- **Materias** - Asignaturas del currículo
- **Asignaciones** - Docentes a materias por grado

### Calificaciones
- **Actividades formativas** - Tareas, trabajos, pruebas
- **Quimestres** - División académica
- **Pesos configurables** - % de actividades, examen, proyecto
- **Promedios automáticos** - Cálculo por materia y quimestre
- **Recuperaciones** - Exams de mejora de nota

### Inventario
- **Equipos** - Gestión de activos tecnológicos
- **Estados** - Disponible, Mantenimiento, Baja
- **Mantenimientos** - Historial de reparaciones
- **Costos y técnicos** - Seguimiento de mantenimiento

---

## 📁 Estructura del Proyecto

```
fabi/
├── 📄 .env                    # Variables de entorno
├── 📄 .env.example            # Ejemplo de configuración
├── 📄 package.json           # Dependencias npm
├── 📄 server.js              # Servidor principal
├── 📄 README.md              # Documentación
│
├── 📂 public/                # Frontend HTML
│   ├── index.html           # Login
│   ├── admin.html           # Panel Admin + Inventario
│   ├── secretaria.html      # Secretaría
│   ├── docente.html         # Panel Docente
│   ├── estudiante.html      # Portal Estudiante
│   └── inventario.html      # Inventario (independiente)
│
├── 📂 js/                    # JavaScript frontend
│   ├── auth.js             # Autenticación (localStorage)
│   ├── admin.js            # Admin - Usuarios, Equipos, Mantenimientos
│   ├── secretaria.js       # Secretaría - Períodos, Grados, Materias, Matrículas
│   ├── docente.js          # Docente - Calificaciones, Actividades
│   ├── estudiante.js       # Estudiante - Ver notas
│   └── inventario.js       # Inventario standalone
│
├── 📂 src/
│   ├── 📂 config/
│   │   ├── database.js    # PostgreSQL connection
│   │   └── inventario.js  # Configuración inventario
│   │
│   ├── 📂 middleware/
│   │   └── auth.js       # JWT verify & roles
│   │
│   └── 📂 routes/         # API RESTful
│       ├── auth.js        # POST /login
│       ├── usuarios.js    # CRUD usuarios
│       ├── equipos.js     # CRUD equipos
│       ├── mantenimientos.js
│       ├── periodos.js    # CRUD períodos
│       ├── grados.js      # CRUD grados + niveles
│       ├── materias.js    # CRUD materias
│       ├── asignaciones.js # Asignar docentes
│       ├── matriculas.js  # Matrículas
│       ├── quimestres.js  # CRUD quimestres
│       ├── actividades.js # CRUD actividades
│       ├── calificaciones.js # CRUD calificaciones
│       ├── configuraciones.js # Pesos evaluación
│       ├── promedios.js   # Cálculo promedios
│       └── estudiante.js  # Info estudiante
│
├── 📂 src/db/              # Esquema DB
│   ├── schema.sql         # Equipos, mantenimientos
│   ├── usuarios.sql        # Usuarios, admin, docentes, secretarias, estudiantes
│   ├── schema_academico.sql # Períodos, grados, materias, matrículas
│   └── schema_calificaciones.sql # Calificaciones, quimestres
│
└── 📂 scripts/
    ├── export_db.js       # Exportar DB
    └── seed_usuarios.js   # Datos prueba
```

---

## 🛠️ Instalación

### Prerrequisitos

- **Node.js** v18 o superior
- **PostgreSQL** v14 o superior
- **npm** o **yarn**

### Pasos de Instalación

```bash
# 1. Clonar el proyecto
cd fabi

# 2. Instalar dependencias
npm install

# 3. Configurar variables de entorno
cp .env.example .env
# Editar .env con tus datos

# 4. Crear base de datos en PostgreSQL
psql -U postgres -c "CREATE DATABASE sga_db;"

# 5. Ejecutar scripts SQL (en orden)
psql -U postgres -d sga_db -f src/db/usuarios.sql
psql -U postgres -d sga_db -f src/db/schema.sql
psql -U postgres -d sga_db -f src/db/schema_academico.sql
psql -U postgres -d sga_db -f src/db/schema_calificaciones.sql

# 6. Iniciar servidor
npm run dev
```

### Configuración `.env`

```env
# Servidor
PORT=3000

# Base de datos
DB_HOST=localhost
DB_PORT=5432
DB_NAME=sga_db
DB_USER=postgres
DB_PASSWORD=tu_password

# JWT
JWT_SECRET=secreto_seguro_aqui_123456
```

---

## 👥 Roles de Usuario

| Rol | Descripción | Permisos |
|-----|-------------|----------|
| **Admin** | Administrador del sistema | Acceso total: usuarios, inventario, todo |
| **Secretaria** | Gestión académica | Períodos, grados, materias, matrículas |
| **Docente** | Profesor | Actividades, calificaciones, promedios |
| **Estudiante** | Alumno | Solo ver sus calificaciones |

---

## 📡 API Endpoints

### Autenticación
```
POST /api/auth/login     - Iniciar sesión
POST /api/auth/register  - Registrar usuario
GET  /api/auth/me       - Usuario actual
```

### Usuarios (Admin)
```
GET    /api/usuarios           - Listar todos
POST   /api/usuarios          - Crear
GET    /api/usuarios/:id      - Ver uno
PUT    /api/usuarios/:id      - Actualizar
DELETE /api/usuarios/:id      - Eliminar
```

### Inventario
```
GET    /api/equipos              - Listar equipos
POST   /api/equipos              - Crear equipo
PUT    /api/equipos/:id          - Editar
DELETE /api/equipos/:id          - Eliminar
GET    /api/equipos/estado/:estado - Filtrar por estado

GET    /api/mantenimientos           - Listar mantenimientos
POST   /api/mantenimientos          - Crear mantenimiento
GET    /api/mantenimientos/:id      - Ver detalles
PUT    /api/mantenimientos/:id     - Editar
DELETE /api/mantenimientos/:id     - Eliminar
```

### Períodos Académicos
```
GET    /api/periodos              - Listar
POST   /api/periodos              - Crear
GET    /api/periodos/activo       - Período activo
PUT    /api/periodos/:id          - Editar
DELETE /api/periodos/:id          - Eliminar
```

### Grados y Niveles
```
GET    /api/grados                    - Listar grados
GET    /api/grados/niveles            - Listar niveles
POST   /api/grados/niveles            - Crear nivel
PUT    /api/grados/niveles/:id        - Editar nivel
POST   /api/grados                    - Crear grado
PUT    /api/grados/:id                - Editar grado
DELETE /api/grados/:id                - Eliminar grado
```

### Materias
```
GET    /api/materias         - Listar
POST   /api/materias         - Crear
PUT    /api/materias/:id     - Editar
DELETE /api/materias/:id     - Eliminar
```

### Matrículas
```
GET    /api/matriculas                    - Listar
POST   /api/matriculas                    - Matricular estudiante
GET    /api/matriculas/estudiantes/:periodo_id - Estudiantes disponibles
PATCH  /api/matriculas/:id/estado        - Cambiar estado
DELETE /api/matriculas/:id                - Eliminar
```

### Asignaciones Docentes
```
GET    /api/asignaciones                         - Listar
POST   /api/asignaciones                         - Crear
GET    /api/asignaciones/docentes/disponibles    - Docentes sin asignar
DELETE /api/asignaciones/:id                    - Eliminar
```

### Quimestres
```
GET    /api/quimestres      - Listar
POST   /api/quimestres      - Crear
PUT    /api/quimestres/:id  - Editar
DELETE /api/quimestres/:id  - Eliminar
```

### Actividades
```
GET    /api/actividades                    - Listar
POST   /api/actividades                    - Crear
GET    /api/actividades/:id               - Ver
PUT    /api/actividades/:id               - Editar
DELETE /api/actividades/:id               - Eliminar
GET    /api/actividades/docente/:docente_id - Actividades del docente
```

### Calificaciones
```
GET    /api/calificaciones/tabla/:materia/:grado/:quimestre  - Tabla completa
POST   /api/calificaciones/bulk                                - Guardar múltiples
POST   /api/calificaciones/examen-proyecto                     - Guardar examen/proyecto
POST   /api/calificaciones/recuperacion                         - Recuperación
DELETE /api/calificaciones/:id                                  - Eliminar
```

### Configuración de Pesos
```
GET    /api/configuraciones/pesos/:materia/:grado/:quimestre  - Ver config
POST   /api/configuraciones/pesos                              - Crear/Editar
```

### Promedios
```
GET    /api/promedios/:matricula/:materia/:quimestre  - Promedio materia
GET    /api/promedios/anual/:matricula/:anio          - Promedio anual
```

### Estudiante
```
GET  /api/estudiante/:id/info              - Info del estudiante
GET  /api/estudiante/:id/calificaciones     - Sus calificaciones
GET  /api/estudiante/:id/promedios-finales  - Promedios finales
```

---

## 🔐 Usuarios de Prueba

| Usuario | Password | Rol |
|---------|----------|-----|
| admin | 123456 | Admin |
| docente1 | 123456 | Docente |
| secretaria1 | 123456 | Secretaria |
| estudiante1 | 123456 | Estudiante |

---

## 🧪 Scripts NPM

```bash
npm run dev          # Desarrollo con reload
npm start            # Producción
npm run seed         # Insertar datos prueba
npm run export       # Exportar base de datos
```

---

## 📊 Base de Datos

### Esquema Principal

```sql
-- Usuarios y roles
usuarios (id, username, password, email, tipo_usuario, activo)
administradores (usuario_id, nombres, apellidos, cedula, telefono)
docentes (usuario_id, nombres, apellidos, cedula, especialidad)
secretarias (usuario_id, nombres, apellidos, cedula)
estudiantes (usuario_id, nombres, apellido, cedula, fecha_nacimiento)

-- Académico
periodos_academicos (id, nombre, anio_escolar, fecha_inicio, fecha_fin, activo)
niveles_educativos (id, nombre, descripcion, orden)
grados (id, nombre, paralelo, nivel_educativo_id, capacidad)
materias (id, nombre, codigo, descripcion, horas_semanales)
grado_materias (grado_id, materia_id, horas_asignadas)
asignaciones_docentes (periodo, grado, materia, docente_id)
matriculas (estudiante_id, periodo_id, grado_id, numero_matricula, estado)

-- Calificaciones
quimestres (id, nombre, numero)
actividades_formativas (quimestre, materia_id, grado_id, titulo, tipo, ponderacion)
calificaciones (matricula_id, actividad_id, calificacion, observacion)
promedios_quimestrales (matricula_id, materia_id, quimestre, promedio_actividades, examen, proyecto, promedio_final)
recuperaciones (promedio_quimestral_id, examen_recuperacion, nota_final_recuperacion)

-- Inventario
equipos (id, codigo_inventario, nombre, estado, ubicacion)
mantenimientos (id, equipo_id, tipo, fecha_inicio, costo, estado_mantenimiento)
```

---

## 🎨 Interfaz

- **Diseño moderno** con gradientes y sombras
- **Responsive** - Funciona en móviles
- **Tablas interactivas** con búsqueda y filtros
- **Modales** para CRUD
- **Feedback visual** con alertas y estados
- **PDF** - Reportes de calificaciones

---

## 📝 Licencia

Este proyecto es de uso educativo y puede ser modificado y distribuido libremente.

---

## 👨‍💻 Autor

Desarrollado como proyecto de gestión académica escolar.
