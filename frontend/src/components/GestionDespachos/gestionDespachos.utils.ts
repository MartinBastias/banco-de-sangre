import type { SolicitudSangreDTO } from '../HospitalSolicitante/solicitudSangre.utils.ts';
import type { UnidadInventario } from '../InventarioSangre/inventarioSangre.utils.ts';

export type EstadoDecisionDespacho = 'Aceptado' | 'Rechazado';

export interface RecomendacionFefoDTO {
  unidadesRecomendadas: UnidadInventario[];
  unidadesCompatiblesDisponibles: UnidadInventario[];
  totalMlRecomendado: number;
  cubreRequerimiento: boolean;
  mlFaltantes: number;
}

export interface DetalleDespachoDTO {
  solicitud: SolicitudSangreDTO;
  recomendacion: RecomendacionFefoDTO;
}

export interface ResumenSeleccionDespacho {
  unidadesSeleccionadas: UnidadInventario[];
  unidadesRestantes: UnidadInventario[];
  totalMlSeleccionado: number;
  cubreRequerimiento: boolean;
  mlFaltantes: number;
}

/**
 * Calcula las unidades seleccionadas, las restantes disponibles y si el volumen cubre lo requerido.
 */
export function calcularResumenSeleccion(
  unidadesDisponibles: readonly UnidadInventario[],
  idsSeleccionados: readonly number[],
  cantidadMlRequerida: number,
): ResumenSeleccionDespacho {
  const mapaPorId = new Map<number, UnidadInventario>();
  for (const unidad of unidadesDisponibles) {
    mapaPorId.set(unidad.id, unidad);
  }

  const conjuntoIds = new Set<number>();
  const unidadesSeleccionadas: UnidadInventario[] = [];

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
    (acumulado, unidad) => acumulado + unidad.mlCantidad,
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
  unidadesDisponibles: readonly UnidadInventario[];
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

  const mapaDisponibles = new Map<number, UnidadInventario>();
  for (const unidad of params.unidadesDisponibles) {
    mapaDisponibles.set(unidad.id, unidad);
  }

  let totalMl = 0;
  for (const id of params.idsSeleccionados) {
    const unidad = mapaDisponibles.get(id);
    if (!unidad || unidad.estado !== 'disponible') {
      return `La unidad seleccionada (#${id}) ya no está disponible en el inventario de la sede.`;
    }
    if (unidad.diasRestantes <= 0) {
      return `La unidad ${unidad.idBolsa} está vencida y no puede despacharse.`;
    }
    totalMl += unidad.mlCantidad;
  }

  if (totalMl < params.cantidadMlRequerida) {
    const faltantes = params.cantidadMlRequerida - totalMl;
    return `Las unidades seleccionadas suman ${totalMl} ml y faltan ${faltantes} ml para cubrir los ${params.cantidadMlRequerida} ml requeridos.`;
  }

  return null;
}
