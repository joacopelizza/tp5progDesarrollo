(function () {
  'use strict';

  var consultar = window.OrigenGraphQL.consultar;
  var subirImagen = window.OrigenGraphQL.subirImagen;
  var usuario = null;
  var productosCache = {};
  var OP = {
    login: 'mutation LoginAdmin($usuario: String!, $contrasena: String!) { login(usuario: $usuario, contrasena: $contrasena) { id usuario rol } }',
    logout: 'mutation LogoutAdmin { logout }',
    yo: 'query UsuarioActual { yo { id usuario rol } }',
    pedidos: 'query ColaPedidosAdmin { pedidos(limit: 50) { id cliente estado total creadoEn mesa { numero } } }',
    estado: 'mutation CambiarEstadoPedido($id: ID!, $estado: EstadoPedido!) { cambiarEstadoPedido(id: $id, estado: $estado) { id estado } }',
    productos: 'query ProductosAdmin { productos(limit: 50) { id nombre tipo variedad { nombre } tamanio gramosCafe descripcion precio } }',
    crearProducto: 'mutation CrearProducto($input: ProductoInput!) { crearProducto(input: $input) { id nombre } }',
    actualizarProducto: 'mutation ActualizarProducto($id: ID!, $input: ProductoInput!) { actualizarProducto(id: $id, input: $input) { id nombre } }',
    eliminarProducto: 'mutation EliminarProducto($id: ID!) { eliminarProducto(id: $id) { id } }',
    reportes: 'query ReportesAdmin { reportePorOrigen { origen unidades facturado pedidos } }',
    usuarios: 'query UsuariosAdmin { usuarios { id usuario rol } }',
    rol: 'mutation CambiarRolUsuario($usuarioId: ID!, $rol: Rol!) { cambiarRol(usuarioId: $usuarioId, rol: $rol) { id usuario rol } }',
    contrasena: 'mutation CambiarContrasena($nueva: String!) { cambiarContrasena(nueva: $nueva) { id usuario rol } }',
    conexion: 'mutation ProbarConexion($host: String!) { probarConexion(host: $host) }',
  };

  function $(selector) { return document.querySelector(selector); }
  function $$(selector) { return Array.prototype.slice.call(document.querySelectorAll(selector)); }
  function money(value) {
    return Number(value || 0).toLocaleString('es-AR', { style: 'currency', currency: 'ARS' });
  }
  function raw(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (character) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character];
    });
  }
  function renderHtml(element, html) {
    var range = document.createRange();
    range.selectNodeContents(element);
    element.replaceChildren(range.createContextualFragment(html));
  }
  function feedback(element, message, ok) {
    element.className = 'form-feedback ' + (ok ? 'is-ok' : 'is-error');
    element.textContent = message;
  }
  function errorMessage(result) { return result.error || 'No se pudo completar la operación.'; }

  function iniciarSesion(event) {
    event.preventDefault();
    var caja = $('#login-feedback');
    consultar(OP.login, {
      usuario: $('#login-usuario').value,
      contrasena: $('#login-password').value,
    }).then(function (result) {
      if (!result.ok) {
        feedback(caja, errorMessage(result), false);
        return;
      }
      usuario = result.data.login;
      mostrarPanel();
    });
  }

  function cerrarSesion() {
    consultar(OP.logout).then(function () {
      usuario = null;
      $('#vista-login').hidden = false;
      $('#vista-panel').hidden = true;
      $('#admin-user').replaceChildren();
    });
  }

  function mostrarPanel() {
    if (!usuario || usuario.rol !== 'ADMIN') {
      $('#vista-login').hidden = false;
      $('#vista-panel').hidden = true;
      feedback($('#login-feedback'), 'Tu cuenta no tiene permisos para el panel.', false);
      return;
    }
    $('#vista-login').hidden = true;
    $('#vista-panel').hidden = false;
    $('#admin-user').textContent = 'Sesión de ' + usuario.usuario + ' · rol: ' + usuario.rol;
    $('#panel-bienvenida').textContent = 'Hola, ' + usuario.usuario;
    cargarTodo();
  }

  function cargarTodo() {
    cargarResumen();
    cargarPedidos();
    cargarProductos();
    cargarReportes();
    cargarUsuarios();
  }

  function cargarResumen() {
    consultar(OP.reportes).then(function (result) {
      if (!result.ok) return feedback($('#login-feedback'), errorMessage(result), false);
      var rows = result.data.reportePorOrigen || [];
      var total = rows.reduce(function (sum, row) { return sum + row.facturado; }, 0);
      var pedidos = rows.reduce(function (sum, row) { return sum + row.pedidos; }, 0);
      var top = rows.slice().sort(function (a, b) { return b.unidades - a.unidades; })[0];
      renderHtml($('#kpis'), [
        { label: 'Facturación total', value: money(total) },
        { label: 'Pedidos registrados', value: pedidos },
        { label: 'Origen más vendido', value: top ? top.origen : '—' },
        { label: 'Unidades por origen', value: rows.map(function (row) { return row.origen + ': ' + row.unidades; }).join(' · ') || '—' },
      ].map(function (item) {
        return '<div class="kpi"><div class="kpi-label">' + raw(item.label) + '</div><div class="kpi-value">' + raw(item.value) + '</div></div>';
      }).join(''));
    });
  }

  function estadosSiguientes(estado) {
    if (estado === 'PENDIENTE') return ['EN_PREPARACION', 'CANCELADO'];
    if (estado === 'EN_PREPARACION') return ['LISTO'];
    if (estado === 'LISTO') return ['ENTREGADO'];
    return [];
  }

  function tablaPedidos(rows, conAcciones) {
    var html = '<thead><tr><th>#</th><th>Mesa</th><th>Cliente</th><th>Estado</th><th class="num">Total</th><th>Fecha</th>' +
      (conAcciones ? '<th>Acciones</th>' : '') + '</tr></thead><tbody>';
    rows.forEach(function (pedido) {
      var siguientes = estadosSiguientes(pedido.estado);
      html += '<tr><td>' + raw(pedido.id) + '</td><td>' + raw(pedido.mesa ? pedido.mesa.numero : 'Barra') + '</td>' +
        '<td>' + raw(pedido.cliente || '—') + '</td><td>' + raw(pedido.estado) + '</td><td class="num">' + money(pedido.total) + '</td>' +
        '<td>' + new Date(pedido.creadoEn).toLocaleString('es-AR') + '</td>' +
        (conAcciones ? '<td>' + (siguientes.length ? '<select data-pedido="' + raw(pedido.id) + '" class="sel-estado"><option value="">Avanzar…</option>' +
          siguientes.map(function (state) { return '<option value="' + state + '">' + state + '</option>'; }).join('') + '</select>' : '—') + '</td>' : '') +
        '</tr>';
    });
    return rows.length ? html + '</tbody>' : '<tbody><tr><td colspan="7">No hay pedidos.</td></tr></tbody>';
  }

  function cargarPedidos() {
    consultar(OP.pedidos).then(function (result) {
      if (!result.ok) return;
      var rows = result.data.pedidos || [];
      renderHtml($('#tabla-pedidos'), tablaPedidos(rows, true));
      renderHtml($('#tabla-ultimos'), tablaPedidos(rows.slice(0, 5), false));
    });
  }

  function cambiarEstado(event) {
    var select = event.target.closest('.sel-estado');
    if (!select || !select.value) return;
    consultar(OP.estado, { id: select.getAttribute('data-pedido'), estado: select.value }).then(function (result) {
      if (!result.ok) alert(errorMessage(result));
      cargarPedidos();
    });
  }

  function cargarProductos() {
    consultar(OP.productos).then(function (result) {
      if (!result.ok) return;
      var rows = result.data.productos || [];
      productosCache = {};
      var html = '<thead><tr><th>#</th><th>Nombre</th><th>Tipo</th><th>Origen</th><th class="num">Precio</th><th>Acciones</th></tr></thead><tbody>';
      rows.forEach(function (product) {
        productosCache[product.id] = product;
        html += '<tr><td>' + raw(product.id) + '</td><td>' + raw(product.nombre) + '</td><td>' + raw(product.tipo) + '</td>' +
          '<td>' + raw(product.variedad ? product.variedad.nombre : '—') + '</td><td class="num">' + money(product.precio) + '</td>' +
          '<td><button class="link-danger" data-borrar="' + raw(product.id) + '">Borrar</button> ' +
          '<button class="link-danger" data-editar="' + raw(product.id) + '">Editar</button></td></tr>';
      });
      renderHtml($('#tabla-productos'), html + '</tbody>');
    });
  }

  function datosProducto() {
    return {
      nombre: $('#p-nombre').value,
      tipo: ({ espresso: 'EXPRESO', filtrado: 'FILTRADO', pasteleria: 'PASTELERIA' })[$('#p-tipo').value],
      origen: $('#p-variedad').value || null,
      tamanio: $('#p-tamano').value || null,
      gramosCafe: $('#p-gramos').value ? Number($('#p-gramos').value) : null,
      precioBase: Number($('#p-precio-base').value || 0),
      precioPorGramo: Number($('#p-precio-gramo').value || 0),
      descripcion: $('#p-descripcion').value,
    };
  }

  function guardarProducto(event) {
    event.preventDefault();
    var id = $('#producto-id').value;
    var operation = id ? OP.actualizarProducto : OP.crearProducto;
    var variables = id ? { id: id, input: datosProducto() } : { input: datosProducto() };
    consultar(operation, variables).then(function (result) {
      feedback($('#producto-feedback'), result.ok ? 'Producto guardado.' : errorMessage(result), result.ok);
      if (!result.ok) return;
      limpiarFormularioProducto();
      cargarProductos();
    });
  }

  function limpiarFormularioProducto() {
    $('#form-producto').reset();
    $('#producto-id').value = '';
  }

  function accionesProducto(event) {
    var deleteButton = event.target.closest('[data-borrar]');
    var editButton = event.target.closest('[data-editar]');
    if (deleteButton) {
      var id = deleteButton.getAttribute('data-borrar');
      if (!confirm('¿Borrar el producto #' + id + '?')) return;
      consultar(OP.eliminarProducto, { id: id }).then(function (result) {
        if (!result.ok) alert(errorMessage(result));
        cargarProductos();
      });
    }
    if (editButton) {
      var product = productosCache[editButton.getAttribute('data-editar')];
      if (!product) return;
      $('#producto-id').value = product.id;
      $('#p-nombre').value = product.nombre;
      $('#p-tipo').value = ({ EXPRESO: 'espresso', FILTRADO: 'filtrado', PASTELERIA: 'pasteleria' })[product.tipo];
      $('#p-variedad').value = product.variedad ? product.variedad.nombre : '';
      $('#p-tamano').value = product.tamanio || '';
      $('#p-gramos').value = product.gramosCafe || '';
      $('#p-descripcion').value = product.descripcion || '';
      $('#producto-feedback').textContent = 'Editando producto #' + product.id;
    }
  }

  function subirArchivo(event) {
    event.preventDefault();
    var input = $('#archivo-subida');
    if (!input.files || !input.files[0]) return feedback($('#upload-feedback'), 'Elegí una imagen primero.', false);
    var file = input.files[0];
    var reader = new FileReader();
    reader.onload = function () {
      var encoded = String(reader.result).split(',')[1] || '';
      subirImagen(file.name, encoded).then(function (result) {
        feedback($('#upload-feedback'), result.ok ? 'Imagen subida a ' + result.data.url : result.error, result.ok);
      });
    };
    reader.readAsDataURL(file);
  }

  function cargarReportes() {
    consultar(OP.reportes).then(function (result) {
      if (!result.ok) return;
      var rows = result.data.reportePorOrigen || [];
      var total = rows.reduce(function (sum, row) { return sum + row.facturado; }, 0);
      var count = rows.reduce(function (sum, row) { return sum + row.pedidos; }, 0);
      var top = rows.slice().sort(function (a, b) { return b.unidades - a.unidades; })[0];
      var kpis = [
        { label: 'Facturación', value: money(total) },
        { label: 'Pedidos', value: count },
        { label: 'Ticket promedio', value: money(count ? total / count : 0) },
        { label: 'Origen más vendido', value: top ? top.origen + ' (' + top.unidades + ')' : '—' },
      ];
      renderHtml($('#kpis-reportes'), kpis.map(function (item) {
        return '<div class="kpi"><div class="kpi-label">' + raw(item.label) + '</div><div class="kpi-value">' + raw(item.value) + '</div></div>';
      }).join(''));
    });
  }

  function consultarVentas() {
    var selected = $('#reporte-variedad').value;
    var caja = $('#reporte-feedback');
    consultar(OP.reportes).then(function (result) {
      if (!result.ok) return feedback(caja, errorMessage(result), false);
      var rows = (result.data.reportePorOrigen || []).filter(function (row) { return !selected || row.origen === selected; });
      var html = '<thead><tr><th>Origen</th><th class="num">Unidades</th><th class="num">Total</th></tr></thead><tbody>';
      rows.forEach(function (row) {
        html += '<tr><td>' + raw(row.origen) + '</td><td class="num">' + row.unidades + '</td><td class="num">' + money(row.facturado) + '</td></tr>';
      });
      renderHtml($('#tabla-ventas'), html + '</tbody>');
      feedback(caja, 'Consulta realizada.', true);
    });
  }

  function cargarUsuarios() {
    consultar(OP.usuarios).then(function (result) {
      if (!result.ok) return;
      var rows = result.data.usuarios || [];
      var html = '<thead><tr><th>#</th><th>Usuario</th><th>Rol</th><th>Acciones</th></tr></thead><tbody>';
      rows.forEach(function (person) {
        html += '<tr><td>' + raw(person.id) + '</td><td>' + raw(person.usuario) + '</td><td>' + raw(person.rol) + '</td>' +
          '<td><select data-usuario="' + raw(person.id) + '" class="sel-rol">' +
          ['CLIENTE', 'MOZO', 'BARISTA', 'ADMIN'].map(function (role) {
            return '<option value="' + role + '"' + (role === person.rol ? ' selected' : '') + '>' + role + '</option>';
          }).join('') + '</select></td></tr>';
      });
      renderHtml($('#tabla-usuarios'), html + '</tbody>');
    });
  }

  function cambiarRol(event) {
    var select = event.target.closest('.sel-rol');
    if (!select) return;
    consultar(OP.rol, { usuarioId: select.getAttribute('data-usuario'), rol: select.value }).then(function (result) {
      if (!result.ok) alert(errorMessage(result));
      cargarUsuarios();
    });
  }

  function cambiarPassword(event) {
    event.preventDefault();
    consultar(OP.contrasena, { nueva: $('#nueva-password').value }).then(function (result) {
      feedback($('#password-feedback'), result.ok ? 'Contraseña actualizada.' : errorMessage(result), result.ok);
      if (result.ok) $('#nueva-password').value = '';
    });
  }

  function probarConexion(event) {
    event.preventDefault();
    var salida = $('#salida-conexion');
    salida.textContent = 'Probando…';
    consultar(OP.conexion, { host: $('#conexion-host').value }).then(function (result) {
      salida.textContent = result.ok
        ? (result.data.probarConexion ? 'Conexión disponible.' : 'No se pudo establecer la conexión.')
        : errorMessage(result);
    });
  }

  function activarTab(event) {
    var tab = event.target.closest('.tab');
    if (!tab) return;
    var view = tab.getAttribute('data-vista');
    $$('.tab').forEach(function (item) { item.classList.remove('is-active'); });
    tab.classList.add('is-active');
    $$('.tab-panel').forEach(function (panel) {
      panel.classList.toggle('is-active', panel.getAttribute('data-panel') === view);
    });
  }

  function init() {
    $('#form-login').addEventListener('submit', iniciarSesion);
    $('#btn-logout').addEventListener('click', cerrarSesion);
    $('#btn-refrescar').addEventListener('click', cargarTodo);
    $('#tabs').addEventListener('click', activarTab);
    $('#tabla-pedidos').addEventListener('change', cambiarEstado);
    $('#tabla-productos').addEventListener('click', accionesProducto);
    $('#form-producto').addEventListener('submit', guardarProducto);
    $('#btn-limpiar-producto').addEventListener('click', limpiarFormularioProducto);
    $('#form-upload').addEventListener('submit', subirArchivo);
    $('#form-password').addEventListener('submit', cambiarPassword);
    $('#btn-reporte-variedad').addEventListener('click', consultarVentas);
    $('#tabla-usuarios').addEventListener('change', cambiarRol);
    $('#form-conexion').addEventListener('submit', probarConexion);
    $('#btn-diagnostico').addEventListener('click', function () {
      $('#salida-diagnostico').textContent = 'No se expone una operación de diagnóstico.';
    });
    consultar(OP.yo).then(function (result) {
      if (result.ok && result.data.yo) {
        usuario = result.data.yo;
        mostrarPanel();
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
