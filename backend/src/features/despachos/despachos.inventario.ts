import { and, eq, gt, inArray } from 'drizzle-orm';
import { db } from '../../lib/db/index.ts';
import { inventarioSangre, solicitudesSangre } from '../../lib/db/schema.ts';
import { esSedeValida } from '../../lib/sedes.ts';
import {
  COLUMNAS_INVENTARIO,
  listarInventarioDB,
} from '../inventario/inventario.repository.ts';
import { mapearInventarioADTO } from '../inventario/inventario.validation.ts';
import { COLUMNAS_SOLICITUD } from '../solicitudes/solicitudes.repository.ts';
import { mapearSolicitudADTO } from '../solicitudes/solicitudes.validation.ts';
import {
  ErrorDespacho,
  type InventarioDTO,
  type ResultadoAceptarDespacho,
} from './despachos.types.ts';
import {
  validarIdsUnidadesDespacho,
  validarUnidadesSeleccionadasParaAceptar,
} from './despachos.validation.ts';

/**
 * Consulta las unidades disponibles y vigentes de una sede ordenadas por FEFO
 * reutilizando el repositorio y mapeo de `inventario`.
 */
export async function listarUnidadesDisponiblesSedeFefo(
  sedeCodigo: string,
  ahora: Date = new Date(),
): Promise<InventarioDTO[]> {
  const normalizada = sedeCodigo.trim().toLowerCase();
  if (!esSedeValida(normalizada)) {
    throw new ErrorDespacho(
      `La sede "${sedeCodigo}" no pertenece al catálogo válido.`,
      400,
    );
  }

  const filas = await listarInventarioDB({
    sede: normalizada,
    orden: 'fefo',
    ahora,
  });

  return filas.map((fila) => mapearInventarioADTO(fila, ahora));
}

/**
 * Ejecuta de forma atómica (transacción PostgreSQL) la validación de disponibilidad,
 * el descuento de unidades en `inventario_sangre` (estado `despachada`)
 * y la actualización de `solicitudes_sangre` a estado `Aceptado`.
 */
export async function confirmarDespachoAceptadoTransaccional(params: {
  solicitudId: number;
  unidadesIds: number[];
  ahora?: Date;
}): Promise<ResultadoAceptarDespacho> {
  const { solicitudId, ahora = new Date() } = params;
  const idsValidados = validarIdsUnidadesDespacho(params.unidadesIds);

  return db.transaction(async (tx) => {
    const [solicitud] = await tx
      .select(COLUMNAS_SOLICITUD)
      .from(solicitudesSangre)
      .where(eq(solicitudesSangre.id, solicitudId))
      .limit(1);

    if (!solicitud) {
      throw new ErrorDespacho('La solicitud indicada no existe.', 404);
    }

    if (solicitud.estado !== 'Pendiente') {
      throw new ErrorDespacho(
        `La solicitud ${solicitud.codigoSolicitud} ya fue gestionada (estado actual: ${solicitud.estado}).`,
        409,
      );
    }

    const filasUnidades = await tx
      .select(COLUMNAS_INVENTARIO)
      .from(inventarioSangre)
      .where(inArray(inventarioSangre.id, idsValidados));

    const unidadesDTO = filasUnidades.map((fila) =>
      mapearInventarioADTO(fila, ahora),
    );

    validarUnidadesSeleccionadasParaAceptar({
      solicitud,
      unidadesIds: idsValidados,
      unidadesDisponiblesSede: unidadesDTO,
    });

    const actualizadas = await tx
      .update(inventarioSangre)
      .set({
        estado: 'despachada',
        motivoBaja: `Despacho hospitalario (${solicitud.codigoSolicitud})`,
        fechaBaja: ahora,
      })
      .where(
        and(
          inArray(inventarioSangre.id, idsValidados),
          eq(inventarioSangre.sede, solicitud.bancoCodigo),
          eq(inventarioSangre.estado, 'disponible'),
          gt(inventarioSangre.fechaVencimiento, ahora),
        ),
      )
      .returning(COLUMNAS_INVENTARIO);

    if (actualizadas.length !== idsValidados.length) {
      throw new ErrorDespacho(
        'Una o más unidades seleccionadas dejaron de estar disponibles en la sede. Revisa el inventario e intenta nuevamente.',
        409,
      );
    }

    const [solicitudActualizada] = await tx
      .update(solicitudesSangre)
      .set({ estado: 'Aceptado' })
      .where(
        and(
          eq(solicitudesSangre.id, solicitudId),
          eq(solicitudesSangre.estado, 'Pendiente'),
        ),
      )
      .returning(COLUMNAS_SOLICITUD);

    if (!solicitudActualizada) {
      throw new ErrorDespacho(
        'No se pudo actualizar el estado porque la solicitud cambió mientras se confirmaba el despacho.',
        409,
      );
    }

    return {
      solicitud: mapearSolicitudADTO(solicitudActualizada),
      unidadesDescontadas: actualizadas.map((fila) =>
        mapearInventarioADTO(fila, ahora),
      ),
    };
  });
}
