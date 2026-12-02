import { ErrorDominio } from '../../lib/errores.ts';
import { SEDES_VALIDAS, type SedeCodigo } from '../../lib/sedes.ts';
import {
  TIPOS_SANGRE_VALIDOS,
  type TipoSangre,
} from '../ficha-medica/ficha-medica.types.ts';

export { SEDES_VALIDAS, type SedeCodigo, TIPOS_SANGRE_VALIDOS, type TipoSangre };

/**
 * Vida útil estándar de una unidad de sangre total almacenada (en días).
 */
export const DIAS_VENCIMIENTO_SANGRE = 42;

export const ML_MINIMO_UNIDAD = 50;
export const ML_MAXIMO_UNIDAD = 1000;

export const ESTADOS_INVENTARIO_VALIDOS = [
  'disponible',
  'descartada',
  'despachada',
] as const;
export type EstadoInventario = (typeof ESTADOS_INVENTARIO_VALIDOS)[number];

export const ORDENES_INVENTARIO_VALIDOS = ['fefo', 'ingreso'] as const;
export type OrdenInventario = (typeof ORDENES_INVENTARIO_VALIDOS)[number];

export const MOTIVOS_BAJA_SUGERIDOS = [
  'Vencimiento',
  'Muestra defectuosa',
  'Despacho hospitalario',
  'Otro',
] as const;

export const MAX_LARGO_MOTIVO_BAJA = 200;

/**
 * Error de dominio específico para validaciones y reglas del inventario de sangre.
 */
export class ErrorInventario extends ErrorDominio {}

/**
 * Datos de entrada enviados por el cliente al registrar una unidad en inventario.
 */
export interface EntradaRegistroInventario {
  idBolsa: string;
  sede: string;
  tipoSangre: string;
  mlCantidad: number | string;
}

/**
 * Datos de entrada opcionales para registrar el motivo al dar de baja lógica una unidad.
 */
export interface EntradaBajaInventario {
  motivo?: string | null;
}

/**
 * Parámetros de consulta para listar el inventario disponible de una sede.
 */
export interface ConsultaInventarioParams {
  sede: string;
  tipoSangre?: string;
  orden?: string;
}

/**
 * Datos validados y normalizados listos para inserción en la base de datos.
 */
export interface DatosInventarioPreparados {
  idBolsa: string;
  sede: SedeCodigo;
  tipoSangre: TipoSangre;
  mlCantidad: number;
  fechaIngreso?: Date;
  fechaVencimiento: Date;
}

/**
 * Fila tal como se lee desde la tabla `inventario_sangre` en la base de datos.
 */
export interface RegistroInventarioDB {
  id: number;
  idBolsa: string;
  sede: string;
  tipoSangre: string;
  mlCantidad: number;
  estado: string;
  motivoBaja: string | null;
  fechaBaja: Date | string | null;
  fechaIngreso: Date | string;
  fechaVencimiento: Date | string;
}

/**
 * Representación serializable de una unidad de inventario para la respuesta HTTP.
 */
export interface InventarioDTO {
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
 * Resumen de conteo de unidades de sangre disponibles en una sede.
 */
export interface ConteoInventario {
  sede: SedeCodigo;
  total: number;
  porTipo: Record<string, number>;
}
