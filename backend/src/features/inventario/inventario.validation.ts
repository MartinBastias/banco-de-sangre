import {
  type DatosInventarioPreparados,
  DIAS_VENCIMIENTO_SANGRE,
  type EntradaRegistroInventario,
  ErrorInventario,
  type InventarioDTO,
  ML_MAXIMO_UNIDAD,
  ML_MINIMO_UNIDAD,
  type RegistroInventarioDB,
  TIPOS_SANGRE_VALIDOS,
  type TipoSangre,
} from './inventario.types.ts';

/**
 * Valida que el ID de bolsa sea un texto no vacío.
 * La existencia real de la bolsa en la tabla `donaciones` se verifica
 * por la restricción FK en la base de datos.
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
 * Calcula la fecha de vencimiento sumando los días de vida útil estándar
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
 * Retorna un número negativo si la unidad ya venció.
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
  const tipoSangre = validarTipoSangreInventario(entrada.tipoSangre);
  const mlCantidad = validarMlCantidad(entrada.mlCantidad);
  const fechaVencimiento = calcularFechaVencimiento(fechaIngreso);

  return {
    idBolsa,
    tipoSangre,
    mlCantidad,
    fechaVencimiento,
  };
}

/**
 * Convierte una fila persistida de inventario en su representación DTO serializable.
 * Incluye el cálculo de días restantes hasta el vencimiento.
 */
export function mapearInventarioADTO(fila: RegistroInventarioDB): InventarioDTO {
  const fechaIngreso =
    fila.fechaIngreso instanceof Date
      ? fila.fechaIngreso
      : new Date(fila.fechaIngreso);

  const fechaVencimiento =
    fila.fechaVencimiento instanceof Date
      ? fila.fechaVencimiento
      : new Date(fila.fechaVencimiento);

  return {
    id: fila.id,
    idBolsa: fila.idBolsa,
    tipoSangre: fila.tipoSangre,
    mlCantidad: fila.mlCantidad,
    fechaIngreso: fechaIngreso.toISOString(),
    fechaVencimiento: fechaVencimiento.toISOString(),
    diasRestantes: calcularDiasRestantes(fechaVencimiento),
  };
}
