import express from 'express';
import fs from 'fs';
import path from 'path';
import { randomUUID } from 'crypto';
import config from '../config';
import { requiereSesion, requiereRol } from '../middleware/auth';
import { valoresValidos } from '../validacion';

const router = express.Router();
const MAX_SIZE = 512 * 1024;
const MIME_POR_EXTENSION: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

function coincideFirma(extension: string, buffer: Buffer): boolean {
  if (extension === '.png') {
    return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }
  if (extension === '.jpg' || extension === '.jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  return extension === '.webp'
    && buffer.length >= 12
    && buffer.toString('ascii', 0, 4) === 'RIFF'
    && buffer.toString('ascii', 8, 12) === 'WEBP';
}

router.use(requiereSesion, requiereRol('admin'));
router.post('/', express.json({ limit: '8mb' }), (req, res, next) => {
  try {
    const { nombre, contenidoBase64 } = req.body || {};
    if (typeof nombre !== 'string' || typeof contenidoBase64 !== 'string' || !contenidoBase64) {
      return res.status(400).json({ error: 'Falta el archivo.' });
    }

    const extension = path.extname(nombre).toLowerCase();
    const mime = MIME_POR_EXTENSION[extension];
    const maxBase64 = Math.ceil(MAX_SIZE / 3) * 4;
    if (!mime || !valoresValidos.extensionesImagen.includes(extension as (typeof valoresValidos.extensionesImagen)[number]) || contenidoBase64.length > maxBase64) {
      return res.status(400).json({ error: 'Archivo no válido.' });
    }
    if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(contenidoBase64)) {
      return res.status(400).json({ error: 'Archivo no válido.' });
    }

    const buffer = Buffer.from(contenidoBase64, 'base64');
    if (buffer.length === 0 || buffer.length > MAX_SIZE || !coincideFirma(extension, buffer)) {
      return res.status(400).json({ error: 'Archivo no válido.' });
    }
    fs.mkdirSync(config.uploadsDir, { recursive: true });
    const nombreSeguro = randomUUID() + extension;
    fs.writeFileSync(path.join(config.uploadsDir, nombreSeguro), buffer);
    return res.json({ mensaje: 'Archivo subido.', url: `/uploads/${nombreSeguro}`, bytes: buffer.length, mime });
  } catch (error) {
    return next(error);
  }
});

export default router;
