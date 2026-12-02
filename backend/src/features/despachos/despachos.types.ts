import { ErrorDominio } from '../../lib/errores.ts';
import type { SolicitudDTO } from '../solicitudes/solicitudes.types.ts';

export const DIAS_VIGENCIA_SANGRE = 42;

export const ESTADOS_DECISION_DESPACHO = ['Aceptado', 'Rechazado'] as const;
export type EstadoDecisionDespacho = (typeof ESTADOS_DECISION_DESPACHO)[number];

/**
 * Error de dominio específico para validaciones y reglas de gestión de despachos.
 */
export class ErrorDespacho extends ErrorDominio {}

export interface UnidadInventarioDisponible {
  id: number;
  idBolsa: string;
  tipoSangre: string;
  mlDisponibles: number;
  fechaIngreso: string;
  fechaVencimiento: string;
  diasRestantes: number;
  sedeCodigo: string;
  disponible: boolean;
}

export interface RecomendacionFefoResultado {
  unidadesRecomendadas: UnidadInventarioDisponible[];
  unidadesCompatiblesDisponibles: UnidadInventarioDisponible[];
  totalMlRecomendado: number;
  cubreRequerimiento: boolean;
  mlFaltantes: number;
}

export interface EntradaResolverDespacho {
  solicitudId: number;
  estado: string;
  unidadesIds?: number[];
}

export interface DetalleDespachoSolicitudDTO {
  solicitud: SolicitudDTO;
  recomendacion: RecomendacionFefoResultado;
  integracionInventarioActiva: boolean;
}

export interface ProveedorInventario {
  integracionStockActiva: boolean;
  listarUnidadesDisponiblesPorSede: (
    sedeCodigo: string,
    ahora?: Date,
  ) => Promise<UnidadInventarioDisponible[]>;
  descontarUnidadesEnDespacho: (params: {
    solicitudId: number;
    sedeCodigo: string;
    unidadesIds: number[];
  }) => Promise<void>;
}
