import type { SolicitudSangreDTO } from '../HospitalSolicitante/solicitudSangre.utils.ts';

export type EstadoDecisionDespacho = 'Aceptado' | 'Rechazado';

export interface UnidadInventarioDTO {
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

export interface RecomendacionFefoDTO {
  unidadesRecomendadas: UnidadInventarioDTO[];
  unidadesCompatiblesDisponibles: UnidadInventarioDTO[];
  totalMlRecomendado: number;
  cubreRequerimiento: boolean;
  mlFaltantes: number;
}

export interface DetalleDespachoDTO {
  solicitud: SolicitudSangreDTO;
  recomendacion: RecomendacionFefoDTO;
  integracionInventarioActiva: boolean;
}

export interface ResumenSeleccionDespacho {
  unidadesSeleccionadas: UnidadInventarioDTO[];
  unidadesRestantes: UnidadInventarioDTO[];
  totalMlSeleccionado: number;
  cubreRequerimiento: boolean;
  mlFaltantes: number;
}

/**
 * Calcula las unidades seleccionadas, las restantes disponibles y si el volumen cubre lo requerido.
 */
export function calcularResumenSeleccion(
  unidadesDisponibles: readonly UnidadInventarioDTO[],
  idsSeleccionados: readonly number[],
  cantidadMlRequerida: number,
): ResumenSeleccionDespacho {
  const mapaPorId = new Map<number, UnidadInventarioDTO>();
  for (const unidad of unidadesDisponibles) {
    mapaPorId.set(unidad.id, unidad);
  }

  const conjuntoIds = new Set<number>();
  const unidadesSeleccionadas: UnidadInventarioDTO[] = [];

  for (const id of idsSeleccionados) {
    if (conjuntoIds.has(id)) {
      continue;
    }
    const unidad = mapaPorId.get(id);
    if (unidad) {
      conjuntoIds.add(id);
      unidadesSeleccionadas.push(unidad);
    }
  }

  const unidadesRestantes = unidadesDisponibles.filter(
    (unidad) => !conjuntoIds.has(unidad.id),
  );

  const totalMlSeleccionado = unidadesSeleccionadas.reduce(
    (acumulado, unidad) => acumulado + unidad.mlDisponibles,
    0,
  );

  const cubreRequerimiento =
    cantidadMlRequerida > 0 && totalMlSeleccionado >= cantidadMlRequerida;
  const mlFaltantes = Math.max(0, cantidadMlRequerida - totalMlSeleccionado);

  return {
    unidadesSeleccionadas,
    unidadesRestantes,
    totalMlSeleccionado,
    cubreRequerimiento,
    mlFaltantes,
  };
}

/**
 * Valida en cliente la decisión de despacho antes de abrir la ventana emergente de confirmación.
 */
export function validarDecisionDespachoLocal(params: {
  estadoActual: string;
  decision: EstadoDecisionDespacho | '';
  unidadesDisponibles: readonly UnidadInventarioDTO[];
  idsSeleccionados: readonly number[];
  cantidadMlRequerida: number;
}): string | null {
  if (params.estadoActual !== 'Pendiente') {
    return `La solicitud ya fue gestionada con estado "${params.estadoActual}".`;
  }

  if (params.decision !== 'Aceptado' && params.decision !== 'Rechazado') {
    return 'Debes seleccionar una decisión (Aceptado o Rechazado) antes de continuar.';
  }

  if (params.decision === 'Rechazado') {
    return null;
  }

  if (params.idsSeleccionados.length === 0) {
    return 'Debes seleccionar al menos una unidad de sangre para aceptar el despacho.';
  }

  const mapaDisponibles = new Map<number, UnidadInventarioDTO>();
  for (const unidad of params.unidadesDisponibles) {
    mapaDisponibles.set(unidad.id, unidad);
  }

  let totalMl = 0;
  for (const id of params.idsSeleccionados) {
    const unidad = mapaDisponibles.get(id);
    if (!unidad || !unidad.disponible) {
      return `La unidad seleccionada (#${id}) ya no está disponible en el inventario de la sede.`;
    }
    if (unidad.diasRestantes <= 0) {
      return `La unidad ${unidad.idBolsa} está vencida y no puede despacharse.`;
    }
    totalMl += unidad.mlDisponibles;
  }

  if (totalMl < params.cantidadMlRequerida) {
    const faltantes = params.cantidadMlRequerida - totalMl;
    return `Las unidades seleccionadas suman ${totalMl} ml y faltan ${faltantes} ml para cubrir los ${params.cantidadMlRequerida} ml requeridos.`;
  }

  return null;
}

/**
 * Formatea los días restantes antes de vencer para mostrar en la tarjeta FEFO.
 */
export function formatearVigenciaDias(diasRestantes: number): string {
  if (diasRestantes <= 0) {
    return 'Vencida';
  }
  if (diasRestantes === 1) {
    return 'Vence en 1 día';
  }
  return `Vence en ${diasRestantes} días`;
}

/**
 * Retorna la clase visual de urgencia FEFO según los días restantes antes del vencimiento.
 */
export function obtenerClaseVigencia(diasRestantes: number): string {
  if (diasRestantes <= 7) {
    return 'insignia-vigencia--critica';
  }
  if (diasRestantes <= 14) {
    return 'insignia-vigencia--alerta';
  }
  return 'insignia-vigencia--normal';
}
