import {
  insertarSolicitudDB,
  listarSolicitudesDB,
} from './solicitudes.repository.ts';
import {
  BANCOS_SANGRE,
  type BancoSangreInfo,
  type EntradaRegistroSolicitud,
  ErrorSolicitud,
  obtenerBancosAlternativos,
  type RegistroSolicitudDB,
  type SolicitudDTO,
} from './solicitudes.types.ts';
import {
  generarCodigoSolicitud,
  mapearSolicitudADTO,
  validarYPrepararSolicitud,
} from './solicitudes.validation.ts';

const MAX_INTENTOS_CODIGO_SOLICITUD = 5;

/**
 * Registra una solicitud de unidades de sangre y retorna la solicitud creada junto con los bancos alternativos recomendados.
 */
export async function registrarSolicitud(entrada: EntradaRegistroSolicitud) {
  const datosBase = validarYPrepararSolicitud(entrada);

  let guardada: RegistroSolicitudDB | null = null;
  let codigoActual = datosBase.codigoSolicitud;

  for (let intento = 0; intento < MAX_INTENTOS_CODIGO_SOLICITUD; intento += 1) {
    try {
      guardada = await insertarSolicitudDB({
        ...datosBase,
        codigoSolicitud: codigoActual,
      });
      break;
    } catch (error) {
      if ((error as { code?: string })?.code === '23505') {
        codigoActual = generarCodigoSolicitud();
        continue;
      }
      throw error;
    }
  }

  if (!guardada) {
    throw new ErrorSolicitud(
      'No se pudo generar un código único para la solicitud.',
      500,
    );
  }

  return {
    mensaje: 'Solicitud de sangre registrada correctamente.',
    solicitud: mapearSolicitudADTO(guardada),
    bancosAlternativos: obtenerBancosAlternativos(guardada.bancoCodigo),
  };
}

/**
 * Lista todas las solicitudes hospitalarias registradas con su estado.
 */
export async function listarSolicitudes(): Promise<SolicitudDTO[]> {
  const filas = await listarSolicitudesDB();
  return filas.map(mapearSolicitudADTO);
}

/**
 * Retorna el catálogo de bancos recomendados, excluyendo opcionalmente el banco seleccionado.
 */
export function listarBancosSangre(codigoExcluir?: string): BancoSangreInfo[] {
  if (codigoExcluir && codigoExcluir.trim()) {
    return obtenerBancosAlternativos(codigoExcluir);
  }

  return [...BANCOS_SANGRE];
}
