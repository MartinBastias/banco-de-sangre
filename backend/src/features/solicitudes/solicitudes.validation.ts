import { randomBytes } from 'node:crypto';
import { obtenerFechaYMinutosActuales } from '../../lib/fechas.ts';
import {
  type BancoSangreInfo,
  type DatosSolicitudPreparados,
  type EntradaRegistroSolicitud,
  ErrorSolicitud,
  ML_MAXIMO_SOLICITUD,
  ML_MINIMO_SOLICITUD,
  obtenerBancoPorCodigo,
  type RegistroSolicitudDB,
  type SolicitudDTO,
  TIPOS_SANGRE_VALIDOS,
  type TipoSangre,
  UNIDADES_VOLUMEN_SOLICITUD,
  type UnidadVolumenSolicitud,
} from './solicitudes.types.ts';

const LONGITUD_MINIMA_HOSPITAL = 3;
const LONGITUD_MAXIMA_HOSPITAL = 120;
const LONGITUD_MAXIMA_OBSERVACIONES = 500;

/**
 * Genera un código único de solicitud con formato `SOL-YYYYMMDD-XXXXXX`.
 */
export function generarCodigoSolicitud(
  ahora: Date = new Date(),
  sufijoAleatorio?: string,
): string {
  const { fechaActual } = obtenerFechaYMinutosActuales(ahora);
  const fechaCompacta = fechaActual.replace(/-/g, '');
  const sufijo = (sufijoAleatorio ?? randomBytes(3).toString('hex'))
    .trim()
    .toUpperCase();

  return `SOL-${fechaCompacta}-${sufijo}`;
}

/**
 * Valida el nombre del hospital solicitante (entre 3 y 120 caracteres).
 */
export function validarHospitalSolicitante(valor: unknown): string {
  if (typeof valor !== 'string') {
    throw new ErrorSolicitud(
      'El nombre del hospital solicitante es obligatorio.',
      400,
    );
  }

  const limpio = valor.trim();
  if (
    limpio.length < LONGITUD_MINIMA_HOSPITAL ||
    limpio.length > LONGITUD_MAXIMA_HOSPITAL
  ) {
    throw new ErrorSolicitud(
      `El nombre del hospital solicitante debe tener entre ${LONGITUD_MINIMA_HOSPITAL} y ${LONGITUD_MAXIMA_HOSPITAL} caracteres.`,
      400,
    );
  }

  return limpio;
}

/**
 * Valida que el código corresponda a un banco de sangre del catálogo.
 */
export function validarBancoSangre(codigo: unknown): BancoSangreInfo {
  if (typeof codigo !== 'string' || !codigo.trim()) {
    throw new ErrorSolicitud(
      'Debes seleccionar un banco de sangre válido.',
      400,
    );
  }

  const banco = obtenerBancoPorCodigo(codigo);
  if (!banco) {
    throw new ErrorSolicitud(
      'El banco de sangre seleccionado no existe en el catálogo.',
      400,
    );
  }

  return banco;
}

/**
 * Valida, normaliza y deduplica la lista de tipos de sangre solicitados.
 */
export function validarTiposSangreSolicitud(valor: unknown): TipoSangre[] {
  if (!Array.isArray(valor) || valor.length === 0) {
    throw new ErrorSolicitud(
      'Debes seleccionar al menos un tipo de sangre.',
      400,
    );
  }

  const tiposUnicos: TipoSangre[] = [];
  const vistos = new Set<TipoSangre>();

  for (const item of valor) {
    if (typeof item !== 'string') {
      throw new ErrorSolicitud(
        `Los tipos de sangre deben pertenecer a: ${TIPOS_SANGRE_VALIDOS.join(', ')}.`,
        400,
      );
    }

    const limpio = item.trim().toUpperCase() as TipoSangre;
    if (!TIPOS_SANGRE_VALIDOS.includes(limpio)) {
      throw new ErrorSolicitud(
        `Tipo de sangre no reconocido: ${item}. Valores permitidos: ${TIPOS_SANGRE_VALIDOS.join(', ')}.`,
        400,
      );
    }

    if (!vistos.has(limpio)) {
      vistos.add(limpio);
      tiposUnicos.push(limpio);
    }
  }

  return tiposUnicos;
}

function normalizarUnidadVolumen(unidad: unknown): UnidadVolumenSolicitud {
  if (typeof unidad !== 'string') {
    throw new ErrorSolicitud(
      `La unidad solicitada debe ser una de: ${UNIDADES_VOLUMEN_SOLICITUD.join(', ')}.`,
      400,
    );
  }

  const limpia = unidad.trim();
  if (limpia.toLowerCase() === 'ml') {
    return 'ml';
  }
  if (limpia.toUpperCase() === 'L') {
    return 'L';
  }

  throw new ErrorSolicitud(
    `La unidad solicitada debe ser una de: ${UNIDADES_VOLUMEN_SOLICITUD.join(', ')}.`,
    400,
  );
}

/**
 * Valida la cantidad y unidad (`ml` o `L`), convirtiendo a mililitros enteros dentro del rango permitido.
 */
