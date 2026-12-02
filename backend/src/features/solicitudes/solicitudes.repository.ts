import { and, desc, eq, type SQL } from 'drizzle-orm';
import { db } from '../../lib/db/index.ts';
import { solicitudesSangre } from '../../lib/db/schema.ts';
import type {
  DatosSolicitudPreparados,
  EstadoSolicitud,
  RegistroSolicitudDB,
} from './solicitudes.types.ts';

export const COLUMNAS_SOLICITUD = {
  id: solicitudesSangre.id,
  codigoSolicitud: solicitudesSangre.codigoSolicitud,
  hospitalSolicitante: solicitudesSangre.hospitalSolicitante,
  bancoCodigo: solicitudesSangre.bancoCodigo,
  bancoNombre: solicitudesSangre.bancoNombre,
  tiposSangre: solicitudesSangre.tiposSangre,
  cantidadMl: solicitudesSangre.cantidadMl,
  unidadSolicitada: solicitudesSangre.unidadSolicitada,
  cantidadOriginal: solicitudesSangre.cantidadOriginal,
  observaciones: solicitudesSangre.observaciones,
  estado: solicitudesSangre.estado,
  fechaRealizacion: solicitudesSangre.fechaRealizacion,
  fechaCreacion: solicitudesSangre.fechaCreacion,
};

/**
 * Inserta una nueva solicitud de sangre en la base de datos.
 */
export async function insertarSolicitudDB(
  datos: DatosSolicitudPreparados,
): Promise<RegistroSolicitudDB> {
  const [creada] = await db
    .insert(solicitudesSangre)
    .values({
      codigoSolicitud: datos.codigoSolicitud,
      hospitalSolicitante: datos.hospitalSolicitante,
      bancoCodigo: datos.bancoCodigo,
      bancoNombre: datos.bancoNombre,
      tiposSangre: datos.tiposSangre,
      cantidadMl: datos.cantidadMl,
      unidadSolicitada: datos.unidadSolicitada,
      cantidadOriginal: datos.cantidadOriginal,
      observaciones: datos.observaciones,
      estado: datos.estado,
      fechaRealizacion: datos.fechaRealizacion,
    })
    .returning(COLUMNAS_SOLICITUD);

  return creada;
}

export interface FiltrosSolicitudesDB {
  bancoCodigo?: string;
  estado?: string;
}

/**
 * Lista todas las solicitudes hospitalarias ordenadas de más reciente a más antigua, con filtros opcionales por sede y estado.
 */
export async function listarSolicitudesDB(
  filtros?: FiltrosSolicitudesDB,
): Promise<RegistroSolicitudDB[]> {
  const condiciones: SQL[] = [];

  if (filtros?.bancoCodigo) {
    condiciones.push(eq(solicitudesSangre.bancoCodigo, filtros.bancoCodigo));
  }
  if (filtros?.estado) {
    condiciones.push(eq(solicitudesSangre.estado, filtros.estado));
  }

  const consulta = db.select(COLUMNAS_SOLICITUD).from(solicitudesSangre);

  if (condiciones.length > 0) {
    return consulta
      .where(and(...condiciones))
      .orderBy(desc(solicitudesSangre.fechaCreacion), desc(solicitudesSangre.id));
  }

  return consulta.orderBy(
    desc(solicitudesSangre.fechaCreacion),
    desc(solicitudesSangre.id),
  );
}

/**
 * Busca una solicitud hospitalaria por su identificador numérico.
 */
export async function buscarSolicitudPorIdDB(
  id: number,
): Promise<RegistroSolicitudDB | null> {
  const [solicitud] = await db
    .select(COLUMNAS_SOLICITUD)
    .from(solicitudesSangre)
    .where(eq(solicitudesSangre.id, id))
    .limit(1);

  return solicitud ?? null;
}

/**
 * Actualiza el estado de una solicitud únicamente si aún permanece en estado `Pendiente`.
 */
export async function actualizarEstadoSolicitudSiPendienteDB(
  id: number,
  nuevoEstado: EstadoSolicitud,
): Promise<RegistroSolicitudDB | null> {
  const [actualizada] = await db
    .update(solicitudesSangre)
    .set({ estado: nuevoEstado })
    .where(
      and(
        eq(solicitudesSangre.id, id),
        eq(solicitudesSangre.estado, 'Pendiente'),
      ),
    )
    .returning(COLUMNAS_SOLICITUD);

  return actualizada ?? null;
}
