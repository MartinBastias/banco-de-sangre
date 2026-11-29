export interface BancoSangreInfo {
  codigo: string;
  nombre: string;
  ciudad: string;
  direccion: string;
  telefono: string;
  tiempoEstimadoDespacho: string;
  recomendado: boolean;
}

/**
 * Fuente única de verdad con el catálogo de bancos/sedes de sangre del sistema.
 */
export const BANCOS_SANGRE = [
  {
    codigo: 'cpp',
    nombre: 'Banco de Sangre Sede Concepción',
    ciudad: 'Concepción',
    direccion: 'Av. San Martín 1436, Concepción',
    telefono: '+56 41 272 1000',
    tiempoEstimadoDespacho: '30–45 min',
    recomendado: true,
  },
  {
    codigo: 'spp',
    nombre: 'Banco de Sangre Sede San Pedro de la Paz',
    ciudad: 'San Pedro de la Paz',
    direccion: 'Av. Pedro Aguirre Cerda 1055, San Pedro de la Paz',
    telefono: '+56 41 272 2100',
    tiempoEstimadoDespacho: '45–60 min',
    recomendado: true,
  },
  {
    codigo: 'higueras',
    nombre: 'Banco de Sangre Hospital Las Higueras',
    ciudad: 'Talcahuano',
    direccion: 'Alto Horno 777, Talcahuano',
    telefono: '+56 41 268 7000',
    tiempoEstimadoDespacho: '45–60 min',
    recomendado: true,
  },
  {
    codigo: 'biobio',
    nombre: 'Centro de Sangre Biobío',
    ciudad: 'Chiguayante',
    direccion: 'Av. Manuel Rodríguez 840, Chiguayante',
    telefono: '+56 41 240 5500',
    tiempoEstimadoDespacho: '50–70 min',
    recomendado: true,
  },
  {
    codigo: 'los-angeles',
    nombre: 'Banco de Sangre Dr. Víctor Ríos Ruiz',
    ciudad: 'Los Ángeles',
    direccion: 'Av. Ricardo Vicuña 147, Los Ángeles',
    telefono: '+56 43 233 6000',
    tiempoEstimadoDespacho: '90–120 min',
    recomendado: true,
  },
] as const satisfies readonly BancoSangreInfo[];

export type CodigoBancoSangre = (typeof BANCOS_SANGRE)[number]['codigo'];

export const CODIGOS_BANCOS_SANGRE: readonly CodigoBancoSangre[] =
  BANCOS_SANGRE.map((banco) => banco.codigo);

export function obtenerBancoPorCodigo(
  codigo: string,
): BancoSangreInfo | undefined {
  const normalizado = codigo.trim().toLowerCase();
  return BANCOS_SANGRE.find((banco) => banco.codigo === normalizado);
}

export function obtenerBancosAlternativos(
  codigoSeleccionado: string,
): BancoSangreInfo[] {
  const normalizado = codigoSeleccionado.trim().toLowerCase();
  return BANCOS_SANGRE.filter(
    (banco) => banco.recomendado && banco.codigo !== normalizado,
  );
}
