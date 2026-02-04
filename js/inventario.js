// ============================================
// INVENTARIO - JAVASCRIPT
// ============================================

const API_URL = '/api/equipos';
const API_MANTENIMIENTOS_URL = '/api/mantenimientos';

// Función helper para fetch con autenticación
async function fetchWithAuth(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            'Authorization': `Bearer ${localStorage.getItem('sga_token')}`,
            'Content-Type': 'application/json',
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
    cargarEquipos();
    cargarMantenimientos();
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

// ============================================
// EQUIPOS
// ============================================

async function cargarEquipos() {
    try {
        const response = await fetchWithAuth(API_URL);
        const equipos = await response.json();
        renderEquipos(Array.isArray(equipos) ? equipos : []);
    } catch (error) {
        console.error('Error cargando equipos:', error);
    }
}

function renderEquipos(equipos) {
    const tbody = document.getElementById('equipos-table-body');
    tbody.innerHTML = '';

    if (equipos.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">No hay equipos registrados</td></tr>';
        return;
    }

    equipos.forEach(equipo => {
        const badgeClass = equipo.estado === 'disponible' ? 'badge-disponible' : 
                          equipo.estado === 'mantenimiento' ? 'badge-mantenimiento' : 'badge-baja';
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${equipo.codigo_inventario}</td>
            <td>${equipo.nombre}</td>
            <td><span class="badge ${badgeClass}">${equipo.estado}</span></td>
            <td>${equipo.ubicacion || '-'}</td>
            <td>
                <button class="btn btn-secondary" onclick="editarEquipo(${equipo.id})">Editar</button>
                <button class="btn btn-eliminar" onclick="eliminarEquipo(${equipo.id})">Eliminar</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function abrirModalEquipo(equipo = null) {
    document.getElementById('modal-equipo-title').textContent = equipo ? 'Editar Equipo' : 'Nuevo Equipo';
    document.getElementById('form-equipo').reset();
    document.getElementById('form-equipo').dataset.action = equipo ? 'update' : 'create';
    
    if (equipo) {
        document.getElementById('equipo-id').value = equipo.id;
        document.getElementById('equipo-codigo').value = equipo.codigo_inventario;
        document.getElementById('equipo-nombre').value = equipo.nombre;
        document.getElementById('equipo-estado').value = equipo.estado;
        document.getElementById('equipo-ubicacion').value = equipo.ubicacion || '';
        document.getElementById('equipo-descripcion').value = equipo.descripcion || '';
    }
    
    document.getElementById('modal-equipo').style.display = 'block';
}

async function editarEquipo(id) {
    try {
        const response = await fetchWithAuth(`${API_URL}/${id}`);
        const equipo = await response.json();
        abrirModalEquipo(equipo);
    } catch (error) {
        console.error('Error cargando equipo:', error);
    }
}

async function guardarEquipo(e) {
    e.preventDefault();
    
    const action = document.getElementById('form-equipo').dataset.action;
    const equipoData = {
        codigo_inventario: document.getElementById('equipo-codigo').value,
        nombre: document.getElementById('equipo-nombre').value,
        estado: document.getElementById('equipo-estado').value,
        ubicacion: document.getElementById('equipo-ubicacion').value,
        descripcion: document.getElementById('equipo-descripcion').value
    };
    
    try {
        let response;
        if (action === 'create') {
            response = await fetchWithAuth(API_URL, {
                method: 'POST',
                body: JSON.stringify(equipoData)
            });
        } else {
            response = await fetchWithAuth(`${API_URL}/${document.getElementById('equipo-id').value}`, {
                method: 'PUT',
                body: JSON.stringify(equipoData)
            });
        }
        
        if (response.ok) {
            cerrarModal('modal-equipo');
            cargarEquipos();
        } else {
            const error = await response.json();
            alert(error.message || 'Error al guardar equipo');
        }
    } catch (error) {
        console.error('Error guardando equipo:', error);
    }
}

async function eliminarEquipo(id) {
    if (confirm('¿Estás seguro de dar de baja este equipo?')) {
        try {
            await fetchWithAuth(`${API_URL}/${id}`, { method: 'DELETE' });
            cargarEquipos();
        } catch (error) {
            console.error('Error eliminando equipo:', error);
        }
    }
}

// ============================================
// MANTENIMIENTOS
// ============================================

async function cargarMantenimientos() {
    try {
        const estadoFilter = document.getElementById('filtro-estado-mantenimiento')?.value || '';
        let url = API_MANTENIMIENTOS_URL;
        
        if (estadoFilter) {
            url = `${API_MANTENIMIENTOS_URL}/estado/${estadoFilter}`;
        }
        
        const response = await fetchWithAuth(url);
        const mantenimientos = await response.json();
        renderMantenimientos(Array.isArray(mantenimientos) ? mantenimientos : []);
    } catch (error) {
        console.error('Error cargando mantenimientos:', error);
    }
}

function renderMantenimientos(mantenimientos) {
    const tbody = document.getElementById('mantenimientos-table-body');
    tbody.innerHTML = '';

    if (mantenimientos.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No hay mantenimientos registrados</td></tr>';
        return;
    }

    mantenimientos.forEach(mantenimiento => {
        const isCompleted = mantenimiento.estado_mantenimiento === 'completado';
        const row = document.createElement('tr');
        row.className = isCompleted ? 'shadow-row' : '';
        
        const badgeClass = isCompleted ? 'badge-disponible' : 
                          mantenimiento.estado_mantenimiento === 'pendiente' ? 'badge-mantenimiento' : 'badge-inactivo';
        
        const actionsHtml = isCompleted 
            ? '<span class="text-muted">Completado</span>'
            : `<button class="btn btn-secondary" onclick="completarMantenimiento(${mantenimiento.id})">Mantenimiento Realizado</button>
               <button class="btn btn-eliminar" onclick="eliminarMantenimiento(${mantenimiento.id})">Eliminar</button>`;
        
        row.innerHTML = `
            <td>${mantenimiento.equipo_nombre}</td>
            <td>${mantenimiento.tipo_mantenimiento}</td>
            <td>${formatDate(mantenimiento.fecha_inicio)}</td>
            <td><span class="badge ${badgeClass}">${mantenimiento.estado_mantenimiento}</span></td>
            <td>${formatDate(mantenimiento.fecha_fin) || '-'}</td>
            <td>${actionsHtml}</td>
        `;
        tbody.appendChild(row);
    });
}

async function completarMantenimiento(id) {
    if (confirm('¿Estás seguro de marcar este mantenimiento como completado? El equipo volverá a estar disponible.')) {
        try {
            const response = await fetchWithAuth(`${API_MANTENIMIENTOS_URL}/${id}/completar`, {
                method: 'PUT',
                body: JSON.stringify({
                    acciones_realizadas: 'Mantenimiento completado exitosamente',
                    tecnico_responsable: 'Personal de mantenimiento',
                    costo: 0
                })
            });
            
            if (response.ok) {
                alert('Mantenimiento completado correctamente');
                cargarMantenimientos();
                cargarEquipos();
            } else {
                const error = await response.json();
                alert(error.message || 'Error al completar mantenimiento');
            }
        } catch (error) {
            console.error('Error completando mantenimiento:', error);
        }
    }
}

async function abrirModalMantenimiento() {
    document.getElementById('modal-mantenimiento-title').textContent = 'Nuevo Mantenimiento';
    document.getElementById('form-mantenimiento').reset();
    document.getElementById('mantenimiento-id').value = '';
    
    // Cargar equipos disponibles
    try {
        const response = await fetchWithAuth(`${API_URL}/estado/mantenimiento`);
        const equipos = await response.json();
        const select = document.getElementById('mantenimiento-equipo');
        select.innerHTML = '<option value="">Seleccionar...</option>';
        
        if (equipos.length === 0) {
            select.innerHTML = '<option value="">No hay equipos en mantenimiento</option>';
        } else {
            equipos.forEach(equipo => {
                const option = document.createElement('option');
                option.value = equipo.id;
                option.textContent = `${equipo.nombre} (${equipo.codigo_inventario})`;
                select.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error cargando equipos:', error);
    }
    
    document.getElementById('modal-mantenimiento').style.display = 'block';
}

async function verMantenimiento(id) {
    try {
        const response = await fetchWithAuth(`${API_MANTENIMIENTOS_URL}/${id}`);
        const mantenimiento = await response.json();
        
        document.getElementById('mantenimiento-equipo-nombre').textContent = mantenimiento.equipo_nombre || '-';
        document.getElementById('mantenimiento-tipo').textContent = mantenimiento.tipo_mantenimiento || '-';
        document.getElementById('mantenimiento-estado').textContent = mantenimiento.estado_mantenimiento || '-';
        document.getElementById('mantenimiento-fecha-inicio').textContent = formatDate(mantenimiento.fecha_inicio) || '-';
        document.getElementById('mantenimiento-fecha-fin').textContent = formatDate(mantenimiento.fecha_fin) || 'En proceso';
        document.getElementById('mantenimiento-descripcion').textContent = mantenimiento.descripcion_problema || 'No especificado';
        document.getElementById('mantenimiento-acciones').textContent = mantenimiento.acciones_realizadas || 'No registradas';
        document.getElementById('mantenimiento-tecnico').textContent = mantenimiento.tecnico_responsable || 'No asignado';
        document.getElementById('mantenimiento-costo').textContent = mantenimiento.costo ? `${mantenimiento.costo}` : 'No definido';
        
        // Add "Maintenance Completed" button if pending
        const actionsDiv = document.getElementById('mantenimiento-actions');
        if (mantenimiento.estado_mantenimiento === 'pendiente') {
            actionsDiv.innerHTML = `
                <button type="button" class="btn btn-secondary" onclick="cerrarModal('modal-ver-mantenimiento')">Cerrar</button>
                <button type="button" class="btn" onclick="completarMantenimiento(${mantenimiento.id}); cerrarModal('modal-ver-mantenimiento');">Mantenimiento Realizado</button>
            `;
        } else {
            actionsDiv.innerHTML = `
                <button type="button" class="btn btn-secondary" onclick="cerrarModal('modal-ver-mantenimiento')">Cerrar</button>
            `;
        }
        
        document.getElementById('modal-ver-mantenimiento').style.display = 'block';
    } catch (error) {
        console.error('Error cargando mantenimiento:', error);
        alert('Error al cargar los detalles del mantenimiento');
    }
}

async function guardarMantenimiento(e) {
    e.preventDefault();
    
    const mantenimientoData = {
        equipo_id: parseInt(document.getElementById('mantenimiento-equipo').value),
        tipo_mantenimiento: document.getElementById('mantenimiento-tipo').value,
        fecha_inicio: document.getElementById('mantenimiento-fecha').value,
        descripcion_problema: document.getElementById('mantenimiento-descripcion').value
    };
    
    try {
        const response = await fetchWithAuth(API_MANTENIMIENTOS_URL, {
            method: 'POST',
            body: JSON.stringify(mantenimientoData)
        });
        
        if (response.ok) {
            cerrarModal('modal-mantenimiento');
            cargarMantenimientos();
            // Cambiar estado del equipo a mantenimiento
            await fetchWithAuth(`${API_URL}/${mantenimientoData.equipo_id}`, {
                method: 'PUT',
                body: JSON.stringify({ estado: 'mantenimiento' })
            });
            cargarEquipos();
        } else {
            const error = await response.json();
            alert(error.message || 'Error al crear mantenimiento');
        }
    } catch (error) {
        console.error('Error guardando mantenimiento:', error);
    }
}

async function eliminarMantenimiento(id) {
    if (confirm('¿Estás seguro de eliminar este mantenimiento?')) {
        try {
            await fetchWithAuth(`${API_MANTENIMIENTOS_URL}/${id}`, { method: 'DELETE' });
            cargarMantenimientos();
        } catch (error) {
            console.error('Error eliminando mantenimiento:', error);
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
