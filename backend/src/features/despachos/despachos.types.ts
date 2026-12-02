import { ErrorDominio } from '../../lib/errores.ts';
import type { InventarioDTO } from '../inventario/inventario.types.ts';
import type { SolicitudDTO } from '../solicitudes/solicitudes.types.ts';

export type { InventarioDTO };

export const ESTADOS_DECISION_DESPACHO = ['Aceptado', 'Rechazado'] as const;
export type EstadoDecisionDespacho = (typeof ESTADOS_DECISION_DESPACHO)[number];

/**
 * Error de dominio específico para validaciones y reglas de gestión de despachos.
 */
export class ErrorDespacho extends ErrorDominio {}

export interface RecomendacionFefoResultado {
  unidadesRecomendadas: InventarioDTO[];
  unidadesCompatiblesDisponibles: InventarioDTO[];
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
}

export interface ResultadoAceptarDespacho {
  solicitud: SolicitudDTO;
  unidadesDescontadas: InventarioDTO[];
}
