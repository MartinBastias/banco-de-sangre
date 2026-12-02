export const SEDES_VALIDAS = ['cpp', 'spp'] as const;

export type SedeCodigo = (typeof SEDES_VALIDAS)[number];

export const NOMBRES_SEDE: Record<SedeCodigo, string> = {
  cpp: 'Sede Concepción',
  spp: 'Sede San Pedro de la Paz',
};

/**
 * Verifica si un código de sede pertenece al catálogo válido del sistema.
 */
export function esSedeValida(valor: string): valor is SedeCodigo {
  return (SEDES_VALIDAS as readonly string[]).includes(valor);
}
