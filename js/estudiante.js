// ============================================
// ESTUDIANTE - JAVASCRIPT
// ============================================

const API_URL = '/api';
let estudianteId = 1; // En una aplicación real, esto vendría del login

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
    info: null,
    calificaciones: null,
    promediosFinales: null
};

// ============================================
// INICIALIZACIÓN
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    // Obtener estudianteId del usuario logueado
    const user = JSON.parse(localStorage.getItem('sga_user') || '{}');
    estudianteId = user.id || 1;
    
    cargarInformacionEstudiante();
    cargarCalificaciones();
    cargarPromediosFinales();
});

// ============================================
// NAVEGACIÓN
// ============================================

function switchTab(tabId, event) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    if (event && event.target) {
        event.target.classList.add('active');
    }
    document.getElementById(tabId).classList.add('active');
}

// ============================================
// INFORMACIÓN DEL ESTUDIANTE
// ============================================

async function cargarInformacionEstudiante() {
    try {
        const response = await fetchWithAuth(`${API_URL}/estudiante/${estudianteId}/info`);
        const data = await response.json();
        
        currentData.info = data;
        
        if (data) {
            // Update header
            document.getElementById('student-name').textContent = `${data.nombres} ${data.apellidos}`;
            document.getElementById('student-avatar').textContent = data.nombres ? data.nombres.charAt(0) : 'E';
            document.getElementById('student-grade').textContent = `${data.grado_nombre} ${data.paralelo} - ${data.nivel_educativo}`;
            
            // Update info cards
            document.getElementById('info-cedula').textContent = data.cedula || '-';
            document.getElementById('info-email').textContent = data.email || '-';
            document.getElementById('info-periodo').textContent = data.periodo_nombre || '-';
            document.getElementById('info-grado').textContent = `${data.grado_nombre || ''} ${data.paralelo || ''} - ${data.nivel_educativo || ''}`;
            document.getElementById('info-matricula').textContent = data.numero_matricula || '-';
        }
    } catch (error) {
        console.error('Error loading student info:', error);
    }
}

// ============================================
// CALIFICACIONES POR QUIMESTRE
// ============================================

async function cargarCalificaciones() {
    try {
        const response = await fetchWithAuth(`${API_URL}/estudiante/${estudianteId}/calificaciones`);
        const data = await response.json();
        
        currentData.calificaciones = data;
        
        if (data && data.calificaciones) {
            renderCalificaciones(data.calificaciones);
            updateSummary(data.calificaciones);
        }
    } catch (error) {
        console.error('Error loading calificaciones:', error);
    }
}

