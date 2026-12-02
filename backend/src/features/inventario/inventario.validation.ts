import { esSedeValida } from '../../lib/sedes.ts';
import {
  type DatosInventarioPreparados,
  DIAS_VENCIMIENTO_SANGRE,
  type EntradaRegistroInventario,
  ErrorInventario,
  type InventarioDTO,
  MAX_LARGO_MOTIVO_BAJA,
  ML_MAXIMO_UNIDAD,
  ML_MINIMO_UNIDAD,
  ORDENES_INVENTARIO_VALIDOS,
  type OrdenInventario,
  type RegistroInventarioDB,
  SEDES_VALIDAS,
  type SedeCodigo,
  TIPOS_SANGRE_VALIDOS,
  type TipoSangre,
} from './inventario.types.ts';

/**
 * Valida que el ID de bolsa sea un texto no vacío y lo normaliza a mayúsculas.
 */
export function validarIdBolsaInventario(valor: unknown): string {
  if (typeof valor !== 'string' || !valor.trim()) {
    throw new ErrorInventario(
      'El ID de bolsa es obligatorio y debe ser texto válido.',
      400,
    );
  }

  return valor.trim().toUpperCase();
}

/**
 * Valida que la sede pertenezca al catálogo permitido y la normaliza a minúsculas.
 */
export function validarSedeInventario(valor: unknown): SedeCodigo {
  if (typeof valor !== 'string' || !valor.trim()) {
    throw new ErrorInventario(
      `La sede es obligatoria y debe ser una de: ${SEDES_VALIDAS.join(', ')}.`,
      400,
    );
  }

  const normalizada = valor.trim().toLowerCase();
  if (!esSedeValida(normalizada)) {
    throw new ErrorInventario(
      `La sede debe ser una de: ${SEDES_VALIDAS.join(', ')}.`,
      400,
    );
  }

  return normalizada;
}

/**
 * Valida que el tipo de sangre pertenezca al catálogo permitido.
 */
export function validarTipoSangreInventario(valor: unknown): TipoSangre {
  if (typeof valor !== 'string') {
    throw new ErrorInventario(
      `El tipo de sangre debe ser uno de: ${TIPOS_SANGRE_VALIDOS.join(', ')}.`,
      400,
    );
  }

  const limpio = valor.trim().toUpperCase() as TipoSangre;
  if (!TIPOS_SANGRE_VALIDOS.includes(limpio)) {
    throw new ErrorInventario(
      `El tipo de sangre debe ser uno de: ${TIPOS_SANGRE_VALIDOS.join(', ')}.`,
      400,
    );
  }

  return limpio;
}

/**
 * Valida el criterio de ordenamiento para el listado del inventario.
 * Si no se especifica, utiliza el orden por fecha de ingreso (`ingreso`).
 */
export function validarOrdenInventario(valor: unknown): OrdenInventario {
  if (valor === undefined || valor === null || valor === '') {
    return 'ingreso';
  }

  if (typeof valor !== 'string') {
    throw new ErrorInventario(
      `El criterio de orden debe ser uno de: ${ORDENES_INVENTARIO_VALIDOS.join(', ')}.`,
      400,
    );
  }

  const limpio = valor.trim().toLowerCase() as OrdenInventario;
  if (!ORDENES_INVENTARIO_VALIDOS.includes(limpio)) {
    throw new ErrorInventario(
      `El criterio de orden debe ser uno de: ${ORDENES_INVENTARIO_VALIDOS.join(', ')}.`,
      400,
    );
  }

  return limpio;
}

/**
 * Valida que el identificador numérico de la unidad en inventario sea un entero positivo.
 */
export function validarIdUnidadInventario(valor: unknown): number {
  const esTipoValido =
    typeof valor === 'number' ||
    (typeof valor === 'string' && valor.trim() !== '');
  const id = esTipoValido ? Number(valor) : NaN;

  if (!Number.isInteger(id) || id <= 0) {
    throw new ErrorInventario(
      'El identificador de la unidad debe ser un número entero positivo.',
      400,
    );
  }

  return id;
}

/**
 * Valida y normaliza el motivo opcional de baja lógica.
 */
