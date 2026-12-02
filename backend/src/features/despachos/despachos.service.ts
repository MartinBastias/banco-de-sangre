import {
  actualizarEstadoSolicitudSiPendienteDB,
  buscarSolicitudPorIdDB,
} from '../solicitudes/solicitudes.repository.ts';
import type {
  EstadoSolicitud,
  RegistroSolicitudDB,
} from '../solicitudes/solicitudes.types.ts';
import { mapearSolicitudADTO } from '../solicitudes/solicitudes.validation.ts';
import {
  confirmarDespachoAceptadoTransaccional,
  listarUnidadesDisponiblesSedeFefo,
} from './despachos.inventario.ts';
import {
  type DetalleDespachoSolicitudDTO,
  type EntradaResolverDespacho,
  ErrorDespacho,
  type InventarioDTO,
  type ResultadoAceptarDespacho,
} from './despachos.types.ts';
import {
  generarRecomendacionFefo,
  validarEstadoDecisionDespacho,
  validarIdsUnidadesDespacho,
} from './despachos.validation.ts';

export interface DependenciasDespacho {
  buscarSolicitudPorId: (id: number) => Promise<RegistroSolicitudDB | null>;
  actualizarEstadoSiPendiente: (
    id: number,
    nuevoEstado: EstadoSolicitud,
  ) => Promise<RegistroSolicitudDB | null>;
  listarUnidadesSedeFefo: (sedeCodigo: string) => Promise<InventarioDTO[]>;
  confirmarDespachoAceptado: (params: {
    solicitudId: number;
    unidadesIds: number[];
  }) => Promise<ResultadoAceptarDespacho>;
}

const DEPENDENCIAS_POR_DEFECTO: DependenciasDespacho = {
  buscarSolicitudPorId: buscarSolicitudPorIdDB,
  actualizarEstadoSiPendiente: actualizarEstadoSolicitudSiPendienteDB,
  listarUnidadesSedeFefo: listarUnidadesDisponiblesSedeFefo,
  confirmarDespachoAceptado: confirmarDespachoAceptadoTransaccional,
};

function validarSolicitudId(solicitudId: number): number {
  if (!Number.isInteger(solicitudId) || solicitudId <= 0) {
    throw new ErrorDespacho(
      'El identificador de la solicitud debe ser un número entero positivo.',
      400,
    );
  }
  return solicitudId;
}

/**
 * Obtiene el detalle de una solicitud junto con las unidades disponibles compatibles en la sede
 * y la recomendación automática ordenada por prioridad FEFO.
 */
export async function obtenerDetalleDespachoSolicitud(
  solicitudId: number,
  dependencias: DependenciasDespacho = DEPENDENCIAS_POR_DEFECTO,
): Promise<DetalleDespachoSolicitudDTO> {
  const idValidado = validarSolicitudId(solicitudId);
  const solicitud = await dependencias.buscarSolicitudPorId(idValidado);

  if (!solicitud) {
    throw new ErrorDespacho('La solicitud indicada no existe.', 404);
  }

  const unidadesSede = await dependencias.listarUnidadesSedeFefo(
    solicitud.bancoCodigo,
  );

  const recomendacion = generarRecomendacionFefo(
    unidadesSede,
    solicitud.tiposSangre,
    solicitud.cantidadMl,
  );

  return {
    solicitud: mapearSolicitudADTO(solicitud),
    recomendacion,
  };
}

/**
 * Resuelve una solicitud pendiente como `Aceptado` (validando y descontando unidades en transacción)
 * o `Rechazado` (sin descontar inventario).
 */
export async function resolverSolicitudDespacho(
  entrada: EntradaResolverDespacho,
  dependencias: DependenciasDespacho = DEPENDENCIAS_POR_DEFECTO,
) {
  const idValidado = validarSolicitudId(entrada.solicitudId);
  const decision = validarEstadoDecisionDespacho(entrada.estado);

  if (decision === 'Rechazado') {
    const solicitud = await dependencias.buscarSolicitudPorId(idValidado);
    if (!solicitud) {
      throw new ErrorDespacho('La solicitud indicada no existe.', 404);
    }
    if (solicitud.estado !== 'Pendiente') {
      throw new ErrorDespacho(
        `La solicitud ${solicitud.codigoSolicitud} ya fue gestionada (estado actual: ${solicitud.estado}).`,
        409,
      );
    }

    const actualizada = await dependencias.actualizarEstadoSiPendiente(
      idValidado,
      'Rechazado',
    );
    if (!actualizada) {
      throw new ErrorDespacho(
        'La solicitud ya fue resuelta por otro usuario antes de confirmar el rechazo.',
        409,
      );
    }

    return {
      mensaje:
        'Solicitud rechazada correctamente sin descontar unidades del inventario.',
      solicitud: mapearSolicitudADTO(actualizada),
      unidadesDescontadas: [],
    };
  }

  const idsValidados = validarIdsUnidadesDespacho(entrada.unidadesIds);
  const resultado = await dependencias.confirmarDespachoAceptado({
    solicitudId: idValidado,
    unidadesIds: idsValidados,
  });

  return {
    mensaje:
      'Despacho aceptado y unidades descontadas del inventario de la sede.',
    solicitud: resultado.solicitud,
    unidadesDescontadas: resultado.unidadesDescontadas,
  };
}
