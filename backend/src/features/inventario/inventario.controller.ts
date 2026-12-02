import type { Request, Response } from 'express';
import { responderErrorControlador } from '../../lib/errores.ts';
import {
  darDeBajaUnidadInventario,
  listarInventario,
  obtenerConteoInventario,
  obtenerUnidadInventario,
  registrarUnidadInventario,
} from './inventario.service.ts';
import type {
  EntradaBajaInventario,
  EntradaRegistroInventario,
} from './inventario.types.ts';

/**
 * Controlador HTTP para listar las unidades disponibles de una sede,
 * con soporte para filtro por tipo de sangre y ordenamiento FEFO.
 */
export const manejadorListarInventario = async (
  req: Request,
  res: Response,
) => {
  try {
    const sede = typeof req.query?.sede === 'string' ? req.query.sede : '';
    const tipoSangre =
      typeof req.query?.tipoSangre === 'string'
        ? req.query.tipoSangre
        : undefined;
    const orden =
      typeof req.query?.orden === 'string' ? req.query.orden : undefined;

    const resultado = await listarInventario({ sede, tipoSangre, orden });
    return res.status(200).json(resultado);
  } catch (error) {
    return responderErrorControlador(
      res,
      error,
      'Error al consultar el inventario de sangre.',
      500,
    );
  }
};

/**
 * Controlador HTTP para obtener el conteo total y por tipo de unidades disponibles en una sede.
 */
export const manejadorConteoInventario = async (
  req: Request,
  res: Response,
) => {
  try {
    const sede = typeof req.query?.sede === 'string' ? req.query.sede : '';
    const conteo = await obtenerConteoInventario(sede);
    return res.status(200).json(conteo);
  } catch (error) {
    return responderErrorControlador(
      res,
      error,
      'Error al consultar el conteo del inventario.',
      500,
    );
  }
};

/**
 * Controlador HTTP para registrar manualmente una unidad en inventario vinculada a una bolsa existente.
 */
export const manejadorRegistrarUnidadInventario = async (
  req: Request,
  res: Response,
) => {
  try {
    const { idBolsa, sede, tipoSangre, mlCantidad } = (req.body ??
      {}) as Partial<EntradaRegistroInventario>;

    if (
      typeof idBolsa !== 'string' ||
      !idBolsa.trim() ||
      typeof sede !== 'string' ||
      !sede.trim() ||
      typeof tipoSangre !== 'string' ||
      !tipoSangre.trim() ||
      mlCantidad === undefined ||
      mlCantidad === null ||
      mlCantidad === ''
    ) {
      return res.status(400).json({
        error:
          'Faltan datos obligatorios para registrar la unidad en inventario (idBolsa, sede, tipoSangre, mlCantidad).',
      });
    }

    const resultado = await registrarUnidadInventario({
      idBolsa,
      sede,
      tipoSangre,
      mlCantidad,
    });

    return res.status(201).json(resultado);
  } catch (error) {
    const pgCode = (error as { code?: string })?.code;
    if (pgCode === '23505') {
      return res.status(409).json({
        error: 'Esta bolsa ya se encuentra registrada en el inventario.',
      });
    }
    if (pgCode === '23503') {
      return res.status(400).json({
        error:
          'El ID de bolsa especificado no corresponde a ninguna donación registrada.',
      });
    }

    return responderErrorControlador(
      res,
      error,
      'Error al registrar la unidad en el inventario.',
      500,
    );
  }
};

/**
 * Controlador HTTP para obtener la ficha detallada de una unidad de inventario por su ID.
 */
export const manejadorObtenerUnidadInventario = async (
  req: Request,
  res: Response,
) => {
  try {
    const id = typeof req.params?.id === 'string' ? req.params.id : '';
    const unidad = await obtenerUnidadInventario(id);
    return res.status(200).json({ unidad });
  } catch (error) {
    return responderErrorControlador(
      res,
      error,
      'Error al obtener el detalle de la unidad de sangre.',
      500,
    );
  }
};

/**
 * Controlador HTTP para ejecutar la baja lógica de una unidad de sangre en inventario.
 */
export const manejadorDarDeBajaUnidadInventario = async (
  req: Request,
  res: Response,
) => {
  try {
    const id = typeof req.params?.id === 'string' ? req.params.id : '';
    const { motivo } = (req.body ?? {}) as Partial<EntradaBajaInventario>;

    const resultado = await darDeBajaUnidadInventario(id, { motivo });
    return res.status(200).json(resultado);
  } catch (error) {
    return responderErrorControlador(
      res,
      error,
      'Error al dar de baja la unidad de sangre.',
      500,
    );
  }
};
