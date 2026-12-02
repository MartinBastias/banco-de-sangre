export const UMBRAL_CRITICO_DIAS = 5;
export const UMBRAL_PROXIMO_DIAS = 14;

export type NivelProximidadVencimiento = 'critico' | 'proximo' | 'normal';

export const MOTIVOS_BAJA_INVENTARIO = [
  'Vencimiento',
  'Muestra defectuosa',
  'Despacho hospitalario',
  'Otro',
] as const;

export interface UnidadInventario {
  id: number;
  idBolsa: string;
  sede: string;
  tipoSangre: string;
  mlCantidad: number;
  estado: string;
  motivoBaja: string | null;
  fechaBaja: string | null;
  fechaIngreso: string;
  fechaVencimiento: string;
  diasRestantes: number;
}

/**
 * Clasifica la proximidad de vencimiento de una unidad para su indicador visual.
 */
export function obtenerNivelProximidadVencimiento(
  diasRestantes: number,
): NivelProximidadVencimiento {
  if (diasRestantes <= UMBRAL_CRITICO_DIAS) {
    return 'critico';
  }
  if (diasRestantes <= UMBRAL_PROXIMO_DIAS) {
    return 'proximo';
  }
  return 'normal';
}

/**
 * Devuelve la etiqueta legible de urgencia según el nivel de proximidad al vencimiento.
 */
export function obtenerEtiquetaNivelVencimiento(
  nivel: NivelProximidadVencimiento,
): string {
  switch (nivel) {
    case 'critico':
      return 'Crítico';
    case 'proximo':
      return 'Próximo a vencer';
    case 'normal':
      return 'Vigente';
  }
}

/**
 * Formatea los días restantes antes de vencer de forma legible.
 */
export function formatearDiasRestantes(diasRestantes: number): string {
  if (diasRestantes <= 0) {
    return 'Vencida';
  }
  if (diasRestantes === 1) {
    return '1 día';
  }
  return `${diasRestantes} días`;
}

/**
 * Formatea una fecha ISO en formato legible local (es-CL).
 */
export function formatearFechaInventario(fechaIso: string): string {
  const fecha = new Date(fechaIso);
  if (Number.isNaN(fecha.getTime())) {
    return fechaIso;
  }
  return fecha.toLocaleString('es-CL', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

/**
 * Traduce el estado almacenado en BD a una etiqueta clara para la ficha.
 */
export function formatearEstadoUnidad(estado: string): string {
  if (estado === 'disponible') return 'Disponible';
  if (estado === 'descartada') return 'Descartada';
  if (estado === 'despachada') return 'Despachada';
  return estado;
}

/**
 * Construye la URL de consulta de inventario con sede obligatoria,
 * filtro opcional por tipo de sangre y activación opcional de orden FEFO.
 */
export function construirUrlConsultaInventario(
  apiUrl: string,
  params: {
    sede: string;
    tipoSangre?: string;
    fefoActivo?: boolean;
  },
): string {
  const query = new URLSearchParams();
  query.set('sede', params.sede);

  if (params.tipoSangre && params.tipoSangre.trim() !== '') {
    query.set('tipoSangre', params.tipoSangre.trim());
  }

  query.set('orden', params.fefoActivo ? 'fefo' : 'ingreso');

  return `${apiUrl}/api/inventario?${query.toString()}`;
}

/**
 * Genera el texto descriptivo del contador de unidades disponibles (T17).
 */
export function obtenerTextoConteoInventario(
  total: number,
  tipoSangreFiltro: string,
): string {
  const etiquetaUnidad = total === 1 ? 'unidad disponible' : 'unidades disponibles';
  if (tipoSangreFiltro.trim() !== '') {
    return `${total} ${etiquetaUnidad} de tipo ${tipoSangreFiltro}`;
  }
  return `${total} ${etiquetaUnidad} en la sede`;
}
