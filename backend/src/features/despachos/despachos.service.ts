import {
  actualizarEstadoSolicitudSiPendienteDB,
  buscarSolicitudPorIdDB,
} from '../solicitudes/solicitudes.repository.ts';
import type {
  EstadoSolicitud,
  RegistroSolicitudDB,
} from '../solicitudes/solicitudes.types.ts';
import { mapearSolicitudADTO } from '../solicitudes/solicitudes.validation.ts';
import { proveedorInventarioProvisional } from './despachos.inventario.ts';
import {
  type DetalleDespachoSolicitudDTO,
  type EntradaResolverDespacho,
  ErrorDespacho,
  type ProveedorInventario,
} from './despachos.types.ts';
import {
  generarRecomendacionFefo,
  validarEstadoDecisionDespacho,
  validarUnidadesSeleccionadasParaAceptar,
} from './despachos.validation.ts';

export interface DependenciasDespacho {
  buscarSolicitudPorId: (id: number) => Promise<RegistroSolicitudDB | null>;
  actualizarEstadoSiPendiente: (
    id: number,
    nuevoEstado: EstadoSolicitud,
  ) => Promise<RegistroSolicitudDB | null>;
  proveedorInventario: ProveedorInventario;
}

const DEPENDENCIAS_POR_DEFECTO: DependenciasDespacho = {
  buscarSolicitudPorId: buscarSolicitudPorIdDB,
  actualizarEstadoSiPendiente: actualizarEstadoSolicitudSiPendienteDB,
  proveedorInventario: proveedorInventarioProvisional,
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

  const unidadesSede =
    await dependencias.proveedorInventario.listarUnidadesDisponiblesPorSede(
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
    integracionInventarioActiva:
      dependencias.proveedorInventario.integracionStockActiva,
  };
}

/**
 * Resuelve una solicitud pendiente como `Aceptado` (validando y descontando unidades)
 * o `Rechazado` (sin descontar inventario).
 */
export async function resolverSolicitudDespacho(
  entrada: EntradaResolverDespacho,
  dependencias: DependenciasDespacho = DEPENDENCIAS_POR_DEFECTO,
) {
  const idValidado = validarSolicitudId(entrada.solicitudId);
  const decision = validarEstadoDecisionDespacho(entrada.estado);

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

  if (decision === 'Rechazado') {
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

  const unidadesDisponiblesSede =
    await dependencias.proveedorInventario.listarUnidadesDisponiblesPorSede(
      solicitud.bancoCodigo,
    );

  const unidadesValidadas = validarUnidadesSeleccionadasParaAceptar({
    solicitud,
    unidadesIds: entrada.unidadesIds,
    unidadesDisponiblesSede,
  });

  await dependencias.proveedorInventario.descontarUnidadesEnDespacho({
    solicitudId: idValidado,
    sedeCodigo: solicitud.bancoCodigo,
    unidadesIds: unidadesValidadas.map((unidad) => unidad.id),
  });

  const actualizada = await dependencias.actualizarEstadoSiPendiente(
    idValidado,
    'Aceptado',
  );
  if (!actualizada) {
    throw new ErrorDespacho(
      'No se pudo actualizar el estado porque la solicitud cambió mientras se confirmaba el despacho.',
      409,
    );
  }

  return {
    mensaje:
      'Despacho aceptado y unidades descontadas del inventario de la sede.',
    solicitud: mapearSolicitudADTO(actualizada),
    unidadesDescontadas: unidadesValidadas,
  };
}
