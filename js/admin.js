// API endpoints for user management
const API_URL = '/api/usuarios';

// Función helper para fetch con autenticación
async function fetchWithAuth(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: {
            ...Auth.getHeaders(),
            ...options.headers
        }
    });
    
    if (response.status === 401) {
        Auth.logout();
        throw new Error('Sesión expirada');
    }
    
    return response;
}

// DOM Elements
const usuariosTableBody = document.getElementById('usuarios-table-body');
const modal = document.getElementById('usuario-modal');
const usuarioForm = document.getElementById('usuario-form');
const modalTitle = document.getElementById('modal-title');
const closeModal = document.querySelector('.close-modal');

// Check authentication on page load
document.addEventListener('DOMContentLoaded', () => {
    if (!Auth.isLoggedIn()) {
        Auth.logout();
        return;
    }
    loadUsuarios();
    updateUserInfo();
    cargarEquipos();
    cargarMantenimientos();
});

// Update user info in header
function updateUserInfo() {
    const user = Auth.getUser();
    if (user) {
        const userNameElements = document.querySelectorAll('.user-name, #user-name');
        userNameElements.forEach(el => {
            if (el) el.textContent = user.nombre_completo || user.username;
        });
    }
}

// Load users on page load
async function loadUsuarios() {
    try {
        const response = await fetchWithAuth(API_URL);
        const usuarios = await response.json();
        renderUsuarios(Array.isArray(usuarios) ? usuarios : []);
    } catch (error) {
        console.error('Error loading usuarios:', error);
    }
}

