const CLAVE_TOKEN = 'connexo_admin_token';

const vistaLogin = document.getElementById('vista-login');
const vistaPanel = document.getElementById('vista-panel');
const formLogin = document.getElementById('form-login');
const errorLogin = document.getElementById('error-login');
const btnLogin = document.getElementById('btn-login');

const cuerpoConsultas = document.getElementById('cuerpo-consultas');
const panelDetalle = document.getElementById('panel-detalle');
const panelEstado = document.getElementById('panel-estado');

const filtroEstado = document.getElementById('filtro-estado');
const filtroFecha = document.getElementById('filtro-fecha');
const filtroBusqueda = document.getElementById('filtro-busqueda');
const btnLimpiarFiltros = document.getElementById('btn-limpiar-filtros');
const btnRecargar = document.getElementById('btn-recargar');
const btnLogout = document.getElementById('btn-logout');

let consultasCache = [];
let consultaSeleccionadaId = null;

function escaparHTML(texto) {
  const div = document.createElement('div');
  div.textContent = texto ?? '';
  return div.innerHTML;
}

function obtenerToken() {
  return sessionStorage.getItem(CLAVE_TOKEN);
}

function guardarToken(token) {
  sessionStorage.setItem(CLAVE_TOKEN, token);
}

function borrarToken() {
  sessionStorage.removeItem(CLAVE_TOKEN);
}

function mostrarVistaLogin(mensajeError = '') {
  vistaPanel.classList.add('oculto');
  vistaLogin.classList.remove('oculto');

  if (mensajeError) {
    errorLogin.className = 'estado-envio error';
    errorLogin.textContent = mensajeError;
  } else {
    errorLogin.className = 'estado-envio';
    errorLogin.textContent = '';
  }
}

function mostrarVistaPanel() {
  vistaLogin.classList.add('oculto');
  vistaPanel.classList.remove('oculto');
  errorLogin.className = 'estado-envio';
  errorLogin.textContent = '';
}

function formatearFecha(fechaTexto) {
  if (!fechaTexto) return '';
  const fecha = new Date(fechaTexto);
  if (Number.isNaN(fecha.getTime())) return String(fechaTexto);
  return fecha.toLocaleString('es-AR', {
    dateStyle: 'short',
    timeStyle: 'short'
  });
}

function obtenerFechaISO(fechaTexto) {
  if (!fechaTexto) return '';
  const fecha = new Date(fechaTexto);
  if (Number.isNaN(fecha.getTime())) return '';
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
}

function obtenerConsultasFiltradas() {
  const estadoSeleccionado = filtroEstado.value;
  const fechaSeleccionada = filtroFecha.value;
  const textoBusqueda = filtroBusqueda.value.trim().toLowerCase();

  return consultasCache.filter((consulta) => {
    const estaLeida = Boolean(consulta.leida);

    if (estadoSeleccionado === 'leidas' && !estaLeida) return false;
    if (estadoSeleccionado === 'no-leidas' && estaLeida) return false;

    if (fechaSeleccionada) {
      const fechaConsulta = obtenerFechaISO(consulta.fecha);
      if (fechaConsulta !== fechaSeleccionada) return false;
    }

    if (textoBusqueda) {
      const nombre = (consulta.nombre || '').toLowerCase();
      const email = (consulta.email || '').toLowerCase();
      if (!nombre.includes(textoBusqueda) && !email.includes(textoBusqueda)) {
        return false;
      }
    }

    return true;
  });
}

function renderizarTabla() {
  const lista = obtenerConsultasFiltradas();
  cuerpoConsultas.innerHTML = '';

  const totalNoLeidas = consultasCache.filter((c) => !Boolean(c.leida)).length;
  panelEstado.textContent = `Total: ${consultasCache.length} | No leídas: ${totalNoLeidas} | Mostrando: ${lista.length}`;

  if (lista.length === 0) {
    cuerpoConsultas.innerHTML = '<tr><td colspan="5">No hay consultas que coincidan con el filtro.</td></tr>';
    return;
  }

  lista.forEach((consulta) => {
    const estaLeida = Boolean(consulta.leida);
    const fila = document.createElement('tr');
    if (!estaLeida) {
      fila.classList.add('fila-no-leida');
    }

    fila.innerHTML = `
      <td>${escaparHTML(consulta.nombre)}</td>
      <td>${escaparHTML(consulta.email)}</td>
      <td>${escaparHTML(consulta.asunto)}</td>
      <td>${formatearFecha(consulta.fecha)}</td>
      <td>
        <span class="badge-estado ${estaLeida ? 'badge-leida' : 'badge-no-leida'}">
          ${estaLeida ? 'Leída' : 'No leída'}
        </span>
      </td>
    `;

    fila.addEventListener('click', () => {
      verDetalleConsulta(consulta.id);
    });

    cuerpoConsultas.appendChild(fila);
  });
}

