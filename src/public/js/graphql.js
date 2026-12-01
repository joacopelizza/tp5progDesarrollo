(function () {
  'use strict';
  var tokenCsrfPromise = null;

  function consultar(operacion, variables) {
    return fetch('/graphql', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: operacion, variables: variables || {} }),
    }).then(function (respuesta) {
      return respuesta.json().catch(function () { return {}; }).then(function (cuerpo) {
        var errores = Array.isArray(cuerpo.errors) ? cuerpo.errors : [];
        return {
          ok: respuesta.ok && errores.length === 0,
          status: respuesta.status,
          data: cuerpo.data || {},
          errors: errores,
          error: errores.length ? errores[0].message : '',
        };
      });
    }).catch(function () {
      return { ok: false, status: 0, data: {}, errors: [], error: 'Error de conexión con el servidor.' };
    });
  }

  function subirImagen(nombre, contenidoBase64) {
    if (!tokenCsrfPromise) {
      tokenCsrfPromise = fetch('/api/csrf-token', { credentials: 'same-origin' })
        .then(function (respuesta) { return respuesta.json(); })
        .then(function (cuerpo) { return cuerpo.token || ''; });
    }
    return tokenCsrfPromise.then(function (token) {
      return fetch('/api/admin/imagenes', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token },
        body: JSON.stringify({ nombre: nombre, contenidoBase64: contenidoBase64 }),
      }).then(function (respuesta) {
        return respuesta.json().catch(function () { return {}; }).then(function (cuerpo) {
          return { ok: respuesta.ok, data: cuerpo, error: cuerpo.error || '' };
        });
      });
    }).catch(function () {
      return { ok: false, data: {}, error: 'No se pudo subir el archivo.' };
    });
  }

  window.OrigenGraphQL = Object.freeze({ consultar: consultar, subirImagen: subirImagen });
})();
