// ============================================
// SECRETARÍA - JAVASCRIPT
// ============================================

const API_URL = '/api';

// Función helper para obtener headers con autenticación
function getAuthHeaders() {
    const token = localStorage.getItem('sga_token');
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
}

// Función helper para fetch con autenticación
async function fetchWithAuth(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            ...getAuthHeaders(),
            ...options.headers
        }
    });
    
    if (response.status === 401) {
        localStorage.removeItem('sga_token');
        localStorage.removeItem('sga_user');
        window.location.href = '/';
        throw new Error('Sesión expirada');
    }
    
    return response;
}

// ============================================
// INICIALIZACIÓN
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    cargarPeriodos();
    cargarNiveles();
    cargarGrados();
    cargarMaterias();
    cargarAsignaciones();
    cargarMatriculas();
    actualizarContadores();
});

// ============================================
// NAVEGACIÓN
// ============================================

function showSection(sectionId, event) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('active'));
    document.getElementById(sectionId).classList.add('active');
    if (event && event.target) {
        event.target.closest('.menu-item').classList.add('active');
    }
}

function switchTab(tabId, event) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    if (event && event.target) {
        event.target.classList.add('active');
    }
    document.getElementById(tabId).classList.add('active');
}

function cerrarModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

// ============================================
// CONTADORES
// ============================================

async function actualizarContadores() {
    try {
        // Total períodos
        const periodosRes = await fetchWithAuth(`${API_URL}/periodos`);
        const periodos = await periodosRes.json();
        document.getElementById('total-periodos').textContent = Array.isArray(periodos) ? periodos.length : 0;

        // Período activo
        const activoRes = await fetchWithAuth(`${API_URL}/periodos/activo`);
        const activo = await activoRes.json();
        document.getElementById('periodo-activo').textContent = activo ? 1 : 0;

        // Total grados
        const gradosRes = await fetchWithAuth(`${API_URL}/grados`);
        const grados = await gradosRes.json();
        document.getElementById('total-grados').textContent = Array.isArray(grados) ? grados.length : 0;

        // Matrículas activas
        const matriculasRes = await fetchWithAuth(`${API_URL}/matriculas?estado=activa`);
        const matriculas = await matriculasRes.json();
        document.getElementById('total-matriculas').textContent = Array.isArray(matriculas) ? matriculas.length : 0;
    } catch (error) {
        console.error('Error actualizando contadores:', error);
    }
}

// ============================================
// PERÍODOS ACADÉMICOS
// ============================================

async function cargarPeriodos() {
    try {
        const response = await fetchWithAuth(`${API_URL}/periodos`);
        const periodos = await response.json();
        renderPeriodos(Array.isArray(periodos) ? periodos : []);
        populateSelect('filtro-periodo-asignacion', Array.isArray(periodos) ? periodos : [], 'Seleccionar período...');
        populateSelect('filtro-periodo-matricula', Array.isArray(periodos) ? periodos : [], 'Todos los períodos...');
        populateSelect('matricula-periodo', Array.isArray(periodos) ? periodos.filter(p => p.activo) : [], 'Seleccionar período...');
    } catch (error) {
        console.error('Error cargando períodos:', error);
    }
}