export function validarYConvertirCantidad(
  cantidad: unknown,
  unidad: unknown,
): {
  cantidadMl: number;
  cantidadOriginal: number;
  unidadSolicitada: UnidadVolumenSolicitud;
} {
  const unidadSolicitada = normalizarUnidadVolumen(unidad);

  const textoCrudo =
    typeof cantidad === 'number'
      ? String(cantidad)
      : typeof cantidad === 'string'
        ? cantidad.trim().replace(',', '.')
        : '';

  if (!textoCrudo) {
    throw new ErrorSolicitud(
      'Debes ingresar una cantidad válida de sangre solicitada.',
      400,
    );
  }

  const numero = Number(textoCrudo);
  if (!Number.isFinite(numero) || numero <= 0) {
    throw new ErrorSolicitud(
      'La cantidad solicitada debe ser un número mayor que cero.',
      400,
    );
  }

  if (unidadSolicitada === 'ml') {
    if (
      !Number.isInteger(numero) ||
      numero < ML_MINIMO_SOLICITUD ||
      numero > ML_MAXIMO_SOLICITUD
    ) {
      throw new ErrorSolicitud(
        `La cantidad en ml debe ser un número entero entre ${ML_MINIMO_SOLICITUD} y ${ML_MAXIMO_SOLICITUD} ml.`,
        400,
      );
    }

    return {
      cantidadMl: numero,
      cantidadOriginal: numero,
      unidadSolicitada,
    };
  }

  const escalado = numero * 1000;
  if (Math.abs(escalado - Math.round(escalado)) >= 1e-6) {
    throw new ErrorSolicitud(
      'La cantidad en litros admite como máximo 3 decimales (ej: 0.45 o 1.5 L).',
      400,
    );
  }

  const cantidadMl = Math.round(escalado);
  if (cantidadMl < ML_MINIMO_SOLICITUD || cantidadMl > ML_MAXIMO_SOLICITUD) {
    throw new ErrorSolicitud(
      `La cantidad en litros debe equivaler a entre ${ML_MINIMO_SOLICITUD} ml (0.05 L) y ${ML_MAXIMO_SOLICITUD} ml (50 L).`,
      400,
    );
  }

  return {
    cantidadMl,
    cantidadOriginal: numero,
    unidadSolicitada,
  };
}

/**
 * Valida observaciones opcionales de la solicitud hospitalaria.
 */
export function validarObservaciones(valor: unknown): string | null {
  if (valor === undefined || valor === null) {
    return null;
  }

  if (typeof valor !== 'string') {
    throw new ErrorSolicitud('Las observaciones deben ser texto válido.', 400);
  }

  const limpio = valor.trim();
  if (!limpio) {
    return null;
  }

  if (limpio.length > LONGITUD_MAXIMA_OBSERVACIONES) {
    throw new ErrorSolicitud(
      `Las observaciones no pueden superar los ${LONGITUD_MAXIMA_OBSERVACIONES} caracteres.`,
      400,
    );
  }

  return limpio;
}

/**
 * Valida y prepara los datos completos de una solicitud hospitalaria para persistir en BD.
 */
export function validarYPrepararSolicitud(
  entrada: EntradaRegistroSolicitud,
  ahora: Date = new Date(),
  codigoGenerado: string = generarCodigoSolicitud(ahora),
): DatosSolicitudPreparados {
  const hospitalSolicitante = validarHospitalSolicitante(
    entrada.hospitalSolicitante,
  );
  const banco = validarBancoSangre(entrada.bancoCodigo);
  const tiposSangre = validarTiposSangreSolicitud(entrada.tiposSangre);
  const { cantidadMl, cantidadOriginal, unidadSolicitada } =
    validarYConvertirCantidad(entrada.cantidad, entrada.unidad);
  const observaciones = validarObservaciones(entrada.observaciones);
  const { fechaActual } = obtenerFechaYMinutosActuales(ahora);

  return {
    codigoSolicitud: codigoGenerado,
    hospitalSolicitante,
    bancoCodigo: banco.codigo,
    bancoNombre: banco.nombre,
    tiposSangre,
    cantidadMl,
    unidadSolicitada,
    cantidadOriginal,
    observaciones,
    estado: 'Pendiente',
    fechaRealizacion: fechaActual,
  };
}

/**
 * Convierte una fila persistida de solicitud en su DTO serializable.
 */
export function mapearSolicitudADTO(fila: RegistroSolicitudDB): SolicitudDTO {
  return {
    id: fila.id,
    codigoSolicitud: fila.codigoSolicitud,
    hospitalSolicitante: fila.hospitalSolicitante,
    bancoCodigo: fila.bancoCodigo,
    bancoNombre: fila.bancoNombre,
    tiposSangre: fila.tiposSangre,
    cantidadMl: fila.cantidadMl,
    unidadSolicitada: fila.unidadSolicitada,
    cantidadOriginal: fila.cantidadOriginal,
    observaciones: fila.observaciones,
    estado: fila.estado,
    fechaRealizacion: fila.fechaRealizacion,
    fechaCreacion:
      fila.fechaCreacion instanceof Date
        ? fila.fechaCreacion.toISOString()
        : String(fila.fechaCreacion),
  };
}