export function validarMotivoBaja(valor: unknown): string | null {
  if (valor === undefined || valor === null) {
    return null;
  }

  if (typeof valor !== 'string') {
    throw new ErrorInventario(
      'El motivo de baja debe ser un texto válido.',
      400,
    );
  }

  const limpio = valor.trim();
  if (!limpio) {
    return null;
  }

  if (limpio.length > MAX_LARGO_MOTIVO_BAJA) {
    throw new ErrorInventario(
      `El motivo de baja no puede superar los ${MAX_LARGO_MOTIVO_BAJA} caracteres.`,
      400,
    );
  }

  return limpio;
}

/**
 * Valida que la cantidad en mililitros sea un entero finito dentro del rango [50, 1000].
 */
export function validarMlCantidad(valor: unknown): number {
  const esTipoValido =
    typeof valor === 'number' ||
    (typeof valor === 'string' && valor.trim() !== '');
  const numero = esTipoValido ? Number(valor) : NaN;

  if (
    !Number.isFinite(numero) ||
    !Number.isInteger(numero) ||
    numero < ML_MINIMO_UNIDAD ||
    numero > ML_MAXIMO_UNIDAD
  ) {
    throw new ErrorInventario(
      `La cantidad debe ser un número entero entre ${ML_MINIMO_UNIDAD} y ${ML_MAXIMO_UNIDAD} ml.`,
      400,
    );
  }

  return numero;
}

/**
 * Calcula la fecha de vencimiento sumando los días de vida útil estándar (42 días)
 * a la fecha de ingreso proporcionada.
 */
export function calcularFechaVencimiento(
  fechaIngreso: Date = new Date(),
): Date {
  const vencimiento = new Date(fechaIngreso.getTime());
  vencimiento.setDate(vencimiento.getDate() + DIAS_VENCIMIENTO_SANGRE);
  return vencimiento;
}

/**
 * Calcula los días restantes hasta el vencimiento de una unidad.
 * Retorna un número <= 0 si la unidad ya venció.
 */
export function calcularDiasRestantes(
  fechaVencimiento: Date | string,
  ahora: Date = new Date(),
): number {
  const vencimiento =
    fechaVencimiento instanceof Date
      ? fechaVencimiento
      : new Date(fechaVencimiento);
  const diferenciaMs = vencimiento.getTime() - ahora.getTime();
  return Math.ceil(diferenciaMs / (1000 * 60 * 60 * 24));
}

/**
 * Valida y prepara los datos de entrada para registrar una unidad en inventario.
 * Calcula automáticamente la fecha de vencimiento (42 días desde el ingreso).
 */
export function validarEntradaInventario(
  entrada: EntradaRegistroInventario,
  fechaIngreso: Date = new Date(),
): DatosInventarioPreparados {
  const idBolsa = validarIdBolsaInventario(entrada.idBolsa);
  const sede = validarSedeInventario(entrada.sede);
  const tipoSangre = validarTipoSangreInventario(entrada.tipoSangre);
  const mlCantidad = validarMlCantidad(entrada.mlCantidad);
  const fechaVencimiento = calcularFechaVencimiento(fechaIngreso);

  return {
    idBolsa,
    sede,
    tipoSangre,
    mlCantidad,
    fechaIngreso,
    fechaVencimiento,
  };
}

/**
 * Convierte una fila persistida de inventario en su representación DTO serializable.
 */
export function mapearInventarioADTO(
  fila: RegistroInventarioDB,
  ahora: Date = new Date(),
): InventarioDTO {
  const fechaIngreso =
    fila.fechaIngreso instanceof Date
      ? fila.fechaIngreso
      : new Date(fila.fechaIngreso);

  const fechaVencimiento =
    fila.fechaVencimiento instanceof Date
      ? fila.fechaVencimiento
      : new Date(fila.fechaVencimiento);

  const fechaBaja =
    fila.fechaBaja === null || fila.fechaBaja === undefined
      ? null
      : fila.fechaBaja instanceof Date
        ? fila.fechaBaja.toISOString()
        : new Date(fila.fechaBaja).toISOString();

  return {
    id: fila.id,
    idBolsa: fila.idBolsa,
    sede: fila.sede,
    tipoSangre: fila.tipoSangre,
    mlCantidad: fila.mlCantidad,
    estado: fila.estado,
    motivoBaja: fila.motivoBaja ?? null,
    fechaBaja,
    fechaIngreso: fechaIngreso.toISOString(),
    fechaVencimiento: fechaVencimiento.toISOString(),
    diasRestantes: calcularDiasRestantes(fechaVencimiento, ahora),
  };
}
