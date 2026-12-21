import { Request, Response, NextFunction } from 'express';
import { ValidationError } from '../lib/errors';

/** Parámetros de query permitidos para GET /api/products */
const ALLOWED_QUERY_PARAMS = new Set(['page', 'pageSize', 'name']);

const MAX_NAME_LENGTH = 255;

/** Cada dato, como lo ve la persona (el comienzo de su descripción en el contrato). */
const FIELD_LABELS: Record<string, string> = {
  page: 'Número de página',
  pageSize: 'Tamaño de página',
  name: 'Producto',
};

export function validateListProductsQuery(req: Request, _res: Response, next: NextFunction): void {
  const details: Array<{ field: string; message: string }> = [];

  // Rechazar parámetros de query desconocidos (R4-SEG-4)
  for (const key of Object.keys(req.query)) {
    if (!ALLOWED_QUERY_PARAMS.has(key)) {
      details.push({ field: key, message: `Parámetro de query desconocido: ${key}` });
    }
  }

  const rawPage = req.query['page'];
  const rawPageSize = req.query['pageSize'];

  // Un valor que llega como objeto o lista (`?name[$ne]=x`, `?page=1&page=2`) no es un valor
  const notSingle = new Set<string>();
  for (const field of ['page', 'pageSize', 'name']) {
    const raw = req.query[field];
    if (raw !== undefined && typeof raw !== 'string') {
      notSingle.add(field);
      details.push({ field, message: `${FIELD_LABELS[field]} debe ser un solo valor, no un objeto ni una lista` });
    }
  }

  // Validar name (texto de hasta 255 caracteres)
  const rawName = req.query['name'];
  if (typeof rawName === 'string' && rawName.trim().length > MAX_NAME_LENGTH) {
    details.push({ field: 'name', message: `${FIELD_LABELS['name']} admite como máximo ${MAX_NAME_LENGTH} caracteres` });
  }

  // Validar page
  if (rawPage !== undefined && !notSingle.has('page')) {
    const pageNum = Number(rawPage);
    if (!Number.isInteger(pageNum) || pageNum < 1) {
      details.push({ field: 'page', message: `${FIELD_LABELS['page']} debe ser un entero mayor o igual a 1` });
    }
  }

  // Validar pageSize
  if (rawPageSize !== undefined && !notSingle.has('pageSize')) {
    const pageSizeNum = Number(rawPageSize);
    if (!Number.isInteger(pageSizeNum) || pageSizeNum < 1 || pageSizeNum > 100) {
      details.push({ field: 'pageSize', message: `${FIELD_LABELS['pageSize']} debe ser un entero entre 1 y 100` });
    }
  }

  if (details.length > 0) {
    return next(new ValidationError('Entrada inválida', details));
  }

  next();
}
