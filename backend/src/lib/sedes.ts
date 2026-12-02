import {
  BANCOS_SANGRE,
  CODIGOS_BANCOS_SANGRE,
  type CodigoBancoSangre,
} from './bancos.ts';

export const SEDES_VALIDAS = CODIGOS_BANCOS_SANGRE;

export type SedeCodigo = CodigoBancoSangre;

export const NOMBRES_SEDE: Record<SedeCodigo, string> = Object.fromEntries(
  BANCOS_SANGRE.map((banco) => [banco.codigo, banco.nombre]),
) as Record<SedeCodigo, string>;

/**
 * Verifica si un código de sede pertenece al catálogo único de bancos del sistema.
 */
export function esSedeValida(valor: string): valor is SedeCodigo {
  return (SEDES_VALIDAS as readonly string[]).includes(valor);
}
