import type { Request, Response } from 'express';
import { responderErrorControlador } from '../../lib/errores.ts';
import {
  listarBancosSangre,
  listarSolicitudes,
  obtenerSolicitudPorId,
  registrarSolicitud,
} from './solicitudes.service.ts';
import type { EntradaRegistroSolicitud } from './solicitudes.types.ts';

/**
 * Controlador HTTP para registrar una nueva solicitud hospitalaria de sangre.
 */
export const manejadorRegistrarSolicitud = async (
  req: Request,
  res: Response,
) => {
  try {
    const {
      hospitalSolicitante,
      bancoCodigo,
      tiposSangre,
      cantidad,
      unidad,
      observaciones,
    } = (req.body ?? {}) as Partial<EntradaRegistroSolicitud>;

    if (
      typeof hospitalSolicitante !== 'string' ||
      !hospitalSolicitante.trim() ||
      typeof bancoCodigo !== 'string' ||
      !bancoCodigo.trim() ||
      !Array.isArray(tiposSangre) ||
      tiposSangre.length === 0 ||
      cantidad === undefined ||
      cantidad === null ||
      cantidad === '' ||
      typeof unidad !== 'string' ||
      !unidad.trim()
    ) {
      return res.status(400).json({
        error:
          'Faltan datos obligatorios para registrar la solicitud (hospitalSolicitante, bancoCodigo, tiposSangre, cantidad, unidad).',
      });
    }

    const resultado = await registrarSolicitud({
      hospitalSolicitante,
      bancoCodigo,
      tiposSangre,
      cantidad,
      unidad,
      observaciones,
    });

    return res.status(201).json(resultado);
  } catch (error) {
    if ((error as { code?: string })?.code === '23505') {
      return res.status(409).json({
        error: 'Ya existe una solicitud registrada con este código.',
      });
    }

    return responderErrorControlador(
      res,
      error,
      'Error al registrar la solicitud de sangre.',
      500,
    );
  }
};

/**
 * Controlador HTTP para listar todas las solicitudes de sangre con filtros opcionales de sede y estado.
 */
export const manejadorListarSolicitudes = async (
  req: Request,
  res: Response,
) => {
  try {
    const bancoCodigo =
      typeof req.query?.bancoCodigo === 'string'
        ? req.query.bancoCodigo
        : undefined;
    const estado =
      typeof req.query?.estado === 'string' ? req.query.estado : undefined;

    const solicitudes = await listarSolicitudes({ bancoCodigo, estado });
    return res.status(200).json({ solicitudes });
  } catch (error) {
    return responderErrorControlador(
      res,
      error,
      'Error al consultar las solicitudes de sangre.',
      500,
    );
  }
};

/**
 * Controlador HTTP para consultar el detalle de una solicitud hospitalaria por ID.
 */
export const manejadorObtenerSolicitudPorId = async (
  req: Request,
  res: Response,
) => {
  try {
    const idCrudo = req.params?.id;
    const id = typeof idCrudo === 'string' ? Number(idCrudo) : NaN;
    const solicitud = await obtenerSolicitudPorId(id);
    return res.status(200).json({ solicitud });
  } catch (error) {
    return responderErrorControlador(
      res,
      error,
      'Error al consultar el detalle de la solicitud.',
      500,
    );
  }
};

/**
 * Controlador HTTP para listar los bancos recomendados (completos o alternativos al excluir un código).
 */
export const manejadorListarBancosSangre = async (
  req: Request,
  res: Response,
) => {
  try {
    const excluir =
      typeof req.query?.excluir === 'string' ? req.query.excluir : undefined;
    const bancos = listarBancosSangre(excluir);
    return res.status(200).json({ bancos });
  } catch (error) {
    return responderErrorControlador(
      res,
      error,
      'Error al consultar los bancos de sangre recomendados.',
      500,
    );
  }
};
