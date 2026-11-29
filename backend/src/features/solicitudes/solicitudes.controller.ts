import type { Request, Response } from 'express';
import { responderErrorControlador } from '../../lib/errores.ts';
import {
  listarBancosSangre,
  listarSolicitudes,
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
 * Controlador HTTP para listar todas las solicitudes de sangre con su estado.
 */
export const manejadorListarSolicitudes = async (
  _req: Request,
  res: Response,
) => {
  try {
    const solicitudes = await listarSolicitudes();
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
