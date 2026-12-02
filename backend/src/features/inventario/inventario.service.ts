import {
  buscarUnidadPorIdBolsaDB,
  buscarUnidadPorIdDB,
  contarUnidadesDB,
  contarUnidadesPorTipoDB,
  darDeBajaUnidadInventarioDB,
  insertarUnidadInventarioDB,
  listarInventarioDB,
} from './inventario.repository.ts';
import type {
  ConsultaInventarioParams,
  ConteoInventario,
  EntradaBajaInventario,
  EntradaRegistroInventario,
  InventarioDTO,
} from './inventario.types.ts';
import { ErrorInventario } from './inventario.types.ts';
import {
  mapearInventarioADTO,
  validarEntradaInventario,
  validarIdUnidadInventario,
  validarMotivoBaja,
  validarOrdenInventario,
  validarSedeInventario,
  validarTipoSangreInventario,
} from './inventario.validation.ts';

/**
 * Registra una nueva unidad de sangre en el inventario de una sede.
 *
 * Valida la entrada, verifica que la bolsa no exista ya en inventario,
 * calcula la fecha de vencimiento (42 días) y persiste el registro como disponible.
 */
export async function registrarUnidadInventario(
  entrada: EntradaRegistroInventario,
): Promise<{ mensaje: string; unidad: InventarioDTO }> {
  const datosPreparados = validarEntradaInventario(entrada);

  const existente = await buscarUnidadPorIdBolsaDB(datosPreparados.idBolsa);
  if (existente) {
    throw new ErrorInventario(
      'Esta bolsa ya se encuentra registrada en el inventario.',
      409,
    );
  }

  const guardada = await insertarUnidadInventarioDB(datosPreparados);

  return {
    mensaje: 'Unidad de sangre registrada en el inventario correctamente.',
    unidad: mapearInventarioADTO(guardada),
  };
}

/**
 * Lista las unidades disponibles y no vencidas del inventario de una sede.
 *
 * Permite filtrar por tipo de sangre y activar el ordenamiento FEFO
 * (proximidad de vencimiento ascendente), devolviendo además el conteo consistente.
 */
export async function listarInventario(
  consulta: ConsultaInventarioParams,
): Promise<{ unidades: InventarioDTO[]; total: number }> {
  const sede = validarSedeInventario(consulta.sede);
  const orden = validarOrdenInventario(consulta.orden);

  let tipoSangreFiltro: string | undefined;
  if (consulta.tipoSangre !== undefined && consulta.tipoSangre.trim() !== '') {
    tipoSangreFiltro = validarTipoSangreInventario(consulta.tipoSangre);
  }

  const ahora = new Date();
  const filas = await listarInventarioDB({
    sede,
    tipoSangre: tipoSangreFiltro,
    orden,
    ahora,
  });

  const unidades = filas.map((fila) => mapearInventarioADTO(fila, ahora));

  return {
    unidades,
    total: unidades.length,
  };
}

/**
 * Obtiene el detalle completo de una unidad de inventario por su ID.
 */
export async function obtenerUnidadInventario(
  idCrudo: number | string,
): Promise<InventarioDTO> {
  const id = validarIdUnidadInventario(idCrudo);
  const unidad = await buscarUnidadPorIdDB(id);

  if (!unidad) {
    throw new ErrorInventario(
      'La unidad de sangre solicitada no existe en el inventario.',
      404,
    );
  }

  return mapearInventarioADTO(unidad);
}

/**
 * Ejecuta la baja lógica de una unidad de sangre en el inventario,
 * cambiando su estado a `descartada` sin eliminar el registro físico.
 */
export async function darDeBajaUnidadInventario(
  idCrudo: number | string,
  entrada: EntradaBajaInventario = {},
): Promise<{ mensaje: string; unidad: InventarioDTO }> {
  const id = validarIdUnidadInventario(idCrudo);
  const motivoBaja = validarMotivoBaja(entrada.motivo);

  const existente = await buscarUnidadPorIdDB(id);
  if (!existente) {
    throw new ErrorInventario(
      'La unidad de sangre solicitada no existe en el inventario.',
      404,
    );
  }

  if (existente.estado !== 'disponible') {
    throw new ErrorInventario(
      'La unidad de sangre ya fue dada de baja anteriormente.',
      409,
    );
  }

  const actualizada = await darDeBajaUnidadInventarioDB(id, motivoBaja);
  if (!actualizada) {
    throw new ErrorInventario(
      'La unidad de sangre ya no se encuentra disponible para dar de baja.',
      409,
    );
  }

  return {
    mensaje: 'Unidad de sangre dada de baja del inventario correctamente.',
    unidad: mapearInventarioADTO(actualizada),
  };
}

/**
 * Obtiene el resumen de conteo de unidades disponibles y no vencidas en una sede.
 */
export async function obtenerConteoInventario(
  sedeCruda: string,
): Promise<ConteoInventario> {
  const sede = validarSedeInventario(sedeCruda);
  const ahora = new Date();
  const total = await contarUnidadesDB({ sede, ahora });
  const filasPorTipo = await contarUnidadesPorTipoDB({ sede, ahora });

  const porTipo: Record<string, number> = {};
  for (const fila of filasPorTipo) {
    porTipo[fila.tipoSangre] = fila.cantidad;
  }

  return { sede, total, porTipo };
}
