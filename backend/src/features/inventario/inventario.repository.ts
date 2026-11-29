import { asc, count, eq } from 'drizzle-orm';
import { db } from '../../lib/db/index.ts';
import { inventarioSangre } from '../../lib/db/schema.ts';
import type {
  DatosInventarioPreparados,
  RegistroInventarioDB,
} from './inventario.types.ts';

const COLUMNAS_INVENTARIO = {
  id: inventarioSangre.id,
  idBolsa: inventarioSangre.idBolsa,
  tipoSangre: inventarioSangre.tipoSangre,
  mlCantidad: inventarioSangre.mlCantidad,
  fechaIngreso: inventarioSangre.fechaIngreso,
  fechaVencimiento: inventarioSangre.fechaVencimiento,
};

/**
 * Lista las unidades de inventario ordenadas por fecha de vencimiento ascendente (FEFO),
 * opcionalmente filtradas por tipo de sangre.
 */
export async function listarInventarioDB(
  tipoSangre?: string,
): Promise<RegistroInventarioDB[]> {
  const ordenamiento = [
    asc(inventarioSangre.fechaVencimiento),
    asc(inventarioSangre.id),
  ];

  if (tipoSangre) {
    return db
      .select(COLUMNAS_INVENTARIO)
      .from(inventarioSangre)
      .where(eq(inventarioSangre.tipoSangre, tipoSangre))
      .orderBy(...ordenamiento);
  }

  return db
    .select(COLUMNAS_INVENTARIO)
    .from(inventarioSangre)
    .orderBy(...ordenamiento);
}

/**
 * Busca una unidad de inventario por su identificador numérico.
 */
export async function buscarUnidadPorIdDB(
  id: number,
): Promise<RegistroInventarioDB | null> {
  const [unidad] = await db
    .select(COLUMNAS_INVENTARIO)
    .from(inventarioSangre)
    .where(eq(inventarioSangre.id, id))
    .limit(1);

  return unidad ?? null;
}

/**
 * Busca una unidad de inventario por su ID de bolsa.
 */
export async function buscarUnidadPorIdBolsaDB(
  idBolsa: string,
): Promise<RegistroInventarioDB | null> {
  const [unidad] = await db
    .select(COLUMNAS_INVENTARIO)
    .from(inventarioSangre)
    .where(eq(inventarioSangre.idBolsa, idBolsa))
    .limit(1);

  return unidad ?? null;
}

/**
 * Inserta una nueva unidad de sangre en el inventario.
 */
export async function insertarUnidadInventarioDB(
  datos: DatosInventarioPreparados,
): Promise<RegistroInventarioDB> {
  const [creada] = await db
    .insert(inventarioSangre)
    .values({
      idBolsa: datos.idBolsa,
      tipoSangre: datos.tipoSangre,
      mlCantidad: datos.mlCantidad,
      fechaVencimiento: datos.fechaVencimiento,
    })
    .returning(COLUMNAS_INVENTARIO);

  return creada;
}

/**
 * Elimina una unidad del inventario por su identificador numérico.
 * Retorna la unidad eliminada o `null` si no existía.
 */
export async function eliminarUnidadInventarioDB(
  id: number,
): Promise<RegistroInventarioDB | null> {
  const [eliminada] = await db
    .delete(inventarioSangre)
    .where(eq(inventarioSangre.id, id))
    .returning(COLUMNAS_INVENTARIO);

  return eliminada ?? null;
}

/**
 * Cuenta el total de unidades en el inventario,
 * opcionalmente filtradas por tipo de sangre.
 */
export async function contarUnidadesDB(
  tipoSangre?: string,
): Promise<number> {
  const consulta = db
    .select({ cantidad: count(inventarioSangre.id) })
    .from(inventarioSangre);

  if (tipoSangre) {
    const [resultado] = await consulta.where(
      eq(inventarioSangre.tipoSangre, tipoSangre),
    );
    return resultado?.cantidad ?? 0;
  }

  const [resultado] = await consulta;
  return resultado?.cantidad ?? 0;
}

/**
 * Cuenta las unidades de inventario agrupadas por tipo de sangre.
 * Retorna un arreglo de objetos `{ tipoSangre, cantidad }` ordenado alfabéticamente.
 */
export async function contarUnidadesPorTipoDB(): Promise<
  { tipoSangre: string; cantidad: number }[]
> {
  return db
    .select({
      tipoSangre: inventarioSangre.tipoSangre,
      cantidad: count(inventarioSangre.id),
    })
    .from(inventarioSangre)
    .groupBy(inventarioSangre.tipoSangre)
    .orderBy(asc(inventarioSangre.tipoSangre));
}
