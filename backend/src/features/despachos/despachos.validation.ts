import type { RegistroSolicitudDB } from '../solicitudes/solicitudes.types.ts';
import {
  ErrorDespacho,
  ESTADOS_DECISION_DESPACHO,
  type EstadoDecisionDespacho,
  type InventarioDTO,
  type RecomendacionFefoResultado,
} from './despachos.types.ts';

/**
 * Ordena unidades de inventario por prioridad FEFO (menor fecha de vencimiento primero).
 */
export function ordenarUnidadesPorFefo(
  unidades: readonly InventarioDTO[],
): InventarioDTO[] {
  return [...unidades].sort((a, b) => {
    if (a.fechaVencimiento !== b.fechaVencimiento) {
      return a.fechaVencimiento.localeCompare(b.fechaVencimiento);
    }
    if (a.fechaIngreso !== b.fechaIngreso) {
      return a.fechaIngreso.localeCompare(b.fechaIngreso);
    }
    return a.id - b.id;
  });
}

/**
 * Filtra unidades disponibles, vigentes y compatibles con los tipos requeridos, ordena por FEFO
 * y recomienda automáticamente las unidades mínimas para cubrir el volumen solicitado.
 */
export function generarRecomendacionFefo(
  unidadesDisponibles: readonly InventarioDTO[],
  tiposSangreSolicitados: readonly string[],
  cantidadMlRequerida: number,
): RecomendacionFefoResultado {
  const tiposPermitidos = new Set(
    tiposSangreSolicitados.map((tipo) => tipo.trim().toUpperCase()),
  );

  const compatibles = ordenarUnidadesPorFefo(
    unidadesDisponibles.filter(
      (unidad) =>
        unidad.estado === 'disponible' &&
        unidad.diasRestantes > 0 &&
        tiposPermitidos.has(unidad.tipoSangre.trim().toUpperCase()),
    ),
  );

  const unidadesRecomendadas: InventarioDTO[] = [];
  let totalMlRecomendado = 0;

  for (const unidad of compatibles) {
    if (totalMlRecomendado >= cantidadMlRequerida) {
      break;
    }
    unidadesRecomendadas.push(unidad);
    totalMlRecomendado += unidad.mlCantidad;
  }

  const cubreRequerimiento =
    cantidadMlRequerida > 0 && totalMlRecomendado >= cantidadMlRequerida;
  const mlFaltantes = Math.max(0, cantidadMlRequerida - totalMlRecomendado);

  return {
    unidadesRecomendadas,
    unidadesCompatiblesDisponibles: compatibles,
    totalMlRecomendado,
    cubreRequerimiento,
    mlFaltantes,
  };
}

/**
 * Valida que el estado de decisión corresponda a `Aceptado` o `Rechazado`.
 */
export function validarEstadoDecisionDespacho(
  valor: unknown,
): EstadoDecisionDespacho {
  if (typeof valor !== 'string') {
    throw new ErrorDespacho(
      `La decisión de despacho debe ser una de: ${ESTADOS_DECISION_DESPACHO.join(', ')}.`,
      400,
    );
  }

  const limpio = valor.trim() as EstadoDecisionDespacho;
  if (!ESTADOS_DECISION_DESPACHO.includes(limpio)) {
    throw new ErrorDespacho(
      `La decisión de despacho debe ser una de: ${ESTADOS_DECISION_DESPACHO.join(', ')}.`,
      400,
    );
  }

  return limpio;
}

/**
 * Valida que la lista de IDs de unidades seleccionada sea un arreglo no vacío de enteros positivos sin duplicados.
 */
export function validarIdsUnidadesDespacho(unidadesIds: unknown): number[] {
  if (!Array.isArray(unidadesIds) || unidadesIds.length === 0) {
    throw new ErrorDespacho(
      'Debes seleccionar al menos una unidad de sangre para aceptar el despacho.',
      400,
    );
  }

  const vistos = new Set<number>();
  const validados: number[] = [];

  for (const idCrudo of unidadesIds) {
    if (
      typeof idCrudo !== 'number' ||
      !Number.isInteger(idCrudo) ||
      idCrudo <= 0
    ) {
      throw new ErrorDespacho(
        'Cada unidad seleccionada debe identificarse mediante un ID numérico válido.',
        400,
      );
    }

    if (vistos.has(idCrudo)) {
      throw new ErrorDespacho(
        `La unidad #${idCrudo} está duplicada en la selección.`,
        400,
      );
    }

    vistos.add(idCrudo);
    validados.push(idCrudo);
  }

  return validados;
}

/**
 * Valida que la solicitud siga pendiente y que las unidades seleccionadas existan en la sede,
 * estén disponibles, vigentes, sean compatibles y cubran el volumen requerido antes de aceptar el despacho.
 */
export function validarUnidadesSeleccionadasParaAceptar(params: {
  solicitud: RegistroSolicitudDB;
  unidadesIds: unknown;
  unidadesDisponiblesSede: readonly InventarioDTO[];
}): InventarioDTO[] {
  const { solicitud, unidadesIds, unidadesDisponiblesSede } = params;

  if (solicitud.estado !== 'Pendiente') {
    throw new ErrorDespacho(
      `La solicitud ${solicitud.codigoSolicitud} ya fue gestionada (estado actual: ${solicitud.estado}).`,
      409,
    );
  }

  const idsValidados = validarIdsUnidadesDespacho(unidadesIds);

  const mapaDisponibles = new Map<number, InventarioDTO>();
  for (const unidad of unidadesDisponiblesSede) {
    mapaDisponibles.set(unidad.id, unidad);
  }

  const tiposPermitidos = new Set(
    solicitud.tiposSangre.map((tipo) => tipo.trim().toUpperCase()),
  );
  const seleccionadas: InventarioDTO[] = [];
  let totalMl = 0;

  for (const id of idsValidados) {
    const unidad = mapaDisponibles.get(id);
    if (!unidad) {
      throw new ErrorDespacho(
        `La unidad #${id} no existe o no pertenece a la sede de la solicitud.`,
        409,
      );
    }

    if (unidad.sede !== solicitud.bancoCodigo) {
      throw new ErrorDespacho(
        `La unidad ${unidad.idBolsa} pertenece a otra sede (${unidad.sede}).`,
        409,
      );
    }

    if (unidad.estado !== 'disponible') {
      throw new ErrorDespacho(
        `La unidad ${unidad.idBolsa} ya no está disponible (estado: ${unidad.estado}).`,
        409,
      );
    }

    if (unidad.diasRestantes <= 0) {
      throw new ErrorDespacho(
        `La unidad ${unidad.idBolsa} está vencida y no puede despacharse.`,
        409,
      );
    }

    if (!tiposPermitidos.has(unidad.tipoSangre.trim().toUpperCase())) {
      throw new ErrorDespacho(
        `La unidad ${unidad.idBolsa} (${unidad.tipoSangre}) no es compatible con los tipos solicitados (${solicitud.tiposSangre.join(', ')}).`,
        400,
      );
    }

    seleccionadas.push(unidad);
    totalMl += unidad.mlCantidad;
  }

  if (totalMl < solicitud.cantidadMl) {
    const faltantes = solicitud.cantidadMl - totalMl;
    throw new ErrorDespacho(
      `Las unidades seleccionadas suman ${totalMl} ml y faltan ${faltantes} ml para cubrir los ${solicitud.cantidadMl} ml requeridos.`,
      400,
    );
  }

  return seleccionadas;
}
