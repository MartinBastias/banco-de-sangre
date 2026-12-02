import {
  buscarSolicitudPorIdDB,
  type FiltrosSolicitudesDB,
  insertarSolicitudDB,
  listarSolicitudesDB,
} from './solicitudes.repository.ts';
import {
  BANCOS_SANGRE,
  type BancoSangreInfo,
  type EntradaRegistroSolicitud,
  ErrorSolicitud,
  ESTADOS_SOLICITUD_VALIDOS,
  type EstadoSolicitud,
  obtenerBancosAlternativos,
  obtenerBancoPorCodigo,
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
 * Lista todas las solicitudes hospitalarias registradas con filtros opcionales de sede y estado.
 */
export async function listarSolicitudes(
  filtros?: FiltrosSolicitudesDB,
): Promise<SolicitudDTO[]> {
  const filtrosValidados: FiltrosSolicitudesDB = {};

  if (filtros?.bancoCodigo !== undefined && filtros.bancoCodigo.trim() !== '') {
    const banco = obtenerBancoPorCodigo(filtros.bancoCodigo);
    if (!banco) {
      throw new ErrorSolicitud(
        'El código de sede/banco indicado no existe en el catálogo.',
        400,
      );
    }
    filtrosValidados.bancoCodigo = banco.codigo;
  }

  if (filtros?.estado !== undefined && filtros.estado.trim() !== '') {
    const estadoLimpio = filtros.estado.trim() as EstadoSolicitud;
    if (!ESTADOS_SOLICITUD_VALIDOS.includes(estadoLimpio)) {
      throw new ErrorSolicitud(
        `Estado de solicitud inválido. Valores permitidos: ${ESTADOS_SOLICITUD_VALIDOS.join(', ')}.`,
        400,
      );
    }
    filtrosValidados.estado = estadoLimpio;
  }

  const filas = await listarSolicitudesDB(filtrosValidados);
  return filas.map(mapearSolicitudADTO);
}

/**
 * Obtiene el detalle de una solicitud hospitalaria por su identificador numérico.
 */
export async function obtenerSolicitudPorId(
  id: number,
): Promise<SolicitudDTO> {
  if (!Number.isInteger(id) || id <= 0) {
    throw new ErrorSolicitud(
      'El identificador de la solicitud debe ser un número entero positivo.',
      400,
    );
  }

  const solicitud = await buscarSolicitudPorIdDB(id);
  if (!solicitud) {
    throw new ErrorSolicitud('La solicitud indicada no existe.', 404);
  }

  return mapearSolicitudADTO(solicitud);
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