function renderPeriodos(periodos) {
    const tbody = document.getElementById('periodos-table-body');
    tbody.innerHTML = '';

    periodos.forEach(periodo => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${periodo.id}</td>
            <td>${periodo.nombre}</td>
            <td>${periodo.anio_escolar}</td>
            <td>${formatDate(periodo.fecha_inicio)}</td>
            <td>${formatDate(periodo.fecha_fin)}</td>
            <td>
                <span class="badge ${periodo.activo ? 'badge-activo' : 'badge-inactivo'}">
                    ${periodo.activo ? 'Activo' : 'Inactivo'}
                </span>
            </td>
            <td>
                <button class="btn" onclick="verPeriodo(${periodo.id})" title="Ver Detalles">Ver</button>
                <button class="btn ${periodo.activo ? 'btn-eliminar' : ''}" onclick="toggleActivoPeriodo(${periodo.id}, ${periodo.activo})" title="${periodo.activo ? 'Desactivar' : 'Activar'}">
                    ${periodo.activo ? 'Desactivar' : 'Activar'}
                </button>
                <button class="btn" onclick="editarPeriodo(${periodo.id})">Editar</button>
                <button class="btn btn-eliminar" onclick="eliminarPeriodo(${periodo.id})">Eliminar</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function abrirModalPeriodo(periodo = null) {
    document.getElementById('modal-periodo-title').textContent = periodo ? 'Editar Período' : 'Nuevo Período Académico';
    document.getElementById('form-periodo').reset();
    document.getElementById('form-periodo').dataset.action = periodo ? 'update' : 'create';
    
    if (periodo) {
        document.getElementById('periodo-id').value = periodo.id;
        document.getElementById('periodo-nombre').value = periodo.nombre;
        document.getElementById('periodo-anio').value = periodo.anio_escolar;
        document.getElementById('periodo-inicio').value = periodo.fecha_inicio;
        document.getElementById('periodo-fin').value = periodo.fecha_fin || '';
        document.getElementById('periodo-activo').checked = periodo.activo;
    }
    
    document.getElementById('modal-periodo').style.display = 'block';
}

async function editarPeriodo(id) {
    try {
        const response = await fetchWithAuth(`${API_URL}/periodos/${id}`);
        const periodo = await response.json();
        abrirModalPeriodo(periodo);
    } catch (error) {
        console.error('Error cargando período:', error);
    }
}

async function guardarPeriodo(e) {
    e.preventDefault();
    
    const action = document.getElementById('form-periodo').dataset.action;
    const periodoData = {
        nombre: document.getElementById('periodo-nombre').value,
        anio_escolar: document.getElementById('periodo-anio').value,
        fecha_inicio: document.getElementById('periodo-inicio').value,
        fecha_fin: document.getElementById('periodo-fin').value || null,
        activo: document.getElementById('periodo-activo').checked
    };
    
    try {
        let response;
        if (action === 'create') {
            response = await fetchWithAuth(`${API_URL}/periodos`, {
                method: 'POST',
                body: JSON.stringify(periodoData)
            });
        } else {
            response = await fetchWithAuth(`${API_URL}/periodos/${document.getElementById('periodo-id').value}`, {
                method: 'PUT',
                body: JSON.stringify(periodoData)
            });
        }
        
        if (response.ok) {
            cerrarModal('modal-periodo');
            cargarPeriodos();
            actualizarContadores();
        } else {
            const error = await response.json();
            alert(error.message || 'Error al guardar período');
        }
    } catch (error) {
        console.error('Error guardando período:', error);
    }
}

async function eliminarPeriodo(id) {
    if (confirm('¿Estás seguro de eliminar este período?')) {
        try {
            await fetchWithAuth(`${API_URL}/periodos/${id}`, { method: 'DELETE' });
            cargarPeriodos();
            actualizarContadores();
        } catch (error) {
            console.error('Error eliminando período:', error);
        }
    }
}

async function toggleActivoPeriodo(id, activo) {
    const action = activo ? 'desactivar' : 'activar';
    if (confirm(`¿Estás seguro de ${action} este período?`)) {
        try {
            // Primero obtener los datos actuales del período
            const response = await fetchWithAuth(`${API_URL}/periodos/${id}`);
            const periodo = await response.json();
            
            console.log('Datos del período:', periodo);
            
            // Actualizar con todos los datos
            const updateData = {
                nombre: periodo.nombre,
                anio_escolar: periodo.anio_escolar,
                fecha_inicio: periodo.fecha_inicio ? periodo.fecha_inicio.split('T')[0] : null,
                fecha_fin: periodo.fecha_fin ? periodo.fecha_fin.split('T')[0] : null,
                activo: !activo
            };
            
            console.log('Datos a enviar:', updateData);
            
            const updateResponse = await fetchWithAuth(`${API_URL}/periodos/${id}`, {
                method: 'PUT',
                body: JSON.stringify(updateData)
            });
            
            if (updateResponse.ok) {
                cargarPeriodos();
                actualizarContadores();
            } else {
                const error = await updateResponse.json();
                alert(error.message || 'Error al cambiar estado del período');
            }
        } catch (error) {
            console.error('Error cambiando estado del período:', error);
            alert('Error al conectar con el servidor');
        }
    }
}

async function verPeriodo(id) {
    try {
        const response = await fetchWithAuth(`${API_URL}/periodos/${id}`);
        const periodo = await response.json();
        
        document.getElementById('modal-ver-periodo-title').textContent = `Período: ${periodo.nombre} (${periodo.anio_escolar})`;
        
        // Cargar grados del período
        const gradosRes = await fetchWithAuth(`${API_URL}/matriculas?periodo_id=${id}`);
        const gradosData = await gradosRes.json();
        
        // Obtener grados únicos
        const gradosMap = new Map();
        if (Array.isArray(gradosData)) {
            gradosData.forEach(m => {
                if (!gradosMap.has(m.grado_id)) {
                    gradosMap.set(m.grado_id, {
                        id: m.grado_id,
                        nombre: m.grado_nombre,
                        paralelo: m.paralelo,
                        nivel: m.nivel_educativo,
                        estudiantes: []
                    });
                }
            });
        }
        
        // Renderizar grados
        renderGradosPeriodo(periodo, Array.from(gradosMap.values()));
        
        // Cargar asignaciones del período
        const asignacionesRes = await fetchWithAuth(`${API_URL}/asignaciones?periodo_id=${id}`);
        const asignaciones = await asignacionesRes.json();
        renderAsignacionesPeriodo(asignaciones || []);
        
        document.getElementById('modal-ver-periodo').style.display = 'block';
    } catch (error) {
        console.error('Error cargando período:', error);
        alert('Error al cargar los detalles del período');
    }
}

function renderGradosPeriodo(periodo, grados) {
    const tbody = document.getElementById('ver-periodo-grados-body');
    tbody.innerHTML = '';
    
    if (grados.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">No hay grados con matrículas en este período</td></tr>';
        return;
    }
    
    grados.forEach(grado => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${grado.nombre} - ${grado.paralelo}</td>
            <td>${grado.nivel || '-'}</td>
            <td>0</td>
            <td>
                <button class="btn" onclick="verGradoPeriodo(${periodo.id}, ${grado.id})">Ver Detalle</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function renderAsignacionesPeriodo(asignaciones) {
    const tbody = document.getElementById('ver-periodo-asignaciones-body');
    tbody.innerHTML = '';
    
    if (asignaciones.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No hay asignaciones de docentes en este período</td></tr>';
        return;
    }
    
    asignaciones.forEach(asignacion => {
        const row = document.createElement('tr');
        const docenteNombre = asignacion.docente_apellidos 
            ? `${asignacion.docente_apellidos} ${asignacion.docente_nombres}`
            : asignacion.docente_username || '-';
        row.innerHTML = `
            <td>${asignacion.grado_nombre} - ${asignacion.paralelo}</td>
            <td>${asignacion.materia_nombre}</td>
            <td>${docenteNombre}</td>
            <td>${asignacion.dia_semana || '-'}</td>
            <td>${asignacion.hora_inicio || '-'}</td>
            <td>${asignacion.aula || '-'}</td>
        `;
        tbody.appendChild(row);
    });
}

function verGradoPeriodo(periodoId, gradoId) {
    // Función para ver detalles específicos de un grado en un período
    alert('Funcionalidad de ver grado período en desarrollo');
}

// ============================================
// NIVELES EDUCATIVOS
// ============================================

async function cargarNiveles() {
    try {
        const response = await fetchWithAuth(`${API_URL}/grados/niveles`);
        const niveles = await response.json();
        renderNiveles(Array.isArray(niveles) ? niveles : []);
    } catch (error) {
        console.error('Error cargando niveles:', error);
    }
}

function renderNiveles(niveles) {
    const tbody = document.getElementById('niveles-table-body');
    tbody.innerHTML = '';

    niveles.forEach(nivel => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${nivel.id}</td>
            <td>${nivel.nombre}</td>
            <td>${nivel.descripcion || '-'}</td>
            <td>${nivel.orden}</td>
            <td>
                <span class="badge ${nivel.activo ? 'badge-activo' : 'badge-inactivo'}">
                    ${nivel.activo ? 'Activo' : 'Inactivo'}
                </span>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function abrirModalNivel(nivel = null) {
    document.getElementById('modal-nivel-title').textContent = nivel ? 'Editar Nivel' : 'Nuevo Nivel Educativo';
    document.getElementById('form-nivel').reset();
    
    if (nivel) {
        document.getElementById('nivel-id').value = nivel.id;
        document.getElementById('nivel-nombre').value = nivel.nombre;
        document.getElementById('nivel-descripcion').value = nivel.descripcion || '';
        document.getElementById('nivel-orden').value = nivel.orden;
    }
    
    document.getElementById('modal-nivel').style.display = 'block';
}

async function guardarNivel(e) {
    e.preventDefault();
    
    const nivelData = {
        nombre: document.getElementById('nivel-nombre').value,
        descripcion: document.getElementById('nivel-descripcion').value,
        orden: parseInt(document.getElementById('nivel-orden').value) || 0
    };
    
    try {
        const response = await fetchWithAuth(`${API_URL}/grados/niveles`, {
            method: 'POST',
            body: JSON.stringify(nivelData)
        });
        
        if (response.ok) {
            cerrarModal('modal-nivel');
            cargarNiveles();
            // Recargar niveles en el modal de grados
            const nivelesRes = await fetchWithAuth(`${API_URL}/grados/niveles`);
            const niveles = await nivelesRes.json();
            populateSelect('grado-nivel', Array.isArray(niveles) ? niveles : [], 'Seleccionar nivel...');
            alert('Nivel educativo creado exitosamente');
        } else {
            const error = await response.json();
            alert(error.message || 'Error al crear nivel educativo');
        }
    } catch (error) {
        console.error('Error guardando nivel:', error);
    }
}

// ============================================
// GRADOS
// ============================================

async function cargarGrados() {
    try {
        const response = await fetchWithAuth(`${API_URL}/grados`);
        const grados = await response.json();
        renderGrados(Array.isArray(grados) ? grados : []);
        populateSelect('select-grado-materias', Array.isArray(grados) ? grados : [], 'Seleccionar grado...');
        populateSelect('filtro-grado-asignacion', Array.isArray(grados) ? grados : [], 'Todos los grados...');
        populateSelect('filtro-grado-matricula', Array.isArray(grados) ? grados : [], 'Todos los grados...');
        populateSelect('matricula-grado', Array.isArray(grados) ? grados : [], 'Seleccionar grado...');
        
        // Cargar niveles para el modal de grados
        const nivelesRes = await fetchWithAuth(`${API_URL}/grados/niveles`);
        const niveles = await nivelesRes.json();
        populateSelect('grado-nivel', Array.isArray(niveles) ? niveles : [], 'Seleccionar nivel...');
    } catch (error) {
        console.error('Error cargando grados:', error);
    }
}

function renderGrados(grados) {
    const tbody = document.getElementById('grados-table-body');
    tbody.innerHTML = '';

    grados.forEach(grado => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${grado.id}</td>
            <td>${grado.nombre}</td>
            <td>${grado.paralelo}</td>
            <td>${grado.nivel_educativo || '-'}</td>
            <td>${grado.capacidad}</td>
            <td>
                <span class="badge ${grado.activo ? 'badge-activo' : 'badge-inactivo'}">
                    ${grado.activo ? 'Activo' : 'Inactivo'}
                </span>
            </td>
            <td>
                <button class="btn" onclick="editarGrado(${grado.id})">Editar</button>
                <button class="btn btn-eliminar" onclick="eliminarGrado(${grado.id})">Eliminar</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function abrirModalGrado(grado = null) {
    document.getElementById('modal-grado-title').textContent = grado ? 'Editar Grado' : 'Nuevo Grado';
    document.getElementById('form-grado').reset();
    document.getElementById('form-grado').dataset.action = grado ? 'update' : 'create';
    
    if (grado) {
        document.getElementById('grado-id').value = grado.id;
        document.getElementById('grado-nombre').value = grado.nombre;
        document.getElementById('grado-paralelo').value = grado.paralelo;
        // El nivel se cargará cuando se abra el modal
    }
    
    document.getElementById('modal-grado').style.display = 'block';
}

async function editarGrado(id) {
    try {
        const response = await fetchWithAuth(`${API_URL}/grados/${id}`);
        const grado = await response.json();
        abrirModalGrado(grado);
    } catch (error) {
        console.error('Error cargando grado:', error);
    }
}

async function guardarGrado(e) {
    e.preventDefault();
    
    const action = document.getElementById('form-grado').dataset.action;
    const gradoData = {
        nombre: document.getElementById('grado-nombre').value,
        paralelo: document.getElementById('grado-paralelo').value,
        nivel_educativo_id: parseInt(document.getElementById('grado-nivel').value),
        capacidad: parseInt(document.getElementById('grado-capacidad').value),
        activo: true
    };
    
    try {
        let response;
        if (action === 'create') {
            response = await fetchWithAuth(`${API_URL}/grados`, {
                method: 'POST',
                body: JSON.stringify(gradoData)
            });
        } else {
            response = await fetchWithAuth(`${API_URL}/grados/${document.getElementById('grado-id').value}`, {
                method: 'PUT',
                body: JSON.stringify(gradoData)
            });
        }
        
        if (response.ok) {
            cerrarModal('modal-grado');
            cargarGrados();
            actualizarContadores();
        } else {
            const error = await response.json();
            alert(error.message || 'Error al guardar grado');
        }
    } catch (error) {
        console.error('Error guardando grado:', error);
    }
}

async function eliminarGrado(id) {
    if (confirm('¿Estás seguro de eliminar este grado?')) {
        try {
            await fetchWithAuth(`${API_URL}/grados/${id}`, { method: 'DELETE' });
            cargarGrados();
            actualizarContadores();
        } catch (error) {
            console.error('Error eliminando grado:', error);
        }
    }
}

// ============================================
// MATERIAS
// ============================================

async function cargarMaterias() {
    try {
        const response = await fetchWithAuth(`${API_URL}/materias`);
        const materias = await response.json();
        renderMaterias(Array.isArray(materias) ? materias : []);
        populateSelect('agregar-materia-select', Array.isArray(materias) ? materias : [], 'Seleccionar materia...');
        populateSelect('asignacion-materia', Array.isArray(materias) ? materias : [], 'Seleccionar materia...');
    } catch (error) {
        console.error('Error cargando materias:', error);
    }
}

function renderMaterias(materias) {
    const tbody = document.getElementById('materias-table-body');
    tbody.innerHTML = '';

    materias.forEach(materia => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${materia.id}</td>
            <td>${materia.nombre}</td>
            <td>${materia.codigo}</td>
            <td>${materia.descripcion || '-'}</td>
            <td>${materia.horas_semanales}</td>
            <td>
                <span class="badge ${materia.activo ? 'badge-activo' : 'badge-inactivo'}">
                    ${materia.activo ? 'Activo' : 'Inactivo'}
                </span>
            </td>
            <td>
                <button class="btn" onclick="editarMateria(${materia.id})">Editar</button>
                <button class="btn btn-eliminar" onclick="eliminarMateria(${materia.id})">Eliminar</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function abrirModalMateria(materia = null) {
    document.getElementById('modal-materia-title').textContent = materia ? 'Editar Materia' : 'Nueva Materia';
    document.getElementById('form-materia').reset();
    document.getElementById('form-materia').dataset.action = materia ? 'update' : 'create';
    
    if (materia) {
        document.getElementById('materia-id').value = materia.id;
        document.getElementById('materia-nombre').value = materia.nombre;
        document.getElementById('materia-codigo').value = materia.codigo;
        document.getElementById('materia-descripcion').value = materia.descripcion || '';
        document.getElementById('materia-horas').value = materia.horas_semanales;
    }
    
    document.getElementById('modal-materia').style.display = 'block';
}

async function editarMateria(id) {
    try {
        const response = await fetchWithAuth(`${API_URL}/materias/${id}`);
        const materia = await response.json();
        abrirModalMateria(materia);
    } catch (error) {
        console.error('Error cargando materia:', error);
    }
}

async function guardarMateria(e) {
    e.preventDefault();
    
    const action = document.getElementById('form-materia').dataset.action;
    const materiaData = {
        nombre: document.getElementById('materia-nombre').value,
        codigo: document.getElementById('materia-codigo').value,
        descripcion: document.getElementById('materia-descripcion').value,
        horas_semanales: parseInt(document.getElementById('materia-horas').value),
        activo: true
    };
    
    try {
        let response;
        if (action === 'create') {
            response = await fetchWithAuth(`${API_URL}/materias`, {
                method: 'POST',
                body: JSON.stringify(materiaData)
            });
        } else {
            response = await fetchWithAuth(`${API_URL}/materias/${document.getElementById('materia-id').value}`, {
                method: 'PUT',
                body: JSON.stringify(materiaData)
            });
        }
        
        if (response.ok) {
            cerrarModal('modal-materia');
            cargarMaterias();
        } else {
            const error = await response.json();
            alert(error.message || 'Error al guardar materia');
        }
    } catch (error) {
        console.error('Error guardando materia:', error);
    }
}

async function eliminarMateria(id) {
    if (confirm('¿Estás seguro de eliminar esta materia?')) {
        try {
            await fetchWithAuth(`${API_URL}/materias/${id}`, { method: 'DELETE' });
            cargarMaterias();
        } catch (error) {
            console.error('Error eliminando materia:', error);
        }
    }
}

// ============================================
// MATERIAS POR GRADO
// ============================================

async function cargarMateriasGrado() {
    const gradoId = document.getElementById('select-grado-materias').value;
    const tbody = document.getElementById('grado-materias-body');
    tbody.innerHTML = '';

    if (!gradoId) return;

    try {
        const response = await fetchWithAuth(`${API_URL}/grados/${gradoId}/materias`);
        const materias = await response.json();
        const materiasArray = Array.isArray(materias) ? materias : [];

        if (materiasArray.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">No hay materias asignadas a este grado</td></tr>';
            return;
        }

        materiasArray.forEach(materia => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${materia.nombre}</td>
                <td>${materia.codigo}</td>
                <td>${materia.horas_semanales}</td>
                <td>${materia.horas_asignadas || '-'}</td>
                <td>
                    <button class="btn btn-eliminar" onclick="quitarMateriaGrado(${gradoId}, ${materia.id})">Quitar</button>
                </td>
            `;
            tbody.appendChild(row);
        });
    } catch (error) {
        console.error('Error cargando materias del grado:', error);
    }
}

function abrirModalAgregarMateria() {
    const gradoId = document.getElementById('select-grado-materias').value;
    if (!gradoId) {
        alert('Primero selecciona un grado');
        return;
    }
    
    document.getElementById('agregar-materia-grado-id').value = gradoId;
    document.getElementById('form-agregar-materia').reset();
    document.getElementById('modal-agregar-materia').style.display = 'block';
}

async function agregarMateriaGrado(e) {
    e.preventDefault();
    
    const gradoId = document.getElementById('agregar-materia-grado-id').value;
    const materiaId = document.getElementById('agregar-materia-select').value;
    const horas = document.getElementById('agregar-materia-horas').value;
    
    try {
        const response = await fetchWithAuth(`${API_URL}/grados/${gradoId}/materias`, {
            method: 'POST',
            body: JSON.stringify({ materia_id: parseInt(materiaId), horas_asignadas: parseInt(horas) })
        });
        
        if (response.ok) {
            cerrarModal('modal-agregar-materia');
            cargarMateriasGrado();
        } else {
            const error = await response.json();
            alert(error.message || 'Error al agregar materia');
        }
    } catch (error) {
        console.error('Error agregando materia:', error);
    }
}

async function quitarMateriaGrado(gradoId, materiaId) {
    if (confirm('¿Estás seguro de quitar esta materia del grado?')) {
        try {
            await fetchWithAuth(`${API_URL}/grados/${gradoId}/materias/${materiaId}`, { method: 'DELETE' });
            cargarMateriasGrado();
        } catch (error) {
            console.error('Error quitando materia:', error);
        }
    }
}

// ============================================
// ASIGNACIONES DE DOCENTES
// ============================================

async function cargarAsignaciones() {
    const periodoId = document.getElementById('filtro-periodo-asignacion').value;
    const gradoId = document.getElementById('filtro-grado-asignacion').value;
    
    let url = `${API_URL}/asignaciones?`;
    if (periodoId) url += `periodo_id=${periodoId}&`;
    if (gradoId) url += `grado_id=${gradoId}`;
    
    try {
        const response = await fetchWithAuth(url);
        const asignaciones = await response.json();
        renderAsignaciones(Array.isArray(asignaciones) ? asignaciones : []);
    } catch (error) {
        console.error('Error cargando asignaciones:', error);
    }
}

function renderAsignaciones(asignaciones) {
    const tbody = document.getElementById('asignaciones-table-body');
    tbody.innerHTML = '';

    if (asignaciones.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" style="text-align: center;">No hay asignaciones registradas</td></tr>';
        return;
    }

    asignaciones.forEach(asignacion => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${asignacion.periodo_nombre}<br><small>${asignacion.anio_escolar}</small></td>
            <td>${asignacion.grado_nombre} - ${asignacion.paralelo}</td>
            <td>${asignacion.materia_nombre}</td>
            <td>${asignacion.docente_username || '-'}</td>
            <td>${asignacion.dia_semana || '-'}</td>
            <td>${asignacion.hora_inicio ? asignacion.hora_inicio.substring(0, 5) + ' - ' + asignacion.hora_fin?.substring(0, 5) : '-'}</td>
            <td>${asignacion.aula || '-'}</td>
            <td>
                <span class="badge ${asignacion.activo ? 'badge-activo' : 'badge-inactivo'}">
                    ${asignacion.activo ? 'Activo' : 'Inactivo'}
                </span>
            </td>
            <td>
                <button class="btn btn-eliminar" onclick="eliminarAsignacion(${asignacion.id})">Eliminar</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

async function abrirModalAsignacion() {
    document.getElementById('form-asignacion').reset();
    
    // Cargar períodos activos
    try {
        const periodosRes = await fetchWithAuth(`${API_URL}/periodos`);
        const periodos = await periodosRes.json();
        populateSelect('asignacion-periodo', Array.isArray(periodos) ? periodos : [], 'Seleccionar período...');
        
        // Cargar grados
        const gradosRes = await fetchWithAuth(`${API_URL}/grados`);
        const grados = await gradosRes.json();
        populateSelect('asignacion-grado', Array.isArray(grados) ? grados : [], 'Seleccionar grado...');
        
        // Cargar docentes
        const docentesRes = await fetchWithAuth(`${API_URL}/asignaciones/docentes/disponibles`);
        const docentes = await docentesRes.json();
        populateSelect('asignacion-docente', Array.isArray(docentes) ? docentes : [], 'Seleccionar docente...');
        
        // Cargar materias
        const materiasRes = await fetchWithAuth(`${API_URL}/materias`);
        const materias = await materiasRes.json();
        populateSelect('asignacion-materia', Array.isArray(materias) ? materias : [], 'Seleccionar materia...');
    } catch (error) {
        console.error('Error cargando datos para asignación:', error);
    }
    
    document.getElementById('modal-asignacion').style.display = 'block';
}

async function guardarAsignacion(e) {
    e.preventDefault();
    
    const asignacionData = {
        periodo_academico_id: parseInt(document.getElementById('asignacion-periodo').value),
        grado_id: parseInt(document.getElementById('asignacion-grado').value),
        materia_id: parseInt(document.getElementById('asignacion-materia').value),
        docente_id: parseInt(document.getElementById('asignacion-docente').value),
        dia_semana: document.getElementById('asignacion-dia').value || null,
        hora_inicio: document.getElementById('asignacion-inicio').value || null,
        hora_fin: document.getElementById('asignacion-fin').value || null,
        aula: document.getElementById('asignacion-aula').value || null
    };
    
    try {
        const response = await fetchWithAuth(`${API_URL}/asignaciones`, {
            method: 'POST',
            body: JSON.stringify(asignacionData)
        });
        
        if (response.ok) {
            cerrarModal('modal-asignacion');
            cargarAsignaciones();
        } else {
            const error = await response.json();
            alert(error.message || 'Error al crear asignación');
        }
    } catch (error) {
        console.error('Error guardando asignación:', error);
    }
}

async function eliminarAsignacion(id) {
    if (confirm('¿Estás seguro de eliminar esta asignación?')) {
        try {
            await fetchWithAuth(`${API_URL}/asignaciones/${id}`, { method: 'DELETE' });
            cargarAsignaciones();
        } catch (error) {
            console.error('Error eliminando asignación:', error);
        }
    }
}

// ============================================
// MATRÍCULAS
// ============================================

async function cargarMatriculas() {
    const periodoId = document.getElementById('filtro-periodo-matricula').value;
    const gradoId = document.getElementById('filtro-grado-matricula').value;
    const estado = document.getElementById('filtro-estado-matricula').value;
    
    let url = `${API_URL}/matriculas?`;
    if (periodoId) url += `periodo_id=${periodoId}&`;
    if (gradoId) url += `grado_id=${gradoId}&`;
    if (estado) url += `estado=${estado}`;
    
    try {
        const response = await fetchWithAuth(url);
        const matriculas = await response.json();
        renderMatriculas(Array.isArray(matriculas) ? matriculas : []);
    } catch (error) {
        console.error('Error cargando matrículas:', error);
    }
}

function renderMatriculas(matriculas) {
    const tbody = document.getElementById('matriculas-table-body');
    tbody.innerHTML = '';

    if (matriculas.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align: center;">No hay matrículas registradas</td></tr>';
        return;
    }

    matriculas.forEach(matricula => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${matricula.numero_matricula}</td>
            <td>${matricula.estudiante_cedula || '-'} - ${matricula.estudiante_apellidos || ''} ${matricula.estudiante_nombres || matricula.estudiante_username || ''}</td>
            <td>${matricula.periodo_nombre}<br><small>${matricula.anio_escolar}</small></td>
            <td>${matricula.grado_nombre} - ${matricula.paralelo}<br><small>${matricula.nivel_educativo}</small></td>
            <td>${matricula.tipo_matricula}</td>
            <td>${formatDate(matricula.fecha_matricula)}</td>
            <td>
                <span class="badge ${matricula.estado === 'activa' ? 'badge-activo' : 'badge-inactivo'}">
                    ${matricula.estado}
                </span>
            </td>
            <td>
                <button class="btn" onclick="cambiarEstadoMatricula(${matricula.id}, '${matricula.estado}')">Cambiar Estado</button>
                <button class="btn btn-eliminar" onclick="eliminarMatricula(${matricula.id})">Eliminar</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

async function abrirModalMatricula() {
    document.getElementById('form-matricula').reset();
    document.getElementById('matricula-estudiante-nombres').disabled = false;
    document.getElementById('matricula-estudiante-apellidos').disabled = false;
    document.getElementById('matricula-estudiante-email').disabled = false;
    
    try {
        // Cargar períodos
        const periodosRes = await fetchWithAuth(`${API_URL}/periodos`);
        const periodos = await periodosRes.json();
        populateSelect('matricula-periodo', Array.isArray(periodos) ? periodos : [], 'Seleccionar período...');
        
        // Cargar grados
        const gradosRes = await fetchWithAuth(`${API_URL}/grados`);
        const grados = await gradosRes.json();
        populateSelect('matricula-grado', Array.isArray(grados) ? grados : [], 'Seleccionar grado...');
    } catch (error) {
        console.error('Error cargando datos para matrícula:', error);
    }
    
    document.getElementById('modal-matricula').style.display = 'block';
}

async function buscarOCrearEstudiante() {
    const cedula = document.getElementById('matricula-estudiante-cedula').value.trim();
    const nombres = document.getElementById('matricula-estudiante-nombres').value.trim();
    const apellidos = document.getElementById('matricula-estudiante-apellidos').value.trim();
    const email = document.getElementById('matricula-estudiante-email').value.trim();
    
    if (cedula.length < 5 || !nombres || !apellidos) {
        return; // Wait for more data
    }
    
    try {
        const response = await fetchWithAuth(`${API_URL}/matriculas/crear-estudiante-rapido`, {
            method: 'POST',
            body: JSON.stringify({ cedula, nombres, apellidos, email })
        });
        
        const result = await response.json();
        
        if (result.success) {
            if (result.exists) {
                // Student already exists, disable editing
                document.getElementById('matricula-estudiante-nombres').value = result.estudiante.nombres;
                document.getElementById('matricula-estudiante-apellidos').value = result.estudiante.apellidos;
                document.getElementById('matricula-estudiante-nombres').disabled = true;
                document.getElementById('matricula-estudiante-apellidos').disabled = true;
                document.getElementById('matricula-estudiante-email').disabled = true;
                alert('Estudiante encontrado: ' + result.estudiante.nombres + ' ' + result.estudiante.apellidos);
            }
        }
    } catch (error) {
        console.error('Error verificando estudiante:', error);
    }
}

async function guardarMatricula(e) {
    e.preventDefault();
    
    const matriculaData = {
        periodo_academico_id: parseInt(document.getElementById('matricula-periodo').value),
        grado_id: parseInt(document.getElementById('matricula-grado').value),
        tipo_matricula: document.getElementById('matricula-tipo').value,
        observaciones: document.getElementById('matricula-observaciones').value,
        estudiante: {
            cedula: document.getElementById('matricula-estudiante-cedula').value,
            nombres: document.getElementById('matricula-estudiante-nombres').value,
            apellidos: document.getElementById('matricula-estudiante-apellidos').value,
            email: document.getElementById('matricula-estudiante-email').value || null
        }
    };
    
    try {
        const response = await fetchWithAuth(`${API_URL}/matriculas/crear-con-estudiante`, {
            method: 'POST',
            body: JSON.stringify(matriculaData)
        });
        
        if (response.ok) {
            const result = await response.json();
            cerrarModal('modal-matricula');
            cargarMatriculas();
            actualizarContadores();
            alert(`Matrícula creada exitosamente. Número: ${result.numero_matricula}`);
        } else {
            const error = await response.json();
            alert(error.message || 'Error al crear matrícula');
        }
    } catch (error) {
        console.error('Error guardando matrícula:', error);
    }
}

async function cambiarEstadoMatricula(id, estadoActual) {
    const estados = ['activa', 'inactiva', 'retirada', 'finalizada'];
    const indiceActual = estados.indexOf(estadoActual);
    const nuevoEstado = estados[(indiceActual + 1) % estados.length];
    
    try {
        await fetchWithAuth(`${API_URL}/matriculas/${id}/estado`, {
            method: 'PATCH',
            body: JSON.stringify({ estado: nuevoEstado })
        });
        cargarMatriculas();
        actualizarContadores();
    } catch (error) {
        console.error('Error cambiando estado:', error);
    }
}

async function eliminarMatricula(id) {
    if (confirm('¿Estás seguro de eliminar esta matrícula?')) {
        try {
            await fetchWithAuth(`${API_URL}/matriculas/${id}`, { method: 'DELETE' });
            cargarMatriculas();
            actualizarContadores();
        } catch (error) {
            console.error('Error eliminando matrícula:', error);
        }
    }
}

// ============================================
// UTILIDADES
// ============================================

function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-EC');
}

function populateSelect(selectId, items, defaultText) {
    const select = document.getElementById(selectId);
    select.innerHTML = `<option value="">${defaultText}</option>`;
    
    items.forEach(item => {
        const option = document.createElement('option');
        option.value = item.id;
        option.textContent = item.nombre || item.username || item.nombre_grado || item.nivel_educativo || item.title || item.codigo;
        
        // Para estudiantes
        if (item.nombres) {
            option.textContent = item.cedula ? `${item.cedula} - ${item.nombres} ${item.apellidos}` : `${item.nombres} ${item.apellidos}`;
        }
        // Para docentes
        if (item.especialidad) {
            option.textContent = `${item.nombres} ${item.apellidos} (${item.especialidad})`;
        }
        
        select.appendChild(option);
    });
}
