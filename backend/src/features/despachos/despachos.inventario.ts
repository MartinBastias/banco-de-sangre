import { listarDonacionesDB } from '../donaciones/donaciones.repository.ts';
import {
  ErrorDespacho,
  type ProveedorInventario,
  type UnidadInventarioDisponible,
} from './despachos.types.ts';
import {
  calcularVigenciaUnidad,
  ordenarUnidadesPorFefo,
} from './despachos.validation.ts';

/**
 * Adaptador provisional de inventario respaldado por las extracciones registradas en `donaciones`
 * hasta integrar las columnas de sede, baja lógica y descuento de stock de US 2.
 */
export const proveedorInventarioProvisional: ProveedorInventario = {
  integracionStockActiva: false,

  async listarUnidadesDisponiblesPorSede(
    sedeCodigo: string,
    ahora: Date = new Date(),
  ): Promise<UnidadInventarioDisponible[]> {
    // shortcut: donaciones aun no tiene columna sede ni baja logica de US 2; reemplazar al integrar US 2
    const donaciones = await listarDonacionesDB();

    const unidades: UnidadInventarioDisponible[] = [];
    for (const donacion of donaciones) {
      const vigencia = calcularVigenciaUnidad(donacion.fechaDonacion, ahora);
      if (vigencia.estaVencida) {
        continue;
      }

      unidades.push({
        id: donacion.id,
        idBolsa: donacion.idBolsa,
        tipoSangre: donacion.tipoSangre,
        mlDisponibles: donacion.mlExtraidos,
        fechaIngreso: vigencia.fechaIngresoDia,
        fechaVencimiento: vigencia.fechaVencimiento,
        diasRestantes: vigencia.diasRestantes,
        sedeCodigo,
        disponible: true,
      });
    }

    return ordenarUnidadesPorFefo(unidades);
  },

  async descontarUnidadesEnDespacho(): Promise<void> {
    // shortcut: requiere columnas de estado/baja logica y sede de US 2 para descontar stock atomicamente
    throw new ErrorDespacho(
      'El descuento automático de inventario al aceptar despachos se activará al integrar el modelo de stock de US 2. La solicitud se mantuvo en Pendiente sin descontar unidades.',
      501,
    );
  },
};