// Render users table
function renderUsuarios(usuarios) {
    usuariosTableBody.innerHTML = '';
    
    usuarios.forEach(usuario => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${usuario.id}</td>
            <td>${getNombreCompleto(usuario)}</td>
            <td>${usuario.email}</td>
            <td>${traducirTipo(usuario.tipo_usuario)}</td>
            <td>${usuario.activo ? 'Activo' : 'Inactivo'}</td>
            <td>
                <button class="btn" onclick="editarUsuario(${usuario.id})">Editar</button>
                <button class="btn btn-eliminar" onclick="eliminarUsuario(${usuario.id})">Eliminar</button>
            </td>
        `;
        usuariosTableBody.appendChild(row);
    });
}

// Get full name based on user type
function getNombreCompleto(usuario) {
    return usuario.username;
}

// Translate user type to Spanish
function traducirTipo(tipo) {
    const tipos = {
        'admin': 'Administrador',
        'docente': 'Docente',
        'secretaria': 'Secretaria',
        'estudiante': 'Estudiante'
    };
    return tipos[tipo] || tipo;
}

// Open modal for new user
function nuevoUsuario() {
    modalTitle.textContent = 'Nuevo Usuario';
    usuarioForm.reset();
    usuarioForm.dataset.action = 'create';
    document.getElementById('usuario-id').value = '';
    modal.style.display = 'block';
}

// Open modal for edit user
async function editarUsuario(id) {
    try {
        const response = await fetchWithAuth(`${API_URL}/${id}`);
        const usuario = await response.json();
        
        modalTitle.textContent = 'Editar Usuario';
        usuarioForm.dataset.action = 'update';
        document.getElementById('usuario-id').value = usuario.id;
        document.getElementById('username').value = usuario.username;
        document.getElementById('email').value = usuario.email;
        document.getElementById('tipo_usuario').value = usuario.tipo_usuario;
        document.getElementById('password').value = '';
        document.getElementById('activo').checked = usuario.activo;
        
        modal.style.display = 'block';
    } catch (error) {
        console.error('Error loading usuario:', error);
    }
}

// Delete user
async function eliminarUsuario(id) {
    if (confirm('¿Estás seguro de eliminar este usuario?')) {
        try {
            await fetchWithAuth(`${API_URL}/${id}`, { method: 'DELETE' });
            loadUsuarios();
        } catch (error) {
            console.error('Error deleting usuario:', error);
        }
    }
}

// Close modal
closeModal.addEventListener('click', () => {
    modal.style.display = 'none';
});

// Close modal on outside click
window.addEventListener('click', (e) => {
    if (e.target === modal) {
        modal.style.display = 'none';
    }
});

// Form submit
usuarioForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const action = usuarioForm.dataset.action;
    const id = document.getElementById('usuario-id').value;
    
    const usuarioData = {
        username: document.getElementById('username').value,
        email: document.getElementById('email').value,
        tipo_usuario: document.getElementById('tipo_usuario').value,
        activo: document.getElementById('activo').checked
    };
    
    const password = document.getElementById('password').value;
    if (password) {
        usuarioData.password = password;
    }
    
    try {
        let response;
        if (action === 'create') {
            response = await fetchWithAuth(API_URL, {
                method: 'POST',
                body: JSON.stringify(usuarioData)
            });
        } else if (action === 'update') {
            response = await fetchWithAuth(`${API_URL}/${id}`, {
                method: 'PUT',
                body: JSON.stringify(usuarioData)
            });
        }
        
        if (response.ok) {
            modal.style.display = 'none';
            loadUsuarios();
        } else {
            const error = await response.json();
            alert(error.message || 'Error al guardar usuario');
        }
    } catch (error) {
        console.error('Error saving usuario:', error);
    }
});

// Section navigation
function showSection(sectionId, event) {
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('active'));
    document.getElementById(sectionId).classList.add('active');
    if (event && event.target) {
        event.target.closest('.menu-item').classList.add('active');
    }
}

// Logout function
function logout() {
    Auth.logout();
}

// ============================================
// INVENTARIO
// ============================================
const API_EQUIPOS = '/api/equipos';

async function cargarEquipos() {
    try {
        const response = await fetchWithAuth(API_EQUIPOS);
        const equipos = await response.json();
        renderEquipos(Array.isArray(equipos) ? equipos : []);
    } catch (error) {
        console.error('Error cargando equipos:', error);
        renderEquipos([]);
    }
}

function renderEquipos(equipos) {
    const tbody = document.getElementById('inventario-table-body');
    if (!tbody) return;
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
            <td>${equipo.codigo_inventario || '-'}</td>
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

function nuevoEquipo() {
    document.getElementById('modal-equipo-title').textContent = 'Nuevo Equipo';
    document.getElementById('form-equipo').reset();
    document.getElementById('equipo-id').value = '';
    document.getElementById('form-equipo').dataset.action = 'create';
    document.getElementById('modal-equipo').style.display = 'block';
}

async function editarEquipo(id) {
    try {
        const response = await fetchWithAuth(`${API_EQUIPOS}/${id}`);
        const equipo = await response.json();
        
        document.getElementById('modal-equipo-title').textContent = 'Editar Equipo';
        document.getElementById('equipo-id').value = equipo.id;
        document.getElementById('equipo-codigo').value = equipo.codigo_inventario || '';
        document.getElementById('equipo-nombre').value = equipo.nombre;
        document.getElementById('equipo-estado').value = equipo.estado || 'disponible';
        document.getElementById('equipo-ubicacion').value = equipo.ubicacion || '';
        document.getElementById('equipo-descripcion').value = equipo.descripcion || '';
        document.getElementById('form-equipo').dataset.action = 'update';
        
        document.getElementById('modal-equipo').style.display = 'block';
    } catch (error) {
        console.error('Error cargando equipo:', error);
    }
}

async function eliminarEquipo(id) {
    if (confirm('¿Estás seguro de eliminar este equipo?')) {
        try {
            await fetchWithAuth(`${API_EQUIPOS}/${id}`, { method: 'DELETE' });
            cargarEquipos();
        } catch (error) {
            console.error('Error eliminando equipo:', error);
        }
    }
}

async function guardarEquipo(e) {
    e.preventDefault();
    
    const action = document.getElementById('form-equipo').dataset.action;
    const id = document.getElementById('equipo-id').value;
    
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
            response = await fetchWithAuth(API_EQUIPOS, {
                method: 'POST',
                body: JSON.stringify(equipoData)
            });
        } else {
            response = await fetchWithAuth(`${API_EQUIPOS}/${id}`, {
                method: 'PUT',
                body: JSON.stringify(equipoData)
            });
        }
        
        if (response.ok) {
            document.getElementById('modal-equipo').style.display = 'none';
            cargarEquipos();
        } else {
            const error = await response.json();
            alert(error.message || 'Error al guardar equipo');
        }
    } catch (error) {
        console.error('Error guardando equipo:', error);
    }
}

// ============================================
// MANTENIMIENTO
// ============================================
const API_MANTENIMIENTOS = '/api/mantenimientos';

async function cargarMantenimientos() {
    try {
        const response = await fetchWithAuth(API_MANTENIMIENTOS);
        const mantenimientos = await response.json();
        renderMantenimientos(Array.isArray(mantenimientos) ? mantenimientos : []);
    } catch (error) {
        console.error('Error cargando mantenimientos:', error);
        renderMantenimientos([]);
    }
}

function renderMantenimientos(mantenimientos) {
    const tbody = document.getElementById('mantenimiento-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';
    
    if (mantenimientos.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">No hay mantenimientos registrados</td></tr>';
        return;
    }
    
    mantenimientos.forEach(mant => {
        const badgeClass = mant.estado_mantenimiento === 'completado' ? 'badge-disponible' : 'badge-mantenimiento';
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${mant.equipo_nombre || '-'}</td>
            <td>${mant.tipo_mantenimiento || '-'}</td>
            <td>${formatDate(mant.fecha_inicio)}</td>
            <td><span class="badge ${badgeClass}">${mant.estado_mantenimiento || '-'}</span></td>
            <td>
                <button class="btn btn-secondary" onclick="verMantenimiento(${mant.id})">Ver</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-EC');
}

function nuevoMantenimiento() {
    document.getElementById('modal-mantenimiento-title').textContent = 'Nuevo Mantenimiento';
    document.getElementById('form-mantenimiento').reset();
    document.getElementById('mantenimiento-id').value = '';
    document.getElementById('form-mantenimiento').dataset.action = 'create';
    cargarEquiposMantenimiento();
    document.getElementById('modal-mantenimiento').style.display = 'block';
}

async function cargarEquiposMantenimiento() {
    try {
        const response = await fetchWithAuth(API_EQUIPOS);
        const equipos = await response.json();
        const select = document.getElementById('mantenimiento-equipo');
        select.innerHTML = '<option value="">Seleccionar...</option>';
        
        const equiposEnMant = Array.isArray(equipos) ? equipos : [];
        if (equiposEnMant.length === 0) {
            select.innerHTML = '<option value="">No hay equipos disponibles</option>';
            return;
        }
        
        equiposEnMant.forEach(equipo => {
            const option = document.createElement('option');
            option.value = equipo.id;
            option.textContent = `${equipo.nombre} (${equipo.codigo_inventario}) - ${equipo.ubicacion || 'Sin ubicación'}`;
            select.appendChild(option);
        });
    } catch (error) {
        console.error('Error cargando equipos:', error);
    }
}

async function verMantenimiento(id) {
    try {
        const response = await fetchWithAuth(`${API_MANTENIMIENTOS}/${id}`);
        const mant = await response.json();
        
        document.getElementById('detalle-mant-equipo').textContent = mant.equipo_nombre || '-';
        document.getElementById('detalle-mant-tipo').textContent = mant.tipo_mantenimiento || '-';
        document.getElementById('detalle-mant-fecha').textContent = formatDate(mant.fecha_inicio);
        document.getElementById('detalle-mant-descripcion').textContent = mant.descripcion || '-';
        document.getElementById('detalle-mant-estado').textContent = mant.estado_mantenimiento || '-';
        document.getElementById('detalle-mant-costo').textContent = mant.costo ? `${mant.costo}` : '-';
        
        document.getElementById('modal-ver-mantenimiento').style.display = 'block';
    } catch (error) {
        console.error('Error cargando mantenimiento:', error);
    }
}

async function guardarMantenimiento(e) {
    e.preventDefault();
    
    const action = document.getElementById('form-mantenimiento').dataset.action;
    const id = document.getElementById('mantenimiento-id').value;
    
    const mantenimientoData = {
        equipo_id: document.getElementById('mantenimiento-equipo').value,
        tipo_mantenimiento: document.getElementById('mantenimiento-tipo').value,
        fecha_inicio: document.getElementById('mantenimiento-fecha').value,
        descripcion: document.getElementById('mantenimiento-descripcion').value,
        estado_mantenimiento: 'pendiente'
    };
    
    try {
        let response;
        if (action === 'create') {
            response = await fetchWithAuth(API_MANTENIMIENTOS, {
                method: 'POST',
                body: JSON.stringify(mantenimientoData)
            });
        } else {
            response = await fetchWithAuth(`${API_MANTENIMIENTOS}/${id}`, {
                method: 'PUT',
                body: JSON.stringify(mantenimientoData)
            });
        }
        
        if (response.ok) {
            document.getElementById('modal-mantenimiento').style.display = 'none';
            cargarMantenimientos();
        } else {
            const error = await response.json();
            alert(error.message || 'Error al guardar mantenimiento');
        }
    } catch (error) {
        console.error('Error guardando mantenimiento:', error);
    }
}