function renderCalificaciones(calificaciones) {
    Object.keys(calificaciones).forEach(quimestreId => {
        const qData = calificaciones[quimestreId];
        const containerId = `calificaciones-q${qData.quimestre.numero}`;
        const container = document.getElementById(containerId);
        
        if (!container) return;
        
        let html = '';
        
        if (qData.materias.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: #666;">No hay calificaciones registradas para este quimestre</p>';
            return;
        }
        
        qData.materias.forEach(materia => {
            html += `<div style="margin-bottom: 20px;">`;
            html += `<h4 style="background: #2c3e50; color: white; padding: 10px;">${materia.nombre}</h4>`;
            html += `<table class="grade-table">`;
            html += `<thead><tr><th>Actividad</th><th>Tipo</th><th>Fecha</th><th>Calificación</th></tr></thead>`;
            html += `<tbody>`;
            
            materia.actividades.forEach(act => {
                html += `<tr>`;
                html += `<td style="text-align: left;">${act.titulo}</td>`;
                html += `<td>${act.tipo_actividad}</td>`;
                html += `<td>${formatDate(act.fecha_entrega)}</td>`;
                html += `<td class="${getGradeClass(act.calificacion)}">${act.calificacion || '-'}</td>`;
                html += `</tr>`;
            });
            
            // Promedio de actividades
            if (materia.promedio) {
                html += `<tr class="promedio">`;
                html += `<td colspan="3" style="text-align: right;">Promedio Actividades (70%):</td>`;
                html += `<td>${materia.promedio}</td>`;
                html += `</tr>`;
            }
            
            // Examen y Proyecto
            const promedio = qData.promedios[materia.nombre];
            if (promedio) {
                html += `<tr>`;
                html += `<td colspan="3" style="text-align: right;">Examen (20%):</td>`;
                html += `<td class="${getGradeClass(promedio.examen)}">${promedio.examen || '-'}</td>`;
                html += `</tr>`;
                html += `<tr>`;
                html += `<td colspan="3" style="text-align: right;">Proyecto Final (10%):</td>`;
                html += `<td class="${getGradeClass(promedio.proyecto)}">${promedio.proyecto || '-'}</td>`;
                html += `</tr>`;
                html += `<tr class="final">`;
                html += `<td colspan="3" style="text-align: right;">Nota Final:</td>`;
                html += `<td>${promedio.promedio_final || '-'}</td>`;
                html += `</tr>`;
                
                // Recuperación
                const recuperacion = qData.recuperaciones[promedio.materia_id];
                if (recuperacion && recuperacion.nota_final_recuperacion) {
                    html += `<tr style="background: #d7bde2;">`;
                    html += `<td colspan="3" style="text-align: right;">Recuperación:</td>`;
                    html += `<td>${recuperacion.nota_final_recuperacion}</td>`;
                    html += `</tr>`;
                }
            }
            
            html += `</tbody></table></div>`;
        });
        
        container.innerHTML = html;
    });
}

function updateSummary(calificaciones) {
    let totalActividades = 0;
    let sumaPromedios = 0;
    let materiasConPromedio = 0;
    
    Object.values(calificaciones).forEach(qData => {
        qData.materias.forEach(materia => {
            if (materia.promedio) {
                totalActividades++;
                sumaPromedios += parseFloat(materia.promedio);
                materiasConPromedio++;
            }
        });
    });
    
    const promedioGeneral = materiasConPromedio > 0 ? (sumaPromedios / materiasConPromedio).toFixed(2) : '-';
    document.getElementById('summary-promedio').textContent = promedioGeneral;
    document.getElementById('summary-actividades').textContent = totalActividades;
}

// ============================================
// PROMEDIOS FINALES ANUALES
// ============================================

async function cargarPromediosFinales() {
    try {
        const response = await fetchWithAuth(`${API_URL}/estudiante/${estudianteId}/promedios-finales`);
        const data = await response.json();
        
        currentData.promediosFinales = data;
        renderPromediosAnuales(data);
    } catch (error) {
        console.error('Error loading promedios finales:', error);
    }
}

function renderPromediosAnuales(promedios) {
    const container = document.getElementById('promedio-anual');
    
    const promediosArray = Array.isArray(promedios) ? promedios : [];
    if (!promedios || promediosArray.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #666;">No hay promedios finales registrados</p>';
        return;
    }
    
    let html = '<table class="grade-table">';
    html += '<thead><tr><th>Materia</th>';
    
    // Add quimestre columns
    if (promedios[0] && promedios[0].quimestres) {
        promedios[0].quimestres.forEach((q, index) => {
            html += `<th class="quimestre-header">Q${index + 1}</th>`;
        });
    }
    
    html += '<th class="final">Promedio Anual</th></tr></thead>';
    html += '<tbody>';
    
    promedios.forEach(materia => {
        html += `<tr>`;
        html += `<td style="text-align: left; font-weight: bold;">${materia.materia}</td>`;
        
        materia.quimestres.forEach(q => {
            html += `<td class="${getGradeClass(q.nota_final)}">${q.nota_final || '-'}</td>`;
        });
        
        html += `<td class="final">${materia.promedio_anual || '-'}</td>`;
        html += `</tr>`;
    });
    
    html += '</tbody></table>';
    container.innerHTML = html;
}

// ============================================
// GENERAR PDF
// ============================================

