import { and, asc, count, desc, eq, gt } from 'drizzle-orm';
import { db } from '../../lib/db/index.ts';
import { inventarioSangre } from '../../lib/db/schema.ts';
import type {
  DatosInventarioPreparados,
  OrdenInventario,
  RegistroInventarioDB,
  SedeCodigo,
} from './inventario.types.ts';

export const COLUMNAS_INVENTARIO = {
  id: inventarioSangre.id,
  idBolsa: inventarioSangre.idBolsa,
  sede: inventarioSangre.sede,
  tipoSangre: inventarioSangre.tipoSangre,
  mlCantidad: inventarioSangre.mlCantidad,
  estado: inventarioSangre.estado,
  motivoBaja: inventarioSangre.motivoBaja,
  fechaBaja: inventarioSangre.fechaBaja,
  fechaIngreso: inventarioSangre.fechaIngreso,
  fechaVencimiento: inventarioSangre.fechaVencimiento,
};

function construirCondicionesStockDisponible(params: {
  sede: SedeCodigo;
  tipoSangre?: string;
  ahora?: Date;
}) {
  const { sede, tipoSangre, ahora = new Date() } = params;
  const condiciones = [
    eq(inventarioSangre.sede, sede),
    eq(inventarioSangre.estado, 'disponible'),
    gt(inventarioSangre.fechaVencimiento, ahora),
  ];

  if (tipoSangre) {
    condiciones.push(eq(inventarioSangre.tipoSangre, tipoSangre));
  }

  return and(...condiciones);
}

/**
 * Lista las unidades disponibles y no vencidas de una sede específica,
 * con filtro opcional por tipo de sangre y ordenamiento FEFO o por ingreso.
 */
export async function listarInventarioDB(params: {
  sede: SedeCodigo;
  tipoSangre?: string;
  orden?: OrdenInventario;
  ahora?: Date;
}): Promise<RegistroInventarioDB[]> {
  const { sede, tipoSangre, orden = 'ingreso', ahora = new Date() } = params;

  const ordenamiento =
    orden === 'fefo'
      ? [asc(inventarioSangre.fechaVencimiento), asc(inventarioSangre.id)]
      : [desc(inventarioSangre.fechaIngreso), desc(inventarioSangre.id)];

  return db
    .select(COLUMNAS_INVENTARIO)
    .from(inventarioSangre)
    .where(construirCondicionesStockDisponible({ sede, tipoSangre, ahora }))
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
      sede: datos.sede,
      tipoSangre: datos.tipoSangre,
      mlCantidad: datos.mlCantidad,
      estado: 'disponible',
      ...(datos.fechaIngreso ? { fechaIngreso: datos.fechaIngreso } : {}),
      fechaVencimiento: datos.fechaVencimiento,
    })
    .returning(COLUMNAS_INVENTARIO);

  return creada;
}

/**
 * Realiza el borrado lógico de una unidad disponible en el inventario,
 * cambiando su estado a `descartada` y registrando motivo y fecha de baja.
 */
export async function darDeBajaUnidadInventarioDB(
  id: number,
  motivoBaja: string | null,
  fechaBaja: Date = new Date(),
): Promise<RegistroInventarioDB | null> {
  const [actualizada] = await db
    .update(inventarioSangre)
    .set({
      estado: 'descartada',
      motivoBaja,
      fechaBaja,
    })
    .where(
      and(
        eq(inventarioSangre.id, id),
        eq(inventarioSangre.estado, 'disponible'),
      ),
    )
    .returning(COLUMNAS_INVENTARIO);

  return actualizada ?? null;
}

/**
 * Cuenta el total de unidades disponibles y no vencidas en una sede,
 * opcionalmente filtradas por tipo de sangre.
 */
export async function contarUnidadesDB(params: {
  sede: SedeCodigo;
  tipoSangre?: string;
  ahora?: Date;
}): Promise<number> {
  const [resultado] = await db
    .select({ cantidad: count(inventarioSangre.id) })
    .from(inventarioSangre)
    .where(construirCondicionesStockDisponible(params));

  return resultado?.cantidad ?? 0;
}

/**
 * Cuenta las unidades disponibles y no vencidas de una sede agrupadas por tipo de sangre.
 */
export async function contarUnidadesPorTipoDB(params: {
  sede: SedeCodigo;
  ahora?: Date;
}): Promise<{ tipoSangre: string; cantidad: number }[]> {
  return db
    .select({
      tipoSangre: inventarioSangre.tipoSangre,
      cantidad: count(inventarioSangre.id),
    })
    .from(inventarioSangre)
    .where(
      construirCondicionesStockDisponible({
        sede: params.sede,
        ahora: params.ahora,
      }),
    )
    .groupBy(inventarioSangre.tipoSangre)
    .orderBy(asc(inventarioSangre.tipoSangre));
}
