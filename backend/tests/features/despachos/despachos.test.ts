import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Request } from 'express';
import {
  manejadorObtenerDetalleDespacho,
  manejadorResolverDespacho,
} from '../../../src/features/despachos/despachos.controller.ts';
import {
  type DependenciasDespacho,
  obtenerDetalleDespachoSolicitud,
  resolverSolicitudDespacho,
} from '../../../src/features/despachos/despachos.service.ts';
import {
  ErrorDespacho,
  type ProveedorInventario,
  type UnidadInventarioDisponible,
} from '../../../src/features/despachos/despachos.types.ts';
import {
  calcularVigenciaUnidad,
  generarRecomendacionFefo,
  validarUnidadesSeleccionadasParaAceptar,
} from '../../../src/features/despachos/despachos.validation.ts';
import type {
  EstadoSolicitud,
  RegistroSolicitudDB,
} from '../../../src/features/solicitudes/solicitudes.types.ts';
import { crearRespuestaSimulada } from '../../helpers/http-mock.ts';

function crearSolicitudBase(
  parcial: Partial<RegistroSolicitudDB> = {},
): RegistroSolicitudDB {
  return {
    id: 1,
    codigoSolicitud: 'SOL-20261201-ABC123',
    hospitalSolicitante: 'Hospital Clínico Regional',
    bancoCodigo: 'cpp',
    bancoNombre: 'Banco de Sangre Sede Concepción',
    tiposSangre: ['O+', 'A-'],
    cantidadMl: 900,
    unidadSolicitada: 'ml',
    cantidadOriginal: 900,
    observaciones: null,
    estado: 'Pendiente',
    fechaRealizacion: '2026-12-01',
    fechaCreacion: new Date('2026-12-01T14:00:00Z'),
    ...parcial,
  };
}

function crearUnidadBase(
  parcial: Partial<UnidadInventarioDisponible> = {},
): UnidadInventarioDisponible {
  return {
    id: 10,
    idBolsa: 'BOL-20261101-AAA111',
    tipoSangre: 'O+',
    mlDisponibles: 450,
    fechaIngreso: '2026-11-01',
    fechaVencimiento: '2026-12-13',
    diasRestantes: 12,
    sedeCodigo: 'cpp',
    disponible: true,
    ...parcial,
  };
}

