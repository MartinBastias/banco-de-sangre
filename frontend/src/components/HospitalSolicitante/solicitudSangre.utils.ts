import {
  type BancoSangreCatalogo,
  TIPOS_SANGRE,
} from '../../lib/constantes.ts';

export const ML_MINIMO_SOLICITUD = 50;
export const ML_MAXIMO_SOLICITUD = 50000;
export const UNIDADES_SOLICITUD = ['ml', 'L'] as const;

export type UnidadSolicitud = (typeof UNIDADES_SOLICITUD)[number];
export type BancoSangreDTO = BancoSangreCatalogo;

export interface SolicitudSangreDTO {
  id: number;
  codigoSolicitud: string;
  hospitalSolicitante: string;
  bancoCodigo: string;
  bancoNombre: string;
  tiposSangre: string[];
  cantidadMl: number;
  unidadSolicitada: string;
  cantidadOriginal: number;
  observaciones: string | null;
  estado: string;
  fechaRealizacion: string;
  fechaCreacion: string;
}

export interface DatosFormularioSolicitud {
  hospitalSolicitante: string;
  bancoCodigo: string;
  tiposSangre: string[];
  cantidad: string | number;
  unidad: UnidadSolicitud;
  observaciones?: string;
}

/**
 * Convierte la cantidad ingresada en `ml` o `L` a mililitros enteros, o retorna `null` si el formato es inválido.
 */
export function convertirCantidadAMl(
  cantidad: string | number,
  unidad: UnidadSolicitud,
): number | null {
  const texto =
    typeof cantidad === 'number'
      ? String(cantidad)
      : cantidad.trim().replace(',', '.');

  if (!texto) {
    return null;
  }

  const numero = Number(texto);
  if (!Number.isFinite(numero) || numero <= 0) {
    return null;
  }

  if (unidad === 'ml') {
    return Number.isInteger(numero) ? numero : null;
  }

  const escalado = numero * 1000;
  if (Math.abs(escalado - Math.round(escalado)) >= 1e-6) {
    return null;
  }

  return Math.round(escalado);
}

/**
 * Valida todos los campos del formulario de solicitud hospitalaria y retorna un mensaje de error o `null`.
 */
export function validarFormularioSolicitud(
  datos: DatosFormularioSolicitud,
): string | null {
  const hospital = datos.hospitalSolicitante.trim();
  if (hospital.length < 3 || hospital.length > 120) {
    return 'Debes ingresar el nombre del hospital solicitante (entre 3 y 120 caracteres).';
  }

  if (!datos.bancoCodigo.trim()) {
    return 'Debes seleccionar un banco de sangre.';
  }

  if (datos.tiposSangre.length === 0) {
    return 'Debes seleccionar al menos un tipo de sangre.';
  }

  const todosTiposValidos = datos.tiposSangre.every((tipo) =>
    (TIPOS_SANGRE as readonly string[]).includes(tipo),
  );
  if (!todosTiposValidos) {
    return 'Uno o más tipos de sangre seleccionados no son válidos.';
  }

  const textoCantidad =
    typeof datos.cantidad === 'number'
      ? String(datos.cantidad)
      : datos.cantidad.trim();

  if (!textoCantidad) {
    return `Debes ingresar la cantidad de sangre solicitada en ${datos.unidad}.`;
  }

  const cantidadMl = convertirCantidadAMl(datos.cantidad, datos.unidad);
  if (cantidadMl === null) {
    return datos.unidad === 'ml'
      ? 'La cantidad en ml debe ser un número entero positivo.'
      : 'La cantidad en litros debe ser un número positivo con máximo 3 decimales.';
  }

  if (cantidadMl < ML_MINIMO_SOLICITUD || cantidadMl > ML_MAXIMO_SOLICITUD) {
    return datos.unidad === 'ml'
      ? `La cantidad solicitada debe estar entre ${ML_MINIMO_SOLICITUD} y ${ML_MAXIMO_SOLICITUD} ml.`
      : `La cantidad en litros debe equivaler a entre ${ML_MINIMO_SOLICITUD} ml (0.05 L) y ${ML_MAXIMO_SOLICITUD} ml (50 L).`;
  }

  if (datos.observaciones && datos.observaciones.trim().length > 500) {
    return 'Las observaciones no pueden superar los 500 caracteres.';
  }

  return null;
}

/**
 * Retorna la lista de bancos recomendados excluyendo el banco actualmente seleccionado.
 */
export function obtenerBancosAlternativos(
  bancos: readonly BancoSangreDTO[],
  codigoSeleccionado: string,
): BancoSangreDTO[] {
  const normalizado = codigoSeleccionado.trim().toLowerCase();
  return bancos.filter(
    (banco) => banco.recomendado && banco.codigo !== normalizado,
  );
}

/**
 * Formatea el volumen solicitado mostrando litros y mililitros cuando se ingresó en litros.
 */
export function formatearVolumenSolicitud(
  cantidadMl: number,
  unidadSolicitada?: string,
  cantidadOriginal?: number,
): string {
  if (unidadSolicitada === 'L') {
    const litros =
      cantidadOriginal !== undefined
        ? cantidadOriginal
        : Number((cantidadMl / 1000).toFixed(3));
    return `${litros} L (${cantidadMl.toLocaleString('es-CL')} ml)`;
  }

  return `${cantidadMl.toLocaleString('es-CL')} ml`;
}

/**
 * Formatea una fecha ISO `YYYY-MM-DD` a formato legible `DD/MM/YYYY`.
 */
export function formatearFechaRealizacion(fechaIso: string): string {
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaIso.trim());
  if (!coincidencia) {
    return fechaIso;
  }

  const [, anio, mes, dia] = coincidencia;
  return `${dia}/${mes}/${anio}`;
}

/**
 * Mapea el estado de la solicitud a la clase CSS de insignia correspondiente.
 */
export function obtenerClaseInsigniaSolicitud(estado: string): string {
  switch (estado) {
    case 'Aceptado':
    case 'Aprobada':
    case 'Despachada':
      return 'insignia-estado--apto';
    case 'En revisión':
      return 'insignia-estado--diferido';
    case 'Rechazado':
    case 'Rechazada':
      return 'insignia-estado--excluyente';
    default:
      return 'insignia-estado--pendiente';
  }
}