function renderizarDetalle(consulta) {
  consultaSeleccionadaId = consulta.id;
  const estaLeida = Boolean(consulta.leida);

  panelDetalle.innerHTML = `
    <h2>Detalle de la consulta #${consulta.id}</h2>
    <div class="detalle-item"><strong>Nombre:</strong> ${escaparHTML(consulta.nombre)}</div>
    <div class="detalle-item"><strong>Email:</strong> ${escaparHTML(consulta.email)}</div>
    <div class="detalle-item"><strong>Teléfono:</strong> ${escaparHTML(consulta.telefono || 'No informado')}</div>
    <div class="detalle-item"><strong>Servicio:</strong> ${escaparHTML(consulta.servicio_nombre || 'Sin especificar')}</div>
    <div class="detalle-item"><strong>Asunto:</strong> ${escaparHTML(consulta.asunto)}</div>
    <div class="detalle-item"><strong>Fecha:</strong> ${formatearFecha(consulta.fecha)}</div>
    <div class="detalle-item">
      <strong>Estado:</strong>
      <span class="badge-estado ${estaLeida ? 'badge-leida' : 'badge-no-leida'}">
        ${estaLeida ? 'Leída' : 'No leída'}
      </span>
    </div>
    <div class="detalle-mensaje">${escaparHTML(consulta.mensaje)}</div>
    <button type="button" id="btn-cambiar-leida" class="btn btn-primario">
      ${estaLeida ? 'Marcar como no leída' : 'Marcar como leída'}
    </button>
  `;

  document.getElementById('btn-cambiar-leida').addEventListener('click', () => {
    cambiarEstadoLeida(consulta.id, !estaLeida);
  });
}

async function cargarConsultas() {
  const token = obtenerToken();
  if (!token) {
    mostrarVistaLogin();
    return;
  }

  cuerpoConsultas.innerHTML = '<tr><td colspan="5">Cargando consultas...</td></tr>';

  try {
    const respuesta = await fetch('/api/consultas', {
      headers: {
        'x-admin-auth': token
      }
    });

    if (respuesta.status === 401) {
      borrarToken();
      mostrarVistaLogin('Tu sesión expiró o no es válida. Volvé a iniciar sesión.');
      return;
    }

    if (!respuesta.ok) {
      throw new Error('Error al obtener las consultas.');
    }

    consultasCache = await respuesta.json();
    mostrarVistaPanel();
    renderizarTabla();

    if (consultaSeleccionadaId !== null) {
      const actualizada = consultasCache.find((c) => c.id === consultaSeleccionadaId);
      if (actualizada) {
        renderizarDetalle(actualizada);
      }
    }
  } catch (error) {
    cuerpoConsultas.innerHTML = `<tr><td colspan="5" class="campo-error">${error.message}</td></tr>`;
  }
}

async function verDetalleConsulta(id) {
  const token = obtenerToken();
  if (!token) {
    mostrarVistaLogin();
    return;
  }

  try {
    const respuesta = await fetch(`/api/consultas/${id}`, {
      headers: {
        'x-admin-auth': token
      }
    });

    if (respuesta.status === 401) {
      borrarToken();
      mostrarVistaLogin('Sesión no autorizada.');
      return;
    }

    if (!respuesta.ok) {
      throw new Error('No se pudo cargar el detalle de la consulta.');
    }

    const consulta = await respuesta.json();
    renderizarDetalle(consulta);
  } catch (error) {
    panelDetalle.innerHTML = `<p class="campo-error">${error.message}</p>`;
  }
}

async function cambiarEstadoLeida(id, nuevoEstadoLeida) {
  const token = obtenerToken();
  if (!token) {
    mostrarVistaLogin();
    return;
  }

  try {
    const respuesta = await fetch(`/api/consultas/${id}/leida`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-auth': token
      },
      body: JSON.stringify({ leida: nuevoEstadoLeida })
    });

    if (respuesta.status === 401) {
      borrarToken();
      mostrarVistaLogin('Sesión no autorizada.');
      return;
    }

    if (!respuesta.ok) {
      throw new Error('No se pudo actualizar el estado.');
    }

    await cargarConsultas();
  } catch (error) {
    alert(error.message);
  }
}

formLogin.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  errorLogin.className = 'estado-envio';
  errorLogin.textContent = '';

  const usuario = document.getElementById('usuario').value.trim();
  const password = document.getElementById('password').value;

  btnLogin.disabled = true;
  btnLogin.textContent = 'Ingresando...';

  try {
    const respuesta = await fetch('/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ usuario, password })
    });

    const datos = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(datos.error || 'Credenciales incorrectas.');
    }

    guardarToken(datos.token);
    formLogin.reset();
    await cargarConsultas();
  } catch (error) {
    errorLogin.className = 'estado-envio error';
    errorLogin.textContent = error.message;
  } finally {
    btnLogin.disabled = false;
    btnLogin.textContent = 'Iniciar sesión';
  }
});

btnLogout.addEventListener('click', async () => {
  const token = obtenerToken();
  if (token) {
    try {
      await fetch('/api/logout', {
        method: 'POST',
        headers: {
          'x-admin-auth': token
        }
      });
    } catch (error) {
    }
  }

  borrarToken();
  consultaSeleccionadaId = null;
  consultasCache = [];
  panelDetalle.innerHTML = `
    <h2>Detalle de la consulta</h2>
    <p style="color: var(--texto-secundario); font-size: 0.92rem;">
      Hacé clic en una fila de la tabla para leer el mensaje completo y cambiar su estado.
    </p>
  `;
  mostrarVistaLogin();
});

filtroEstado.addEventListener('change', renderizarTabla);
filtroFecha.addEventListener('change', renderizarTabla);
filtroBusqueda.addEventListener('input', renderizarTabla);

btnLimpiarFiltros.addEventListener('click', () => {
  filtroEstado.value = 'todas';
  filtroFecha.value = '';
  filtroBusqueda.value = '';
  renderizarTabla();
});

btnRecargar.addEventListener('click', cargarConsultas);

cargarConsultas();