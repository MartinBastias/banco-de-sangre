export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export const TIPOS_SANGRE = [
  'O+',
  'O-',
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
] as const;

export const ESTADOS_CLINICOS = [
  'Apto',
  'Diferido temporalmente',
  'Excluyente',
] as const;

export interface BancoSangreCatalogo {
  codigo: string;
  nombre: string;
  ciudad: string;
  direccion: string;
  telefono: string;
  tiempoEstimadoDespacho: string;
  recomendado: boolean;
}

/**
 * Obtiene el nombre legible de un banco/sede a partir del catálogo cargado desde el backend.
 */
export const obtenerNombreBanco = (
  bancos: readonly Pick<BancoSangreCatalogo, 'codigo' | 'nombre'>[],
  codigo: string,
  valorPorDefecto = codigo,
): string => {
  const encontrado = bancos.find((banco) => banco.codigo === codigo);
  return encontrado ? encontrado.nombre : valorPorDefecto;
};
