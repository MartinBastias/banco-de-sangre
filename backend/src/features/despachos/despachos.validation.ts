import {
  obtenerFechaYMinutosActuales,
  sumarDiasIso,
} from '../../lib/fechas.ts';
import type { RegistroSolicitudDB } from '../solicitudes/solicitudes.types.ts';
import {
  DIAS_VIGENCIA_SANGRE,
  ErrorDespacho,
  ESTADOS_DECISION_DESPACHO,
  type EstadoDecisionDespacho,
  type RecomendacionFefoResultado,
  type UnidadInventarioDisponible,
} from './despachos.types.ts';

const MS_POR_DIA = 86_400_000;

function fechaIsoADiaUtc(fechaIso: string): number {
  const [anio, mes, dia] = fechaIso.split('-').map(Number);
  return Date.UTC(anio, mes - 1, dia);
}

function extraerDiaClinica(fechaIngreso: Date | string): string {
  if (typeof fechaIngreso === 'string') {
    const limpio = fechaIngreso.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(limpio)) {
      return limpio;
    }
    const parsed = new Date(limpio);
    if (!Number.isNaN(parsed.getTime())) {
      return obtenerFechaYMinutosActuales(parsed).fechaActual;
    }
    throw new ErrorDespacho(
      `Fecha de ingreso de unidad inválida: ${fechaIngreso}.`,
      400,
    );
  }

  return obtenerFechaYMinutosActuales(fechaIngreso).fechaActual;
}

/**
 * Calcula la fecha de vencimiento (42 días) y los días restantes de vigencia respecto a la fecha clínica actual.
 */
export function calcularVigenciaUnidad(
  fechaIngreso: Date | string,
  ahora: Date = new Date(),
): {
  fechaIngresoDia: string;
  fechaVencimiento: string;
  diasRestantes: number;
  estaVencida: boolean;
} {
  const fechaIngresoDia = extraerDiaClinica(fechaIngreso);
  const fechaVencimiento = sumarDiasIso(fechaIngresoDia, DIAS_VIGENCIA_SANGRE);
  const { fechaActual } = obtenerFechaYMinutosActuales(ahora);

  const diasRestantes = Math.round(
    (fechaIsoADiaUtc(fechaVencimiento) - fechaIsoADiaUtc(fechaActual)) /
      MS_POR_DIA,
  );

  return {
    fechaIngresoDia,
    fechaVencimiento,
    diasRestantes,
    estaVencida: diasRestantes <= 0,
  };
}

/**
 * Ordena las unidades por prioridad FEFO (First Expired, First Out): menor tiempo restante primero.
 */
export function ordenarUnidadesPorFefo(
  unidades: readonly UnidadInventarioDisponible[],
): UnidadInventarioDisponible[] {
  return [...unidades].sort((a, b) => {
    if (a.diasRestantes !== b.diasRestantes) {
      return a.diasRestantes - b.diasRestantes;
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
  unidadesDisponibles: readonly UnidadInventarioDisponible[],
  tiposSangreSolicitados: readonly string[],
  cantidadMlRequerida: number,
): RecomendacionFefoResultado {
  const tiposPermitidos = new Set(
    tiposSangreSolicitados.map((tipo) => tipo.trim().toUpperCase()),
  );

  const compatibles = ordenarUnidadesPorFefo(
    unidadesDisponibles.filter(
      (unidad) =>
        unidad.disponible &&
        unidad.diasRestantes > 0 &&
        tiposPermitidos.has(unidad.tipoSangre.trim().toUpperCase()),
    ),
  );

  const unidadesRecomendadas: UnidadInventarioDisponible[] = [];
  let totalMlRecomendado = 0;

  for (const unidad of compatibles) {
    if (totalMlRecomendado >= cantidadMlRequerida) {
      break;
    }
    unidadesRecomendadas.push(unidad);
    totalMlRecomendado += unidad.mlDisponibles;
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
 * Valida que la solicitud siga pendiente y que las unidades seleccionadas existan, estén disponibles,
 * vigentes, sean compatibles y cubran el volumen requerido antes de aceptar el despacho.
 */
export function validarUnidadesSeleccionadasParaAceptar(params: {
  solicitud: RegistroSolicitudDB;
  unidadesIds: unknown;
  unidadesDisponiblesSede: readonly UnidadInventarioDisponible[];
}): UnidadInventarioDisponible[] {
  const { solicitud, unidadesIds, unidadesDisponiblesSede } = params;

  if (solicitud.estado !== 'Pendiente') {
    throw new ErrorDespacho(
      `La solicitud ${solicitud.codigoSolicitud} ya fue gestionada (estado actual: ${solicitud.estado}).`,
      409,
    );
  }

  if (!Array.isArray(unidadesIds) || unidadesIds.length === 0) {
    throw new ErrorDespacho(
      'Debes seleccionar al menos una unidad de sangre para aceptar el despacho.',
      400,
    );
  }

  const mapaDisponibles = new Map<number, UnidadInventarioDisponible>();
  for (const unidad of unidadesDisponiblesSede) {
    mapaDisponibles.set(unidad.id, unidad);
  }

  const tiposPermitidos = new Set(
    solicitud.tiposSangre.map((tipo) => tipo.trim().toUpperCase()),
  );
  const vistos = new Set<number>();
  const seleccionadas: UnidadInventarioDisponible[] = [];
  let totalMl = 0;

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

    const unidad = mapaDisponibles.get(idCrudo);
    if (!unidad || !unidad.disponible) {
      throw new ErrorDespacho(
        `La unidad #${idCrudo} ya no está disponible en el inventario de la sede.`,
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
    totalMl += unidad.mlDisponibles;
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
