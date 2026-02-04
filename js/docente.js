// ============================================
// DOCENTE - JAVASCRIPT PARA CALIFICACIONES
// ============================================

const API_URL = '/api';
let docenteId = 1; // En una aplicación real, esto vendría del login

// Función helper para fetch con autenticación
async function fetchWithAuth(url, options = {}) {
    const token = localStorage.getItem('sga_token');
    const response = await fetch(url, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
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

let currentData = {
    asignacion: null,
    quimestre: null,
    actividades: [],
    estudiantes: [],
    calificaciones: {},
    configPesos: { peso_actividades_formativas: 70, peso_examen: 20, peso_proyecto: 10 }
};

// ============================================
// INICIALIZACIÓN
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    // Obtener docenteId del usuario logueado
    const user = JSON.parse(localStorage.getItem('sga_user') || '{}');
    docenteId = user.id || 1;
    
    cargarMisAsignaciones();
    cargarQuimestres();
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

function cerrarModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

// ============================================
// ASIGNACIONES DEL DOCENTE
// ============================================

async function cargarMisAsignaciones() {
    try {
        const response = await fetchWithAuth(`${API_URL}/configuraciones/mis-asignaciones/${docenteId}`);
        const asignaciones = await response.json();
        
        const select = document.getElementById('select-asignacion');
        select.innerHTML = '<option value="">Seleccionar...</option>';
        
        // Also populate filtro for actividades
        const filtroSelect = document.getElementById('filtro-asignacion-actividades');
        filtroSelect.innerHTML = '<option value="">Todas</option>';
        
        const asignacionesArray = Array.isArray(asignaciones) ? asignaciones : [];
        asignacionesArray.forEach((asig, index) => {
            const option = document.createElement('option');
            option.value = JSON.stringify(asig);
            option.textContent = `${asig.materia_nombre} - ${asig.grado_nombre} ${asig.paralelo} (${asig.nivel_educativo})`;
            select.appendChild(option);
            
            const optionFiltro = document.createElement('option');
            optionFiltro.value = asig.materia_id + '-' + asig.grado_id;
            optionFiltro.textContent = option.textContent;
            filtroSelect.appendChild(optionFiltro);
        });
    } catch (error) {
        console.error('Error cargando asignaciones:', error);
    }
}

async function cargarQuimestres() {
    try {
        const response = await fetchWithAuth(`${API_URL}/quimestres`);
        const quimestres = await response.json();
        
        const select = document.getElementById('select-quimestre');
        select.innerHTML = '<option value="">Seleccionar...</option>';
        
        const filtroSelect = document.getElementById('filtro-quimestre-actividades');
        filtroSelect.innerHTML = '<option value="">Todos</option>';
        
        const quimestresArray = Array.isArray(quimestres) ? quimestres : [];
        quimestresArray.forEach(q => {
            const option = document.createElement('option');
            option.value = q.id;
            option.textContent = q.nombre;
            select.appendChild(option);
            
            const optionFiltro = document.createElement('option');
            optionFiltro.value = q.id;
            optionFiltro.textContent = q.nombre;
            filtroSelect.appendChild(optionFiltro);
        });
        
        // Also populate quimestre select in activity modal
        const actividadQuimestre = document.getElementById('actividad-quimestre');
        quimestresArray.forEach(q => {
            const option = document.createElement('option');
            option.value = q.id;
            option.textContent = q.nombre;
            actividadQuimestre.appendChild(option);
        });
    } catch (error) {
        console.error('Error cargando quimestres:', error);
    }
}

// ============================================
// CARGAR TABLA DE CALIFICACIONES
// ============================================

async function cargarAsignacion() {
    const asignacionData = document.getElementById('select-asignacion').value;
    const quimestreId = document.getElementById('select-quimestre').value;
    
    if (!asignacionData || !quimestreId) {
        document.getElementById('panel-calificaciones').style.display = 'none';
        return;
    }
    
    const asignacion = JSON.parse(asignacionData);
    currentData.asignacion = asignacion;
    currentData.quimestre = quimestreId;
    
    // Show panel
    document.getElementById('panel-calificaciones').style.display = 'block';
    
    // Cargar configuración de pesos
    await cargarConfiguracionPesos(asignacion.materia_id, asignacion.grado_id, quimestreId);
    
    // Cargar actividades
    await cargarActividades(asignacion.materia_id, asignacion.grado_id, quimestreId);
    
    // Cargar estudiantes y calificaciones
    await cargarEstudiantesYCalificaciones(asignacion.materia_id, asignacion.grado_id, quimestreId);
}

async function cargarConfiguracion() {
    const materiaId = document.getElementById('config-materia').value;
    const gradoId = document.getElementById('config-grado').value;
    const quimestreId = document.getElementById('config-quimestre').value;
    
    if (!materiaId || !gradoId || !quimestreId) {
        alert('Por favor seleccione materia, grado y quimestre');
        return;
    }
    
    await cargarConfiguracionPesos(materiaId, gradoId, quimestreId);
    
    // Abrir modal de configuración
    abrirModalConfigurarPesos();
}

async function cargarConfiguracionPesos(materiaId, gradoId, quimestreId) {
    try {
        const response = await fetchWithAuth(`${API_URL}/configuraciones/pesos/${materiaId}/${gradoId}/${quimestreId}`);
        const config = await response.json();
        
        currentData.configPesos = config;
        
        document.getElementById('peso-actividades').textContent = config.peso_actividades_formativas + '%';
        document.getElementById('peso-examen').textContent = config.peso_examen + '%';
        document.getElementById('peso-proyecto').textContent = config.peso_proyecto + '%';
    } catch (error) {
        console.error('Error cargando configuración:', error);
    }
}

async function cargarActividades(materiaId, gradoId, quimestreId) {
    try {
        const response = await fetchWithAuth(`${API_URL}/actividades?materia_id=${materiaId}&grado_id=${gradoId}&quimestre_id=${quimestreId}`);
        const actividades = await response.json();
        
        currentData.actividades = Array.isArray(actividades) ? actividades : [];
        
        // Populate actividad modal selects
        document.getElementById('actividad-materia').value = materiaId;
        document.getElementById('actividad-grado').value = gradoId;
    } catch (error) {
        console.error('Error cargando actividades:', error);
    }
}

async function cargarEstudiantesYCalificaciones(materiaId, gradoId, quimestreId) {
    try {
        // Get active period
        const periodoRes = await fetchWithAuth(`${API_URL}/periodos/activo`);
        const periodo = await periodoRes.json();
        
        if (!periodo) {
            alert('No hay un período académico activo');
            return;
        }
        
        // Get students enrolled
        const estudiantesRes = await fetchWithAuth(`${API_URL}/matriculas?periodo_id=${periodo.id}&grado_id=${gradoId}&estado=activa`);
        const estudiantes = await estudiantesRes.json();
        
        // Get calificaciones
        const calificacionesRes = await fetchWithAuth(`${API_URL}/calificaciones/tabla/${materiaId}/${gradoId}/${quimestreId}`);
        const calificacionesData = await calificacionesRes.json();
        
        currentData.estudiantes = Array.isArray(estudiantes) ? estudiantes : [];
        currentData.calificaciones = {};
        
        // Organize calificaciones
        if (calificacionesData.calificaciones) {
            calificacionesData.calificaciones.forEach(c => {
                const key = `${c.matricula_id}_${c.actividad_id}`;
                currentData.calificaciones[key] = c;
            });
        }
        
        // Get exam and project grades
        currentData.examenes = {};
        if (calificacionesData.examenes) {
            calificacionesData.examenes.forEach(e => {
                currentData.examenes[e.matricula_id] = e;
            });
        }
        
        renderGradeTable();
        renderRecuperacionTable();
    } catch (error) {
        console.error('Error cargando datos:', error);
    }
}

function renderGradeTable() {
    const thead = document.getElementById('grade-table-head');
    const tbody = document.getElementById('grade-table-body');
    
    // Build header
    let headerHTML = '<tr>';
    headerHTML += '<th class="student-col">Estudiante</th>';
    
    currentData.actividades.forEach(act => {
        headerHTML += `<th class="activity-header" title="${act.descripcion || ''}" onclick="fillActivityForm(${act.id})">
            ${act.titulo}<br><small>(${act.tipo_actividad})</small>
        </th>`;
    });
    
    headerHTML += '<th class="promedio">Promedio<br>Actividades</th>';
    headerHTML += '<th class="examen">Examen</th>';
    headerHTML += '<th class="proyecto">Proyecto</th>';
    headerHTML += '<th class="final">Nota Final</th>';
    headerHTML += '</tr>';
    
    thead.innerHTML = headerHTML;
    
    // Build body
    let bodyHTML = '';
    currentData.estudiantes.forEach(est => {
        bodyHTML += '<tr>';
        bodyHTML += `<td class="student-col">${est.estudiante_username || est.username || 'Estudiante'}</td>`;
        
        let sumaCalificaciones = 0;
        let countCalificaciones = 0;
        
        currentData.actividades.forEach(act => {
            const key = `${est.matricula_id || est.id}_${act.id}`;
            const calif = currentData.calificaciones[key];
            const nota = calif ? calif.calificacion : '';
            
            if (nota) {
                sumaCalificaciones += parseFloat(nota);
                countCalificaciones++;
            }
            
            bodyHTML += `<td>
                <input type="number" class="grade-input" 
                    data-estudiante="${est.matricula_id || est.id}" 
                    data-actividad="${act.id}"
                    data-tipo="actividad"
                    value="${nota}" 
                    min="1" max="10" step="0.01"
                    onchange="updateGrade(this)">
            </td>`;
        });
        
        // Calculate promedio actividades
        const promedioActividades = countCalificaciones > 0 ? (sumaCalificaciones / countCalificaciones).toFixed(2) : '-';
        
        // Get exam and project
        const examenData = currentData.examenes[est.matricula_id || est.id] || {};
        const examen = examenData.examen || '';
        const proyecto = examenData.proyecto || '';
        
        // Calculate final grade
        let finalGrade = '';
        if (promedioActividades !== '-' && examen && proyecto) {
            const pesos = currentData.configPesos;
            finalGrade = ((parseFloat(promedioActividades) * pesos.peso_actividades_formativas / 100) +
                         (parseFloat(examen) * pesos.peso_examen / 100) +
                         (parseFloat(proyecto) * pesos.peso_proyecto / 100)).toFixed(2);
        }
        
        bodyHTML += `<td class="promedio" id="promedio-${est.matricula_id || est.id}">${promedioActividades}</td>`;
        bodyHTML += `<td class="examen">
            <input type="number" class="grade-input" 
                data-estudiante="${est.matricula_id || est.id}" 
                data-tipo="examen"
                value="${examen}" 
                min="1" max="10" step="0.01"
                onchange="updateExamenProyecto('examen', this)">
        </td>`;
        bodyHTML += `<td class="proyecto">
            <input type="number" class="grade-input" 
                data-estudiante="${est.matricula_id || est.id}" 
                data-tipo="proyecto"
                value="${proyecto}" 
                min="1" max="10" step="0.01"
                onchange="updateExamenProyecto('proyecto', this)">
        </td>`;
        bodyHTML += `<td class="final" id="final-${est.matricula_id || est.id}">${finalGrade}</td>`;
        
        bodyHTML += '</tr>';
    });
    
    tbody.innerHTML = bodyHTML;
}

function renderRecuperacionTable() {
    const tbody = document.getElementById('recuperacion-body');
    let bodyHTML = '';
    
    currentData.estudiantes.forEach(est => {
        const examenData = currentData.examenes[est.matricula_id || est.id] || {};
        const final = document.getElementById(`final-${est.matricula_id || est.id}`);
        const notaFinal = final ? final.textContent : '-';
        
        bodyHTML += '<tr>';
        bodyHTML += `<td>${est.estudiante_username || est.username || 'Estudiante'}</td>`;
        bodyHTML += `<td>${notaFinal}</td>`;
        bodyHTML += `<td>
            <input type="number" class="grade-input" 
                data-estudiante="${est.matricula_id || est.id}" 
                data-tipo="recuperacion"
                value="" 
                min="1" max="10" step="0.01"
                placeholder="Nota">
        </td>`;
        bodyHTML += `<td id="recuperacion-${est.matricula_id || est.id}">-</td>`;
        bodyHTML += `<td>
            <button class="btn btn-success" onclick="guardarRecuperacion(${est.matricula_id || est.id})">Calcular</button>
        </td>`;
        bodyHTML += '</tr>';
    });
    
    tbody.innerHTML = bodyHTML;
}

// ============================================
// ACTUALIZAR CALIFICACIONES
// ============================================

function updateGrade(input) {
    input.classList.add('edited');
    const estudianteId = input.dataset.estudiante;
    const actividadId = input.dataset.actividad;
    
    // Recalculate promedio for this student
    recalculatePromedio(estudianteId);
}

function recalculatePromedio(estudianteId) {
    let suma = 0;
    let count = 0;
    
    currentData.actividades.forEach(act => {
        const input = document.querySelector(`input[data-estudiante="${estudianteId}"][data-actividad="${act.id}"]`);
        if (input && input.value) {
            suma += parseFloat(input.value);
            count++;
        }
    });
    
    const promedio = count > 0 ? (suma / count).toFixed(2) : '-';
    document.getElementById(`promedio-${estudianteId}`).textContent = promedio;
    
    // Recalculate final grade
    recalculateFinal(estudianteId);
}

function updateExamenProyecto(tipo, input) {
    input.classList.add('edited');
    const estudianteId = input.dataset.estudiante;
    recalculateFinal(estudianteId);
}

function recalculateFinal(estudianteId) {
    const promedio = document.getElementById(`promedio-${estudianteId}`).textContent;
    const examenInput = document.querySelector(`input[data-estudiante="${estudianteId}"][data-tipo="examen"]`);
    const proyectoInput = document.querySelector(`input[data-estudiante="${estudianteId}"][data-tipo="proyecto"]`);
    
    if (promedio !== '-' && examenInput && examenInput.value && proyectoInput && proyectoInput.value) {
        const pesos = currentData.configPesos;
        const final = ((parseFloat(promedio) * pesos.peso_actividades_formativas / 100) +
                      (parseFloat(examenInput.value) * pesos.peso_examen / 100) +
                      (parseFloat(proyectoInput.value) * pesos.peso_proyecto / 100)).toFixed(2);
        document.getElementById(`final-${estudianteId}`).textContent = final;
    }
}

// ============================================
// GUARDAR CALIFICACIONES
// ============================================

async function guardarCalificaciones() {
    const inputs = document.querySelectorAll('.grade-input.edited');
    const calificaciones = [];
    
    inputs.forEach(input => {
        if (input.dataset.actividad) {
            calificaciones.push({
                matricula_id: parseInt(input.dataset.estudiante),
                actividad_id: parseInt(input.dataset.actividad),
                calificacion: parseFloat(input.value)
            });
        }
    });
    
    // Guardar actividades
    if (calificaciones.length > 0) {
        try {
            const response = await fetchWithAuth(`${API_URL}/calificaciones/bulk`, {
                method: 'POST',
                body: JSON.stringify({ calificaciones })
            });
            
            if (response.ok) {
                alert('Calificaciones guardadas exitosamente');
                inputs.forEach(input => input.classList.remove('edited'));
            } else {
                alert('Error al guardar algunas calificaciones');
            }
        } catch (error) {
            console.error('Error guardando calificaciones:', error);
            alert('Error al guardar calificaciones');
        }
    }
    
    // Guardar examenes y proyectos
    const examenesInputs = document.querySelectorAll('input[data-tipo="examen"].edited, input[data-tipo="proyecto"].edited');
    const examenesProyectos = [];
    
    examenesInputs.forEach(input => {
        const estudianteId = input.dataset.estudiante;
        const tipo = input.dataset.tipo;
        const valor = input.value;
        
        if (valor) {
            const existing = examenesProyectos.find(e => e.matricula_id === parseInt(estudianteId));
            if (existing) {
                existing[tipo] = parseFloat(valor);
            } else {
                examenesProyectos.push({
                    matricula_id: parseInt(estudianteId),
                    materia_id: currentData.asignacion.materia_id,
                    quimestre_id: parseInt(currentData.quimestre),
                    [tipo]: parseFloat(valor)
                });
            }
        }
    });
    
    // Guardar examenes y proyectos
    for (const ep of examenesProyectos) {
        if (ep.examen || ep.proyecto) {
            try {
                await fetchWithAuth(`${API_URL}/calificaciones/examen-proyecto`, {
                    method: 'POST',
                    body: JSON.stringify(ep)
                });
            } catch (error) {
                console.error('Error guardando examen/proyecto:', error);
            }
        }
    }
    
    // Recargar datos
    await cargarEstudiantesYCalificaciones(
        currentData.asignacion.materia_id,
        currentData.asignacion.grado_id,
        currentData.quimestre
    );
}

// ============================================
// ACTIVIDADES
// ============================================

async function cargarMisActividades() {
    const filtroAsignacion = document.getElementById('filtro-asignacion-actividades').value;
    const filtroQuimestre = document.getElementById('filtro-quimestre-actividades').value;
    
    try {
        let url = `${API_URL}/actividades/docente/${docenteId}`;
        if (filtroQuimestre) {
            url += `?quimestre_id=${filtroQuimestre}`;
        }
        
        const response = await fetchWithAuth(url);
        const actividades = await response.json();
        
        // Filter by materia-grado if selected
        let filteredActividades = Array.isArray(actividades) ? actividades : [];
        if (filtroAsignacion) {
            const [materiaId, gradoId] = filtroAsignacion.split('-');
            filteredActividades = filteredActividades.filter(a => 
                a.materia_id == materiaId && a.grado_id == gradoId
            );
        }
        
        renderActividades(filteredActividades);
    } catch (error) {
        console.error('Error cargando actividades:', error);
    }
}

function renderActividades(actividades) {
    const tbody = document.getElementById('actividades-table-body');
    tbody.innerHTML = '';
    
    if (actividades.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align: center;">No hay actividades registradas</td></tr>';
        return;
    }
    
    actividades.forEach(act => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${act.quimestre_nombre}</td>
            <td>${act.materia_nombre}</td>
            <td>${act.grado_nombre} ${act.paralelo}</td>
            <td>${act.titulo}</td>
            <td>${act.tipo_actividad}</td>
            <td>${formatDate(act.fecha_entrega)}</td>
            <td>${act.ponderacion}</td>
            <td>
                <button class="btn" onclick="editarActividad(${act.id})">Editar</button>
                <button class="btn btn-eliminar" onclick="eliminarActividad(${act.id})">Eliminar</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function abrirModalActividad(actividad = null) {
    document.getElementById('modal-actividad-title').textContent = actividad ? 'Editar Actividad' : 'Nueva Actividad Formativa';
    document.getElementById('form-actividad').reset();
    document.getElementById('form-actividad').dataset.action = actividad ? 'update' : 'create';
    
    if (actividad) {
        document.getElementById('actividad-id').value = actividad.id;
        document.getElementById('actividad-quimestre').value = actividad.quimestre_id;
        document.getElementById('actividad-materia').value = actividad.materia_id;
        document.getElementById('actividad-grado').value = actividad.grado_id;
        document.getElementById('actividad-titulo').value = actividad.titulo;
        document.getElementById('actividad-descripcion').value = actividad.descripcion || '';
        document.getElementById('actividad-tipo').value = actividad.tipo_actividad;
        document.getElementById('actividad-ponderacion').value = actividad.ponderacion;
        document.getElementById('actividad-fecha-asignacion').value = actividad.fecha_asignacion || '';
        document.getElementById('actividad-fecha-entrega').value = actividad.fecha_entrega || '';
    } else if (currentData.asignacion) {
        document.getElementById('actividad-materia').value = currentData.asignacion.materia_id;
        document.getElementById('actividad-grado').value = currentData.asignacion.grado_id;
        document.getElementById('actividad-quimestre').value = currentData.quimestre;
    }
    
    document.getElementById('modal-actividad').style.display = 'block';
}

async function editarActividad(id) {
    try {
        const response = await fetchWithAuth(`${API_URL}/actividades/${id}`);
        const actividad = await response.json();
        abrirModalActividad(actividad);
    } catch (error) {
        console.error('Error cargando actividad:', error);
    }
}

function fillActivityForm(actividadId) {
    const actividad = currentData.actividades.find(a => a.id === actividadId);
    if (actividad) {
        // Could populate a quick form if needed
        console.log('Actividad:', actividad);
    }
}

async function guardarActividad(e) {
    e.preventDefault();
    
    const actividadData = {
        quimestre_id: parseInt(document.getElementById('actividad-quimestre').value),
        materia_id: parseInt(document.getElementById('actividad-materia').value),
        grado_id: parseInt(document.getElementById('actividad-grado').value),
        titulo: document.getElementById('actividad-titulo').value,
        descripcion: document.getElementById('actividad-descripcion').value,
        tipo_actividad: document.getElementById('actividad-tipo').value,
        ponderacion: parseFloat(document.getElementById('actividad-ponderacion').value),
        fecha_asignacion: document.getElementById('actividad-fecha-asignacion').value || null,
        fecha_entrega: document.getElementById('actividad-fecha-entrega').value || null
    };
    
    try {
        const response = await fetchWithAuth(`${API_URL}/actividades`, {
            method: 'POST',
            body: JSON.stringify(actividadData)
        });
        
        if (response.ok) {
            cerrarModal('modal-actividad');
            await cargarActividades(
                currentData.asignacion?.materia_id,
                currentData.asignacion?.grado_id,
                currentData.quimestre
            );
            await cargarMisActividades();
            renderGradeTable();
        } else {
            alert('Error al guardar actividad');
        }
    } catch (error) {
        console.error('Error guardando actividad:', error);
    }
}

async function eliminarActividad(id) {
    if (confirm('¿Estás seguro de eliminar esta actividad?')) {
        try {
            await fetchWithAuth(`${API_URL}/actividades/${id}`, { method: 'DELETE' });
            await cargarMisActividades();
            if (currentData.asignacion) {
                await cargarActividades(
                    currentData.asignacion.materia_id,
                    currentData.asignacion.grado_id,
                    currentData.quimestre
                );
                renderGradeTable();
            }
        } catch (error) {
            console.error('Error eliminando actividad:', error);
        }
    }
}

// ============================================
// CONFIGURACIÓN DE PESOS
// ============================================

function abrirModalConfigurarPesos() {
    document.getElementById('peso-actividades-form').value = currentData.configPesos.peso_actividades_formativas;
    document.getElementById('peso-examen-form').value = currentData.configPesos.peso_examen;
    document.getElementById('peso-proyecto-form').value = currentData.configPesos.peso_proyecto;
    document.getElementById('modal-pesos').style.display = 'block';
}

async function guardarPesos(e) {
    e.preventDefault();
    
    const pesos = {
        materia_id: currentData.asignacion.materia_id,
        grado_id: currentData.asignacion.grado_id,
        quimestre_id: parseInt(currentData.quimestre),
        peso_actividades_formativas: parseFloat(document.getElementById('peso-actividades-form').value),
        peso_examen: parseFloat(document.getElementById('peso-examen-form').value),
        peso_proyecto: parseFloat(document.getElementById('peso-proyecto-form').value)
    };
    
    // Validate total is 100
    const total = pesos.peso_actividades_formativas + pesos.peso_examen + pesos.peso_proyecto;
    if (total !== 100) {
        alert(`El peso total debe ser 100%. Actual: ${total}%`);
        return;
    }
    
    try {
        const response = await fetchWithAuth(`${API_URL}/configuraciones/pesos`, {
            method: 'POST',
            body: JSON.stringify(pesos)
        });
        
        if (response.ok) {
            cerrarModal('modal-pesos');
            await cargarConfiguracionPesos(
                currentData.asignacion.materia_id,
                currentData.asignacion.grado_id,
                currentData.quimestre
            );
            // Recalculate final grades
            currentData.estudiantes.forEach(est => {
                recalculateFinal(est.matricula_id || est.id);
            });
        } else {
            alert('Error al guardar configuración');
        }
    } catch (error) {
        console.error('Error guardando pesos:', error);
    }
}

async function guardarPesosDefault() {
    alert('Los pesos por defecto se aplican a nuevas configuraciones. Para personalizar, use la opción en el panel de calificaciones.');
}

// ============================================
// RECUPERACIÓN
// ============================================

async function guardarRecuperacion(estudianteId) {
    const input = document.querySelector(`input[data-estudiante="${estudianteId}"][data-tipo="recuperacion"]`);
    if (!input || !input.value) {
        alert('Ingrese la nota de recuperación');
        return;
    }
    
    // Get promedio_quimestral_id
    try {
        const response = await fetchWithAuth(`${API_URL}/calificaciones?estudiante_id=${estudianteId}&materia_id=${currentData.asignacion.materia_id}`);
        const calificaciones = await response.json();
        
        if (Array.isArray(calificaciones) && calificaciones.length === 0) {
            alert('No hay promedio registrado para este estudiante');
            return;
        }
        
        // Get promedios_quimestrales
        const promediosRes = await fetchWithAuth(`${API_URL}/matriculas?estudiante_id=${estudianteId}`);
        const matriculas = await promediosRes.json();
        
        if (Array.isArray(matriculas) && matriculas.length === 0) {
            alert('No se encontró matrícula');
            return;
        }
        
        const promedioRes = await fetchWithAuth(`${API_URL}/promedios/${matriculas[0].id}/${currentData.asignacion.materia_id}/${currentData.quimestre}`);
        const promedioData = await promedioRes.json();
        
        if (!promedioData || !promedioData.id) {
            alert('Primero guarde las calificaciones del examen y proyecto');
            return;
        }
        
        const recoveryResponse = await fetchWithAuth(`${API_URL}/calificaciones/recuperacion`, {
            method: 'POST',
            body: JSON.stringify({
                promedio_quimestral_id: promedioData.id,
                examen_recuperacion: parseFloat(input.value)
            })
        });
        
        if (recoveryResponse.ok) {
            const result = await recoveryResponse.json();
            document.getElementById(`recuperacion-${estudianteId}`).textContent = result.nota_final_recuperacion;
            input.value = '';
        } else {
            alert('Error al guardar recuperación');
        }
    } catch (error) {
        console.error('Error guardando recuperación:', error);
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
