import { ErrorDominio } from '../../lib/errores.ts';
import {
  TIPOS_SANGRE_VALIDOS,
  type TipoSangre,
} from '../ficha-medica/ficha-medica.types.ts';

export { TIPOS_SANGRE_VALIDOS, type TipoSangre };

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

export interface BancoSangreInfo {
  codigo: string;
  nombre: string;
  ciudad: string;
  direccion: string;
  telefono: string;
  tiempoEstimadoDespacho: string;
  recomendado: boolean;
}

export const BANCOS_SANGRE: readonly BancoSangreInfo[] = [
  {
    codigo: 'cpp',
    nombre: 'Banco de Sangre Sede Concepción',
    ciudad: 'Concepción',
    direccion: 'Av. San Martín 1436, Concepción',
    telefono: '+56 41 272 1000',
    tiempoEstimadoDespacho: '30–45 min',
    recomendado: true,
  },
  {
    codigo: 'spp',
    nombre: 'Banco de Sangre Sede San Pedro de la Paz',
    ciudad: 'San Pedro de la Paz',
    direccion: 'Av. Pedro Aguirre Cerda 1055, San Pedro de la Paz',
    telefono: '+56 41 272 2100',
    tiempoEstimadoDespacho: '45–60 min',
    recomendado: true,
  },
  {
    codigo: 'higueras',
    nombre: 'Banco de Sangre Hospital Las Higueras',
    ciudad: 'Talcahuano',
    direccion: 'Alto Horno 777, Talcahuano',
    telefono: '+56 41 268 7000',
    tiempoEstimadoDespacho: '45–60 min',
    recomendado: true,
  },
  {
    codigo: 'biobio',
    nombre: 'Centro de Sangre Biobío',
    ciudad: 'Chiguayante',
    direccion: 'Av. Manuel Rodríguez 840, Chiguayante',
    telefono: '+56 41 240 5500',
    tiempoEstimadoDespacho: '50–70 min',
    recomendado: true,
  },
  {
    codigo: 'los-angeles',
    nombre: 'Banco de Sangre Dr. Víctor Ríos Ruiz',
    ciudad: 'Los Ángeles',
    direccion: 'Av. Ricardo Vicuña 147, Los Ángeles',
    telefono: '+56 43 233 6000',
    tiempoEstimadoDespacho: '90–120 min',
    recomendado: true,
  },
] as const;

export function obtenerBancoPorCodigo(
  codigo: string,
): BancoSangreInfo | undefined {
  const normalizado = codigo.trim().toLowerCase();
  return BANCOS_SANGRE.find((banco) => banco.codigo === normalizado);
}

export function obtenerBancosAlternativos(
  codigoSeleccionado: string,
): BancoSangreInfo[] {
  const normalizado = codigoSeleccionado.trim().toLowerCase();
  return BANCOS_SANGRE.filter(
    (banco) => banco.recomendado && banco.codigo !== normalizado,
  );
}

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
