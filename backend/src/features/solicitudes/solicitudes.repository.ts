import { desc } from 'drizzle-orm';
import { db } from '../../lib/db/index.ts';
import { solicitudesSangre } from '../../lib/db/schema.ts';
import type {
  DatosSolicitudPreparados,
  RegistroSolicitudDB,
} from './solicitudes.types.ts';

const COLUMNAS_SOLICITUD = {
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

/**
 * Lista todas las solicitudes hospitalarias ordenadas de más reciente a más antigua.
 */
export async function listarSolicitudesDB(): Promise<RegistroSolicitudDB[]> {
  return db
    .select(COLUMNAS_SOLICITUD)
    .from(solicitudesSangre)
    .orderBy(desc(solicitudesSangre.fechaCreacion), desc(solicitudesSangre.id));
}