async function generarPDF() {
    // Show loading
    const btn = document.querySelector('.btn-download');
    const originalText = btn.innerHTML;
    btn.innerHTML = 'Generando PDF...';
    btn.disabled = true;
    
    try {
        // Prepare PDF content
        const pdfContent = document.getElementById('pdf-template');
        const data = currentData;
        
        // Populate PDF template
        if (data.info) {
            document.getElementById('pdf-student-name').textContent = `${data.info.nombres} ${data.info.apellidos}`;
            document.getElementById('pdf-cedula').textContent = data.info.cedula || '-';
            document.getElementById('pdf-periodo').textContent = `${data.info.periodo_nombre} (${data.info.anio_escolar})`;
            document.getElementById('pdf-grado').textContent = `${data.info.grado_nombre} ${data.info.paralelo} - ${data.info.nivel_educativo}`;
            document.getElementById('pdf-matricula').textContent = data.info.numero_matricula || '-';
        }
        
        document.getElementById('pdf-fecha').textContent = new Date().toLocaleDateString('es-EC');
        
        // Build calificaciones table for PDF
        let calificacionesHTML = '';
        
        if (data.calificaciones && data.calificaciones.calificaciones) {
            Object.values(data.calificaciones.calificaciones).forEach(qData => {
                calificacionesHTML += `<h3>${qData.quimestre.nombre}</h3>`;
                
                qData.materias.forEach(materia => {
                    calificacionesHTML += `<h4>${materia.nombre}</h4>`;
                    calificacionesHTML += `<table style="width: 100%; border-collapse: collapse; margin-bottom: 15px;">`;
                    calificacionesHTML += `<thead><tr style="background: #3498db; color: white;"><th>Actividad</th><th>Calificación</th></tr></thead>`;
                    calificacionesHTML += `<tbody>`;
                    
                    materia.actividades.forEach(act => {
                        calificacionesHTML += `<tr><td style="border: 1px solid #ddd; padding: 8px;">${act.titulo}</td><td style="border: 1px solid #ddd; padding: 8px; text-align: center;">${act.calificacion || '-'}</td></tr>`;
                    });
                    
                    if (materia.promedio) {
                        calificacionesHTML += `<tr style="background: #27ae60; color: white;"><td style="border: 1px solid #ddd; padding: 8px; text-align: right;">Promedio:</td><td style="border: 1px solid #ddd; padding: 8px; text-align: center;">${materia.promedio}</td></tr>`;
                    }
                    
                    const promedio = qData.promedios[materia.nombre];
                    if (promedio && promedio.promedio_final) {
                        calificacionesHTML += `<tr style="background: #f39c12; color: white;"><td style="border: 1px solid #ddd; padding: 8px; text-align: right;">Nota Final:</td><td style="border: 1px solid #ddd; padding: 8px; text-align: center;">${promedio.promedio_final}</td></tr>`;
                    }
                    
                    calificacionesHTML += `</tbody></table>`;
                });
            });
        }
        
        document.getElementById('pdf-calificaciones').innerHTML = calificacionesHTML;
        
        // Show template for PDF generation
        pdfContent.style.display = 'block';
        
        // Generate PDF
        const opt = {
            margin: 10,
            filename: `reporte_calificaciones_${data.info?.nombres || 'estudiante'}_${new Date().toISOString().split('T')[0]}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2 },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };
        
        await html2pdf().set(opt).from(pdfContent).save();
        
        // Hide template
        pdfContent.style.display = 'none';
        
        alert('PDF descargado exitosamente');
    } catch (error) {
        console.error('Error generating PDF:', error);
        alert('Error al generar PDF. Por favor intente nuevamente.');
    } finally {
        // Restore button
        btn.innerHTML = originalText;
        btn.disabled = false;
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

function getGradeClass(calificacion) {
    if (!calificacion) return '';
    const nota = parseFloat(calificacion);
    if (nota >= 9) return 'excelente';
    if (nota >= 7) return 'muy-bueno';
    if (nota >= 5) return 'aceptable';
    return 'insuficiente';
}
