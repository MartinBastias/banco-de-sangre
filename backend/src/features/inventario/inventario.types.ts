import { ErrorDominio } from '../../lib/errores.ts';
import {
  TIPOS_SANGRE_VALIDOS,
  type TipoSangre,
} from '../ficha-medica/ficha-medica.types.ts';

export { TIPOS_SANGRE_VALIDOS, type TipoSangre };

/**
 * Vida útil estándar de una unidad de sangre total almacenada (en días).
 */
export const DIAS_VENCIMIENTO_SANGRE = 42;

export const ML_MINIMO_UNIDAD = 50;
export const ML_MAXIMO_UNIDAD = 1000;

/**
 * Error de dominio específico para validaciones y reglas del inventario de sangre.
 */
export class ErrorInventario extends ErrorDominio {}

/**
 * Datos de entrada enviados por el cliente al registrar una unidad en inventario.
 */
export interface EntradaRegistroInventario {
  idBolsa: string;
  tipoSangre: string;
  mlCantidad: number | string;
}

/**
 * Datos validados y normalizados listos para inserción en la base de datos.
 */
export interface DatosInventarioPreparados {
  idBolsa: string;
  tipoSangre: TipoSangre;
  mlCantidad: number;
  fechaVencimiento: Date;
}

/**
 * Fila tal como se lee desde la tabla `inventario_sangre` en la base de datos.
 */
export interface RegistroInventarioDB {
  id: number;
  idBolsa: string;
  tipoSangre: string;
  mlCantidad: number;
  fechaIngreso: Date | string;
  fechaVencimiento: Date | string;
}

/**
 * Representación serializable de una unidad de inventario para la respuesta HTTP.
 */
export interface InventarioDTO {
  id: number;
  idBolsa: string;
  tipoSangre: string;
  mlCantidad: number;
  fechaIngreso: string;
  fechaVencimiento: string;
  diasRestantes: number;
}

/**
 * Resumen de conteo de unidades de sangre en inventario.
 */
export interface ConteoInventario {
  total: number;
  porTipo: Record<string, number>;
}
