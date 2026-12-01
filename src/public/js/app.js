(function () {
  'use strict';

  var CARRITO_KEY = 'origen.carrito';
  var consultar = window.OrigenGraphQL.consultar;
  var sesionCliente = null;
  var OPERACIONES = {
    productos: 'query ProductosMenu($filtro: FiltroProductos, $limit: Int = 50) { productos(filtro: $filtro, limit: $limit) { id tipo nombre descripcion tamanio variedad { nombre } precio } }',
    resenas: 'query ResenasPublicas { resenas { id autor texto puntaje creadaEn } }',
    crearPedido: 'mutation CrearPedido($input: NuevoPedidoInput!) { crearPedido(input: $input) { id estado total mesa { numero } } }',
    crearResena: 'mutation CrearResena($texto: String!, $puntaje: Int!) { crearResena(texto: $texto, puntaje: $puntaje) { id autor texto puntaje creadaEn } }',
    login: 'mutation LoginCliente($usuario: String!, $contrasena: String!) { login(usuario: $usuario, contrasena: $contrasena) { id usuario rol } }',
    logout: 'mutation LogoutCliente { logout }',
    yo: 'query UsuarioActual { yo { id usuario rol } }',
  };

  var estado = {
    tipo: '',
    variedad: '',
    q: '',
    carrito: cargarCarrito(),
  };

  function $(sel) { return document.querySelector(sel); }

  function money(valor) {
    var n = Number(valor || 0);
    return n.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
  }

  function raw(valor) {
    return String(valor == null ? '' : valor).replace(/[&<>"']/g, function (caracter) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      }[caracter];
    });
  }

  function renderHtml(elemento, html) {
    var rango = document.createRange();
    rango.selectNodeContents(elemento);
    elemento.replaceChildren(rango.createContextualFragment(html));
  }

  function guardarCarrito() {
    try {
      localStorage.setItem(CARRITO_KEY, JSON.stringify(estado.carrito));
    } catch (e) { /* almacenamiento no disponible */ }
  }

  function cargarCarrito() {
    try {
      return JSON.parse(localStorage.getItem(CARRITO_KEY)) || [];
    } catch (e) {
      return [];
    }
  }

  function filtrosCatalogo() {
    return {
      tipo: estado.tipo ? estado.tipo.toUpperCase() : null,
      origen: estado.variedad || null,
      texto: estado.q || null,
    };
  }

  function cargarProductos() {
    return consultar(OPERACIONES.productos, { filtro: filtrosCatalogo(), limit: 50 }).then(function (resp) {
      if (!resp.ok) {
        renderErrorProductos(resp.error);
        return;
      }
      renderProductos(resp.data.productos);
      renderResultado({ q: estado.q }, resp.data.productos.length);
    });
  }

  function renderProductos(productos) {
    var grid = $('#productos-grid');

    if (!productos || productos.length === 0) {
      renderHtml(grid, '<p class="empty">No encontramos productos con esos filtros.</p>');
      return;
    }

    renderHtml(grid, productos.map(function (p) {
      window.__productos[p.id] = p;
      var tags = '<span class="tag">' + raw(p.tipo) + '</span>';
      if (p.variedad) tags += '<span class="tag tag-origen">' + raw(p.variedad.nombre) + '</span>';
      if (p.tamanio) tags += '<span class="tag">' + raw(p.tamanio) + '</span>';

      return '' +
        '<article class="product-card">' +
        '  <div class="product-top">' +
        '    <h3 class="product-name">' + raw(p.nombre) + '</h3>' +
        '    <span class="product-price">' + money(p.precio) + '</span>' +
        '  </div>' +
        '  <div class="product-tags">' + tags + '</div>' +
        '  <p class="product-desc">' + raw(p.descripcion) + '</p>' +
        '  <button class="btn btn-ghost btn-agregar" data-id="' + raw(p.id) + '">Agregar</button>' +
        '</article>';
    }).join(''));
  }

  function renderResultado(filtros, total) {
    var el = $('#resultado-busqueda');
    if (filtros && filtros.q) {
      renderHtml(el, 'Resultados para <strong>' + raw(filtros.q) + '</strong> — ' + total + ' producto(s)');
    } else {
      el.textContent = total + ' producto(s) en el menú';
    }
  }

  function renderErrorProductos(mensaje) {
    var error = document.createElement('p');
    error.className = 'empty';
    error.textContent = 'No se pudo cargar el menu: ' + (mensaje || 'error desconocido');
    $('#productos-grid').replaceChildren(error);
  }

  function agregarAlCarrito(productoId) {
    var existente = null;
    for (var i = 0; i < estado.carrito.length; i++) {
      if (String(estado.carrito[i].id) === String(productoId)) existente = estado.carrito[i];
    }
    if (existente) {
      existente.cantidad += 1;
    } else {
      estado.carrito.push({
        id: productoId,
        nombre: window.__productos[productoId] ? window.__productos[productoId].nombre : 'Producto',
        precio: window.__productos[productoId] ? window.__productos[productoId].precio : 0,
        cantidad: 1,
      });
    }
    guardarCarrito();
    recuperarSesionCliente();
    renderCarrito();
  }

  function cambiarCantidad(indice, delta) {
    var item = estado.carrito[indice];
    if (!item) return;
    item.cantidad += delta;
    if (item.cantidad <= 0) estado.carrito.splice(indice, 1);
    guardarCarrito();
    renderCarrito();
  }

  function quitarDelCarrito(indice) {
    estado.carrito.splice(indice, 1);
    guardarCarrito();
    renderCarrito();
  }

  function renderCarrito() {
    var cont = $('#carrito');
    var lista = $('#resumen-carrito');
    var cantidadTotal = 0;

    if (estado.carrito.length === 0) {
      renderHtml(cont, '<p class="empty">El carrito está vacío.</p>');
      lista.replaceChildren();
      $('#resumen-total').textContent = 'Se calcula al enviar';
      return;
    }

    renderHtml(cont, estado.carrito.map(function (item, i) {
      cantidadTotal += item.cantidad;
      return '' +
        '<div class="cart-item">' +
        '  <div>' +
        '    <div class="cart-item-name">' + raw(item.nombre) + '</div>' +
        '    <div class="cart-item-meta">' + money(item.precio) + ' c/u</div>' +
        '  </div>' +
        '  <div class="qty-control">' +
        '    <button type="button" data-acc="menos" data-i="' + i + '">&minus;</button>' +
        '    <span>' + item.cantidad + '</span>' +
        '    <button type="button" data-acc="mas" data-i="' + i + '">+</button>' +
        '  </div>' +
        '  <div>' +
        '    <div class="cart-item-price">' + item.cantidad + ' unidades</div>' +
        '    <button type="button" class="link-danger" data-acc="quitar" data-i="' + i + '">Quitar</button>' +
        '  </div>' +
        '</div>';
    }).join(''));

    renderHtml(lista, estado.carrito.map(function (item) {
      return '<li><span>' + raw(item.nombre) + ' × ' + item.cantidad + '</span><span>' +
        money(item.precio) + ' c/u</span></li>';
    }).join(''));

    $('#resumen-total').textContent = cantidadTotal + ' unidades · total se calcula al enviar';
  }

  function enviarPedido(evento) {
    evento.preventDefault();
    var feedback = $('#pedido-feedback');
    feedback.className = 'form-feedback';
    feedback.textContent = 'Enviando...';

    consultar(OPERACIONES.crearPedido, { input: {
      mesaId: $('#pedido-mesa').value ? Number($('#pedido-mesa').value) : null,
      items: estado.carrito.map(function (item) {
        return { productoId: String(item.id), cantidad: item.cantidad };
      }),
    } }).then(function (respuesta) {
      if (!respuesta.ok) {
        feedback.className = 'form-feedback is-error';
        feedback.textContent = 'No pudimos enviar el pedido: ' + (respuesta.error || 'error desconocido');
        return;
      }
      var pedido = respuesta.data.crearPedido;
      feedback.className = 'form-feedback is-ok';
      feedback.textContent = 'Pedido #' + pedido.id + ' recibido. Total ' + money(pedido.total) +
        (pedido.mesa ? '. Mesa ' + pedido.mesa.numero + '.' : '. Retiro en barra.');
      estado.carrito = [];
      guardarCarrito();
      renderCarrito();
      $('#form-pedido').reset();
    });
  }

  function cargarRese\u00f1as() {
    return consultar(OPERACIONES.resenas).then(function (respuesta) {
      var contenedor = $('#lista-resenas');
      var resenas = respuesta.data.resenas || [];
      if (!respuesta.ok || resenas.length === 0) {
        renderHtml(contenedor, '<p class="empty">Todavia no hay resenas.</p>');
        return;
      }
      renderHtml(contenedor, resenas.map(function (resena) {
        var estrellas = '';
        for (var indice = 0; indice < Number(resena.puntaje || 0); indice += 1) estrellas += '\u2605';
        return '<article class="review"><div class="review-head"><span class="review-author">' + raw(resena.autor) +
          '</span><span class="review-stars">' + estrellas + '</span></div><p class="review-text">' +
          raw(resena.texto) + '</p></article>';
      }).join(''));
    });
  }

  function enviarRese\u00f1a(evento) {
    evento.preventDefault();
    var feedback = $('#resena-feedback');
    feedback.className = 'form-feedback';
    feedback.textContent = 'Publicando...';

    consultar(OPERACIONES.crearResena, {
      texto: $('#resena-texto').value,
      puntaje: Number($('#resena-calificacion').value),
    }).then(function (respuesta) {
      if (!respuesta.ok) {
        feedback.className = 'form-feedback is-error';
        feedback.textContent = 'No se pudo publicar: ' + (respuesta.error || 'error desconocido');
        return;
      }
      feedback.className = 'form-feedback is-ok';
      feedback.textContent = 'Gracias por tu resena.';
      $('#form-resena').reset();
      cargarRese\u00f1as();
    });
  }

  function actualizarSesionCliente() {
    $('#form-login-cliente').hidden = Boolean(sesionCliente);
    $('#btn-logout-cliente').hidden = !sesionCliente;
    $('#form-resena').hidden = !sesionCliente;
    $('#sesion-cliente-status').textContent = sesionCliente
      ? 'Sesión iniciada como ' + sesionCliente.usuario + '.'
      : 'Iniciá sesión para publicar una reseña.';
  }

  function iniciarSesionCliente(evento) {
    evento.preventDefault();
    var caja = $('#login-cliente-feedback');
    consultar(OPERACIONES.login, {
      usuario: $('#login-cliente-usuario').value,
      contrasena: $('#login-cliente-contrasena').value,
    }).then(function (respuesta) {
      if (!respuesta.ok) {
        caja.className = 'form-feedback is-error';
        caja.textContent = respuesta.error || 'No se pudo iniciar sesión.';
        return;
      }
      sesionCliente = respuesta.data.login;
      caja.textContent = '';
      actualizarSesionCliente();
    });
  }

  function cerrarSesionCliente() {
    consultar(OPERACIONES.logout).then(function () {
      sesionCliente = null;
      actualizarSesionCliente();
    });
  }

  function recuperarSesionCliente() {
    consultar(OPERACIONES.yo).then(function (respuesta) {
      sesionCliente = respuesta.ok ? respuesta.data.yo : null;
      actualizarSesionCliente();
    });
  }

  function init() {
    window.__productos = {};

    document.querySelectorAll('.chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        document.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('is-active'); });
        chip.classList.add('is-active');
        estado.tipo = chip.getAttribute('data-tipo');
        cargarProductos();
      });
    });

    $('#filtro-variedad').addEventListener('change', function (e) {
      estado.variedad = e.target.value;
      cargarProductos();
    });

    var temporizador = null;
    $('#filtro-busqueda').addEventListener('input', function (e) {
      estado.q = e.target.value;
      clearTimeout(temporizador);
      temporizador = setTimeout(cargarProductos, 250);
    });

    $('#productos-grid').addEventListener('click', function (e) {
      var btn = e.target.closest('.btn-agregar');
      if (!btn) return;
      agregarAlCarrito(btn.getAttribute('data-id'));
    });

    $('#carrito').addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      var i = Number(btn.getAttribute('data-i'));
      var accion = btn.getAttribute('data-acc');
      if (accion === 'mas') cambiarCantidad(i, 1);
      else if (accion === 'menos') cambiarCantidad(i, -1);
      else if (accion === 'quitar') quitarDelCarrito(i);
    });

    $('#form-pedido').addEventListener('submit', enviarPedido);
    $('#form-login-cliente').addEventListener('submit', iniciarSesionCliente);
    $('#btn-logout-cliente').addEventListener('click', cerrarSesionCliente);
    $('#form-resena').addEventListener('submit', enviarReseña);

    consultar(OPERACIONES.productos, { filtro: filtrosCatalogo(), limit: 50 }).then(function (respuesta) {
      if (respuesta.ok) {
        (respuesta.data.productos || []).forEach(function (producto) { window.__productos[producto.id] = producto; });
        renderProductos(respuesta.data.productos);
        renderResultado({ q: estado.q }, respuesta.data.productos.length);
      } else {
        renderErrorProductos(respuesta.error);
      }
    });
    cargarReseñas();
    renderCarrito();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
