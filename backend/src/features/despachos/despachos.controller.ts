import type { Request, Response } from 'express';
import { responderErrorControlador } from '../../lib/errores.ts';
import {
  obtenerDetalleDespachoSolicitud,
  resolverSolicitudDespacho,
} from './despachos.service.ts';

/**
 * Controlador HTTP para obtener el detalle de una solicitud y su recomendación FEFO de unidades.
 */
export const manejadorObtenerDetalleDespacho = async (
  req: Request,
  res: Response,
) => {
  try {
    const idCrudo = req.params?.id;
    const solicitudId = typeof idCrudo === 'string' ? Number(idCrudo) : NaN;
    const detalle = await obtenerDetalleDespachoSolicitud(solicitudId);
    return res.status(200).json(detalle);
  } catch (error) {
    return responderErrorControlador(
      res,
      error,
      'Error al consultar el detalle de despacho de la solicitud.',
      500,
    );
  }
};

/**
 * Controlador HTTP para aceptar o rechazar una solicitud de despacho tras confirmar la acción.
 */
export const manejadorResolverDespacho = async (
  req: Request,
  res: Response,
) => {
  try {
    const idCrudo = req.params?.id;
    const solicitudId = typeof idCrudo === 'string' ? Number(idCrudo) : NaN;
    const { estado, unidadesIds } = (req.body ?? {}) as {
      estado?: unknown;
      unidadesIds?: unknown;
    };

    if (typeof estado !== 'string' || !estado.trim()) {
      return res.status(400).json({
        error:
          'Debes indicar la decisión de despacho (estado: Aceptado o Rechazado).',
      });
    }

    const resultado = await resolverSolicitudDespacho({
      solicitudId,
      estado,
      unidadesIds: Array.isArray(unidadesIds)
        ? (unidadesIds as number[])
        : undefined,
    });

    return res.status(200).json(resultado);
  } catch (error) {
    return responderErrorControlador(
      res,
      error,
      'Error al procesar la decisión de despacho.',
      500,
    );
  }
};
