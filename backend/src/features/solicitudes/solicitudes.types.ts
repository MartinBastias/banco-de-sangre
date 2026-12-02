import {
  BANCOS_SANGRE,
  type BancoSangreInfo,
  obtenerBancoPorCodigo,
  obtenerBancosAlternativos,
} from '../../lib/bancos.ts';
import { ErrorDominio } from '../../lib/errores.ts';
import {
  TIPOS_SANGRE_VALIDOS,
  type TipoSangre,
} from '../ficha-medica/ficha-medica.types.ts';

export {
  BANCOS_SANGRE,
  type BancoSangreInfo,
  obtenerBancoPorCodigo,
  obtenerBancosAlternativos,
  TIPOS_SANGRE_VALIDOS,
  type TipoSangre,
};

export const UNIDADES_VOLUMEN_SOLICITUD = ['ml', 'L'] as const;
export type UnidadVolumenSolicitud = (typeof UNIDADES_VOLUMEN_SOLICITUD)[number];

export const ESTADOS_SOLICITUD_VALIDOS = [
  'Pendiente',
  'En revisión',
  'Aceptado',
  'Rechazado',
  'Aprobada',
  'Despachada',
  'Rechazada',
] as const;
export type EstadoSolicitud = (typeof ESTADOS_SOLICITUD_VALIDOS)[number];

export const ML_MINIMO_SOLICITUD = 50;
export const ML_MAXIMO_SOLICITUD = 50000;

/**
 * Error de dominio específico para validaciones y reglas de solicitudes hospitalarias.
 */
export class ErrorSolicitud extends ErrorDominio {}

export interface EntradaRegistroSolicitud {
  hospitalSolicitante: string;
  bancoCodigo: string;
  tiposSangre: string[];
  cantidad: number | string;
  unidad: string;
  observaciones?: string | null;
}

export interface DatosSolicitudPreparados {
  codigoSolicitud: string;
  hospitalSolicitante: string;
  bancoCodigo: string;
  bancoNombre: string;
  tiposSangre: TipoSangre[];
  cantidadMl: number;
  unidadSolicitada: UnidadVolumenSolicitud;
  cantidadOriginal: number;
  observaciones: string | null;
  estado: EstadoSolicitud;
  fechaRealizacion: string;
}

export interface RegistroSolicitudDB {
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
  fechaCreacion: Date | string;
}

export interface SolicitudDTO {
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
