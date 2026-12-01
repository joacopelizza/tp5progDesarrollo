(function () {
  'use strict';

  var consultar = window.OrigenGraphQL.consultar;
  var sesion = null;
  var detener = false;
  var OP = {
    yo: 'query UsuarioBarra { yo { id usuario rol } }',
    login: 'mutation LoginBarra($usuario: String!, $contrasena: String!) { login(usuario: $usuario, contrasena: $contrasena) { id usuario rol } }',
    cola: 'query ColaBarra { pendientes: pedidos(estado: PENDIENTE, limit: 50) { id estado creadoEn mesa { numero } items { cantidad subtotal producto { nombre } } } enPreparacion: pedidos(estado: EN_PREPARACION, limit: 50) { id estado creadoEn mesa { numero } items { cantidad subtotal producto { nombre } } } }',
    estado: 'mutation AvanzarPedidoBarra($id: ID!, $estado: EstadoPedido!) { cambiarEstadoPedido(id: $id, estado: $estado) { id estado } }',
  };

  function $(selector) { return document.querySelector(selector); }

  function mostrarError(mensaje) {
    $('#error-barra').textContent = mensaje;
  }

  function crearPedido(pedido) {
    var tarjeta = document.createElement('article');
    tarjeta.className = 'card';
    var titulo = document.createElement('h2');
    titulo.textContent = 'Pedido #' + pedido.id + ' · ' + pedido.estado;
    var mesa = document.createElement('p');
    mesa.textContent = pedido.mesa ? 'Mesa ' + pedido.mesa.numero : 'Retiro en barra';
    var lista = document.createElement('ul');
    pedido.items.forEach(function (item) {
      var fila = document.createElement('li');
      fila.textContent = item.cantidad + ' × ' + item.producto.nombre;
      lista.appendChild(fila);
    });
    var boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'btn btn-primary';
    boton.dataset.pedido = pedido.id;
    boton.dataset.estado = pedido.estado === 'PENDIENTE' ? 'EN_PREPARACION' : 'LISTO';
    boton.textContent = pedido.estado === 'PENDIENTE' ? 'Empezar preparación' : 'Marcar listo';
    tarjeta.append(titulo, mesa, lista, boton);
    return tarjeta;
  }

  function cargarCola() {
    if (!sesion || !['ADMIN', 'BARISTA', 'MOZO'].includes(sesion.rol)) return;
    consultar(OP.cola).then(function (respuesta) {
      if (!respuesta.ok) {
        $('#cola-pedidos').textContent = respuesta.error || 'No se pudo cargar la cola.';
        return;
      }
      var contenedor = $('#cola-pedidos');
      contenedor.replaceChildren();
      var pedidos = (respuesta.data.pendientes || []).concat(respuesta.data.enPreparacion || []);
      if (pedidos.length === 0) {
        contenedor.textContent = 'No hay pedidos pendientes.';
        return;
      }
      pedidos.forEach(function (pedido) { contenedor.appendChild(crearPedido(pedido)); });
    });
  }

  function avanzar(evento) {
    var boton = evento.target.closest('button[data-pedido]');
    if (!boton) return;
    boton.disabled = true;
    consultar(OP.estado, { id: boton.dataset.pedido, estado: boton.dataset.estado }).then(function (respuesta) {
      if (!respuesta.ok) mostrarError(respuesta.error || 'No se pudo cambiar el estado.');
      cargarCola();
    });
  }

  function iniciarSesion(evento) {
    evento.preventDefault();
    consultar(OP.login, {
      usuario: $('#usuario-barra').value,
      contrasena: $('#contrasena-barra').value,
    }).then(function (respuesta) {
      if (!respuesta.ok) {
        mostrarError(respuesta.error || 'No se pudo iniciar sesión.');
        return;
      }
      sesion = respuesta.data.login;
      activarSesion();
    });
  }

  function activarSesion() {
    var habilitado = sesion && ['ADMIN', 'BARISTA', 'MOZO'].includes(sesion.rol);
    $('#login-barra').hidden = Boolean(sesion);
    $('#estado-sesion-barra').textContent = habilitado
      ? 'Sesión de ' + sesion.usuario + ' · actualización cada 10 segundos.'
      : 'Esta pantalla requiere una cuenta del personal de cafetería.';
    if (habilitado) cargarCola();
  }

  function iniciar() {
    $('#login-barra').addEventListener('submit', iniciarSesion);
    $('#cola-pedidos').addEventListener('click', avanzar);
    consultar(OP.yo).then(function (respuesta) {
      sesion = respuesta.ok ? respuesta.data.yo : null;
      if (!sesion) $('#login-barra').hidden = false;
      else activarSesion();
    });
    window.setInterval(function () {
      if (!detener) cargarCola();
    }, 10_000);
    window.addEventListener('pagehide', function () { detener = true; });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
