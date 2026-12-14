const serviciosLista = document.getElementById('servicios-lista');
const selectServicio = document.getElementById('servicio_id');
const formConsulta = document.getElementById('form-consulta');
const estadoEnvio = document.getElementById('estado-envio');
const btnEnviar = document.getElementById('btn-enviar');

function formatearPrecio(precio) {
  if (precio === null || precio === undefined || precio === '') {
    return 'Consultar';
  }
  const numero = Number(precio);
  if (Number.isNaN(numero)) {
    return 'Consultar';
  }
  return `$${numero.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

async function cargarServicios() {
  try {
    const respuesta = await fetch('/api/servicios');
    if (!respuesta.ok) {
      throw new Error('No se pudieron cargar los servicios.');
    }

    const servicios = await respuesta.json();
    serviciosLista.innerHTML = '';

    selectServicio.innerHTML = '<option value="">-- Seleccionar un servicio (opcional) --</option>';

    if (servicios.length === 0) {
      serviciosLista.innerHTML = '<p>No hay servicios cargados por el momento.</p>';
      return;
    }

    servicios.forEach((servicio) => {
      const tarjeta = document.createElement('article');
      tarjeta.className = 'servicio-card';

      const claseIcono = servicio.icono ? servicio.icono : 'bi-gear';
      const precioTexto = formatearPrecio(servicio.precio);

      tarjeta.innerHTML = `
        <div>
          <div class="servicio-icono">
            <i class="bi ${claseIcono}" aria-hidden="true"></i>
          </div>
          <h3>${servicio.nombre}</h3>
          <p>${servicio.descripcion}</p>
        </div>
        <div class="servicio-pie">
          <span class="servicio-precio">${precioTexto}</span>
          <a href="#contacto" class="btn-pequeno" data-servicio-id="${servicio.id}">Consultar</a>
        </div>
      `;

      const enlaceConsultar = tarjeta.querySelector('.btn-pequeno');
      enlaceConsultar.addEventListener('click', () => {
        selectServicio.value = String(servicio.id);
      });

      serviciosLista.appendChild(tarjeta);

      const opcion = document.createElement('option');
      opcion.value = String(servicio.id);
      opcion.textContent = servicio.nombre;
      selectServicio.appendChild(opcion);
    });
  } catch (error) {
    serviciosLista.innerHTML = `<p class="campo-error">Error al cargar servicios: ${error.message}</p>`;
  }
}

function limpiarErrores() {
  document.getElementById('error-nombre').textContent = '';
  document.getElementById('error-email').textContent = '';
  document.getElementById('error-telefono').textContent = '';
  document.getElementById('error-servicio').textContent = '';
  document.getElementById('error-asunto').textContent = '';
  document.getElementById('error-mensaje').textContent = '';
  estadoEnvio.className = 'estado-envio';
  estadoEnvio.textContent = '';
}

function validarFormulario(datos) {
  let esValido = true;
  const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!datos.nombre.trim()) {
    document.getElementById('error-nombre').textContent = 'El nombre es obligatorio.';
    esValido = false;
  }

  if (!datos.email.trim()) {
    document.getElementById('error-email').textContent = 'El correo electrónico es obligatorio.';
    esValido = false;
  } else if (!regexEmail.test(datos.email.trim())) {
    document.getElementById('error-email').textContent = 'Ingresá un correo electrónico válido.';
    esValido = false;
  }

  if (!datos.asunto.trim()) {
    document.getElementById('error-asunto').textContent = 'El asunto es obligatorio.';
    esValido = false;
  }

  if (!datos.mensaje.trim()) {
    document.getElementById('error-mensaje').textContent = 'El mensaje es obligatorio.';
    esValido = false;
  } else if (datos.mensaje.trim().length < 10) {
    document.getElementById('error-mensaje').textContent = 'El mensaje debe tener al menos 10 caracteres.';
    esValido = false;
  }

  return esValido;
}

formConsulta.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  limpiarErrores();

  const datos = {
    nombre: document.getElementById('nombre').value,
    email: document.getElementById('email').value,
    telefono: document.getElementById('telefono').value,
    servicio_id: selectServicio.value ? Number(selectServicio.value) : null,
    asunto: document.getElementById('asunto').value,
    mensaje: document.getElementById('mensaje').value
  };

  if (!validarFormulario(datos)) {
    estadoEnvio.className = 'estado-envio error';
    estadoEnvio.textContent = 'Revisá los campos marcados antes de enviar.';
    return;
  }

  btnEnviar.disabled = true;
  btnEnviar.textContent = 'Enviando...';

  try {
    const respuesta = await fetch('/api/consultas', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(datos)
    });

    const resultado = await respuesta.json();

    if (!respuesta.ok) {
      throw new Error(resultado.error || 'No se pudo enviar la consulta.');
    }

    estadoEnvio.className = 'estado-envio exito';
    estadoEnvio.textContent = '¡Consulta enviada con éxito! Pronto nos pondremos en contacto.';
    formConsulta.reset();
  } catch (error) {
    estadoEnvio.className = 'estado-envio error';
    estadoEnvio.textContent = error.message;
  } finally {
    btnEnviar.disabled = false;
    btnEnviar.textContent = 'Enviar consulta';
  }
});

cargarServicios();