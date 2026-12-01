import path from 'path';
import express from 'express';
import helmet from 'helmet';
import { expressMiddleware } from '@as-integrations/express4';

import config from './config';
import { emitirTokenCsrf, verificarCsrf } from './middleware/csrf';
import { rutaNoEncontrada, manejadorErrores } from './middleware/errores';
import { imagenesRouter } from './routes/admin.routes';
import { crearContexto } from './graphql/contexto';
import { servidorGraphQL, servidorGraphQLListo } from './graphql/servidor';

const app = express();

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'"],
      imgSrc: ["'self'", 'data:'],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      frameAncestors: ["'none'"],
    },
  },
}));
app.use('/uploads', express.static(config.uploadsDir));

app.use(express.static(path.join(__dirname, 'public')));

app.use('/graphql', (req, res, next) => {
  express.json({ limit: '100kb' })(req, res, (error: unknown) => {
    if (error && typeof error === 'object' && 'status' in error && error.status === 413) {
      res.status(413).json({
        errors: [{ message: 'La solicitud excede el tamaño máximo permitido.', extensions: { code: 'BAD_USER_INPUT' } }],
      });
      return;
    }
    if (error) {
      next(error);
      return;
    }
    next();
  });
});
app.use('/graphql', async (req, res, next) => {
  try {
    await servidorGraphQLListo;
    const middleware = expressMiddleware(servidorGraphQL, {
      context: async ({ req: solicitud, res: respuesta }) => crearContexto(solicitud, respuesta),
    });
    await middleware(req, res, next);
  } catch (error) {
    next(error);
  }
});

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/api/salud', (req, res) => {
  res.json({ ok: true, servicio: 'cafeteria-origen', hora: new Date().toISOString() });
});

app.get('/api/csrf-token', emitirTokenCsrf);
app.use('/api', verificarCsrf);

app.use('/api/admin/imagenes', imagenesRouter);

app.use('/api', rutaNoEncontrada);

app.use(manejadorErrores);

export default app;