describe('Gestión de Despachos de Sangre (H6)', () => {
  it('calcula correctamente la vigencia de 42 días y detecta muestras vencidas', () => {
    const referencia = new Date('2026-12-01T15:00:00Z');
    const vigente = calcularVigenciaUnidad('2026-11-20', referencia);
    assert.equal(vigente.fechaIngresoDia, '2026-11-20');
    assert.equal(vigente.fechaVencimiento, '2027-01-01');
    assert.equal(vigente.diasRestantes, 31);
    assert.equal(vigente.estaVencida, false);

    const vencida = calcularVigenciaUnidad('2026-10-15', referencia);
    assert.equal(vencida.fechaVencimiento, '2026-11-26');
    assert.equal(vencida.diasRestantes, -5);
    assert.equal(vencida.estaVencida, true);
  });

  it('ordena unidades compatibles por FEFO y recomienda el mínimo para cubrir lo requerido', () => {
    const unidades: UnidadInventarioDisponible[] = [
      crearUnidadBase({
        id: 1,
        idBolsa: 'BOL-LEJANA',
        tipoSangre: 'O+',
        mlDisponibles: 450,
        diasRestantes: 30,
      }),
      crearUnidadBase({
        id: 2,
        idBolsa: 'BOL-INCOMPATIBLE',
        tipoSangre: 'B-',
        mlDisponibles: 450,
        diasRestantes: 2,
      }),
      crearUnidadBase({
        id: 3,
        idBolsa: 'BOL-VENCIDA',
        tipoSangre: 'O+',
        mlDisponibles: 450,
        diasRestantes: 0,
      }),
      crearUnidadBase({
        id: 4,
        idBolsa: 'BOL-URGENTE',
        tipoSangre: 'A-',
        mlDisponibles: 450,
        diasRestantes: 3,
      }),
      crearUnidadBase({
        id: 5,
        idBolsa: 'BOL-MEDIA',
        tipoSangre: 'O+',
        mlDisponibles: 450,
        diasRestantes: 10,
      }),
    ];

    const recomendacion = generarRecomendacionFefo(
      unidades,
      ['O+', 'A-'],
      900,
    );

    assert.deepEqual(
      recomendacion.unidadesCompatiblesDisponibles.map((u) => u.idBolsa),
      ['BOL-URGENTE', 'BOL-MEDIA', 'BOL-LEJANA'],
    );
    assert.deepEqual(
      recomendacion.unidadesRecomendadas.map((u) => u.idBolsa),
      ['BOL-URGENTE', 'BOL-MEDIA'],
    );
    assert.equal(recomendacion.totalMlRecomendado, 900);
    assert.equal(recomendacion.cubreRequerimiento, true);
    assert.equal(recomendacion.mlFaltantes, 0);

    const insuficiente = generarRecomendacionFefo(unidades, ['O+', 'A-'], 2000);
    assert.equal(insuficiente.cubreRequerimiento, false);
    assert.equal(insuficiente.mlFaltantes, 650);
  });

  it('valida unidades seleccionadas y rechaza casos inválidos o inconsistentes', () => {
    const solicitud = crearSolicitudBase();
    const disponibles = [
      crearUnidadBase({ id: 1, tipoSangre: 'O+', mlDisponibles: 450 }),
      crearUnidadBase({ id: 2, tipoSangre: 'A-', mlDisponibles: 450 }),
      crearUnidadBase({
        id: 3,
        idBolsa: 'BOL-NO-DISP',
        tipoSangre: 'O+',
        disponible: false,
      }),
      crearUnidadBase({
        id: 4,
        idBolsa: 'BOL-VENC',
        tipoSangre: 'O+',
        diasRestantes: 0,
      }),
      crearUnidadBase({
        id: 5,
        idBolsa: 'BOL-INCOMP',
        tipoSangre: 'AB+',
        mlDisponibles: 450,
      }),
    ];

    const validas = validarUnidadesSeleccionadasParaAceptar({
      solicitud,
      unidadesIds: [1, 2],
      unidadesDisponiblesSede: disponibles,
    });
    assert.equal(validas.length, 2);

    assert.throws(
      () =>
        validarUnidadesSeleccionadasParaAceptar({
          solicitud: crearSolicitudBase({ estado: 'Aceptado' }),
          unidadesIds: [1, 2],
          unidadesDisponiblesSede: disponibles,
        }),
      (error: unknown) =>
        error instanceof ErrorDespacho && error.statusCode === 409,
    );

    assert.throws(
      () =>
        validarUnidadesSeleccionadasParaAceptar({
          solicitud,
          unidadesIds: [],
          unidadesDisponiblesSede: disponibles,
        }),
      (error: unknown) =>
        error instanceof ErrorDespacho && error.statusCode === 400,
    );

    assert.throws(
      () =>
        validarUnidadesSeleccionadasParaAceptar({
          solicitud,
          unidadesIds: [1, 1],
          unidadesDisponiblesSede: disponibles,
        }),
      (error: unknown) =>
        error instanceof ErrorDespacho && error.statusCode === 400,
    );

    assert.throws(
      () =>
        validarUnidadesSeleccionadasParaAceptar({
          solicitud,
          unidadesIds: [1, 3],
          unidadesDisponiblesSede: disponibles,
        }),
      (error: unknown) =>
        error instanceof ErrorDespacho && error.statusCode === 409,
    );

    assert.throws(
      () =>
        validarUnidadesSeleccionadasParaAceptar({
          solicitud,
          unidadesIds: [1, 4],
          unidadesDisponiblesSede: disponibles,
        }),
      (error: unknown) =>
        error instanceof ErrorDespacho && error.statusCode === 409,
    );

    assert.throws(
      () =>
        validarUnidadesSeleccionadasParaAceptar({
          solicitud,
          unidadesIds: [1, 5],
          unidadesDisponiblesSede: disponibles,
        }),
      (error: unknown) =>
        error instanceof ErrorDespacho && error.statusCode === 400,
    );

    assert.throws(
      () =>
        validarUnidadesSeleccionadasParaAceptar({
          solicitud,
          unidadesIds: [1],
          unidadesDisponiblesSede: disponibles,
        }),
      (error: unknown) =>
        error instanceof ErrorDespacho && error.statusCode === 400,
    );
  });

  it('Escenario 1: al aceptar un despacho válido descuenta las unidades y marca Aceptado', async () => {
    let estadoEnMemoria: EstadoSolicitud = 'Pendiente';
    const llamadasDescuento: number[][] = [];
    const unidades = [
      crearUnidadBase({ id: 11, mlDisponibles: 450, diasRestantes: 5 }),
      crearUnidadBase({ id: 12, mlDisponibles: 450, diasRestantes: 8 }),
    ];

    const proveedorSimulado: ProveedorInventario = {
      integracionStockActiva: true,
      async listarUnidadesDisponiblesPorSede() {
        return unidades;
      },
      async descontarUnidadesEnDespacho({ unidadesIds }) {
        llamadasDescuento.push(unidadesIds);
      },
    };

    const dependencias: DependenciasDespacho = {
      async buscarSolicitudPorId(id) {
        return crearSolicitudBase({ id, estado: estadoEnMemoria });
      },
      async actualizarEstadoSiPendiente(id, nuevoEstado) {
        if (estadoEnMemoria !== 'Pendiente') return null;
        estadoEnMemoria = nuevoEstado;
        return crearSolicitudBase({ id, estado: nuevoEstado });
      },
      proveedorInventario: proveedorSimulado,
    };

    const detalle = await obtenerDetalleDespachoSolicitud(1, dependencias);
    assert.equal(detalle.recomendacion.unidadesRecomendadas.length, 2);
    assert.equal(detalle.integracionInventarioActiva, true);

    const resultado = await resolverSolicitudDespacho(
      { solicitudId: 1, estado: 'Aceptado', unidadesIds: [11, 12] },
      dependencias,
    );

    assert.equal(resultado.solicitud.estado, 'Aceptado');
    assert.deepEqual(llamadasDescuento, [[11, 12]]);
    assert.equal(resultado.unidadesDescontadas.length, 2);
  });

  it('Escenario 2: al rechazar actualiza a Rechazado sin descontar unidades del inventario', async () => {
    let descuentoInvocado = false;
    let estadoEnMemoria: EstadoSolicitud = 'Pendiente';

    const dependencias: DependenciasDespacho = {
      async buscarSolicitudPorId(id) {
        return crearSolicitudBase({ id, estado: estadoEnMemoria });
      },
      async actualizarEstadoSiPendiente(id, nuevoEstado) {
        if (estadoEnMemoria !== 'Pendiente') return null;
        estadoEnMemoria = nuevoEstado;
        return crearSolicitudBase({ id, estado: nuevoEstado });
      },
      proveedorInventario: {
        integracionStockActiva: false,
        async listarUnidadesDisponiblesPorSede() {
          return [];
        },
        async descontarUnidadesEnDespacho() {
          descuentoInvocado = true;
        },
      },
    };

    const resultado = await resolverSolicitudDespacho(
      { solicitudId: 1, estado: 'Rechazado' },
      dependencias,
    );

    assert.equal(resultado.solicitud.estado, 'Rechazado');
    assert.equal(descuentoInvocado, false);
    assert.equal(resultado.unidadesDescontadas.length, 0);
  });

  it('Escenario 3: si falla el descuento en inventario conserva la solicitud en Pendiente', async () => {
    let estadoEnMemoria: EstadoSolicitud = 'Pendiente';

    const dependencias: DependenciasDespacho = {
      async buscarSolicitudPorId(id) {
        return crearSolicitudBase({ id, estado: estadoEnMemoria });
      },
      async actualizarEstadoSiPendiente(id, nuevoEstado) {
        estadoEnMemoria = nuevoEstado;
        return crearSolicitudBase({ id, estado: nuevoEstado });
      },
      proveedorInventario: {
        integracionStockActiva: false,
        async listarUnidadesDisponiblesPorSede() {
          return [
            crearUnidadBase({ id: 21, mlDisponibles: 500 }),
            crearUnidadBase({ id: 22, mlDisponibles: 500 }),
          ];
        },
        async descontarUnidadesEnDespacho() {
          throw new ErrorDespacho('Fallo al descontar stock en US 2.', 501);
        },
      },
    };

    await assert.rejects(
      () =>
        resolverSolicitudDespacho(
          { solicitudId: 1, estado: 'Aceptado', unidadesIds: [21, 22] },
          dependencias,
        ),
      (error: unknown) =>
        error instanceof ErrorDespacho && error.statusCode === 501,
    );

    assert.equal(estadoEnMemoria, 'Pendiente');
  });

  it('retorna 400 en controladores cuando el ID o la decisión son inválidos', async () => {
    const reqDetalleInvalido = {
      params: { id: 'abc' },
    } as unknown as Request;
    const mockDetalle = crearRespuestaSimulada();
    await manejadorObtenerDetalleDespacho(reqDetalleInvalido, mockDetalle.res);
    assert.equal(mockDetalle.obtenerResultado().statusCode, 400);

    const reqResolverSinEstado = {
      params: { id: '1' },
      body: {},
    } as unknown as Request;
    const mockSinEstado = crearRespuestaSimulada();
    await manejadorResolverDespacho(reqResolverSinEstado, mockSinEstado.res);
    assert.equal(mockSinEstado.obtenerResultado().statusCode, 400);

    const reqResolverEstadoInvalido = {
      params: { id: '1' },
      body: { estado: 'OtroEstado' },
    } as unknown as Request;
    const mockEstadoInvalido = crearRespuestaSimulada();
    await manejadorResolverDespacho(
      reqResolverEstadoInvalido,
      mockEstadoInvalido.res,
    );
    assert.equal(mockEstadoInvalido.obtenerResultado().statusCode, 400);
  });
});
