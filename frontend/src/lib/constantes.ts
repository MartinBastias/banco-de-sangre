export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export const SEDES = [
  { codigo: 'cpp', nombre: 'Sede Concepción' },
  { codigo: 'spp', nombre: 'Sede San Pedro de la Paz' },
] as const;

export const obtenerNombreSede = (
  codigo: string,
  valorPorDefecto = '',
): string => {
  const encontrada = SEDES.find((sede) => sede.codigo === codigo);
  return encontrada ? encontrada.nombre : valorPorDefecto;
};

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

export const BANCOS_SANGRE: readonly BancoSangreCatalogo[] = [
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
] as const;

export const obtenerNombreBanco = (
  codigo: string,
  valorPorDefecto = '',
): string => {
  const encontrado = BANCOS_SANGRE.find((banco) => banco.codigo === codigo);
  return encontrado ? encontrado.nombre : valorPorDefecto;
};
