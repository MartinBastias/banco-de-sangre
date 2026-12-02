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
  type InventarioDTO,
} from '../../../src/features/despachos/despachos.types.ts';
import {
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
  parcial: Partial<InventarioDTO> = {},
): InventarioDTO {
  return {
    id: 10,
    idBolsa: 'BOL-20261101-AAA111',
    sede: 'cpp',
    tipoSangre: 'O+',
    mlCantidad: 450,
    estado: 'disponible',
    motivoBaja: null,
    fechaBaja: null,
    fechaIngreso: '2026-11-01T12:00:00.000Z',
    fechaVencimiento: '2026-12-13T12:00:00.000Z',
    diasRestantes: 12,
    ...parcial,
  };
}

describe('Gestión de Despachos de Sangre (H6 + US 2)', () => {
  it('ordena unidades compatibles por FEFO y recomienda el mínimo para cubrir lo requerido', () => {
    const unidades: InventarioDTO[] = [
      crearUnidadBase({
        id: 1,
        idBolsa: 'BOL-LEJANA',
        tipoSangre: 'O+',
        mlCantidad: 450,
        fechaVencimiento: '2027-01-01T12:00:00.000Z',
        diasRestantes: 30,
      }),
      crearUnidadBase({
        id: 2,
        idBolsa: 'BOL-INCOMPATIBLE',
        tipoSangre: 'B-',
        mlCantidad: 450,
        fechaVencimiento: '2026-12-04T12:00:00.000Z',
        diasRestantes: 2,
      }),
      crearUnidadBase({
        id: 3,
        idBolsa: 'BOL-VENCIDA',
        tipoSangre: 'O+',
        mlCantidad: 450,
        fechaVencimiento: '2026-12-01T12:00:00.000Z',
        diasRestantes: 0,
      }),
      crearUnidadBase({
        id: 4,
        idBolsa: 'BOL-DESCARTADA',
        tipoSangre: 'O+',
        mlCantidad: 450,
        estado: 'descartada',
        fechaVencimiento: '2026-12-05T12:00:00.000Z',
        diasRestantes: 3,
      }),
      crearUnidadBase({
        id: 5,
        idBolsa: 'BOL-URGENTE',
        tipoSangre: 'A-',
        mlCantidad: 450,
        fechaVencimiento: '2026-12-05T12:00:00.000Z',
        diasRestantes: 3,
      }),
      crearUnidadBase({
        id: 6,
        idBolsa: 'BOL-MEDIA',
        tipoSangre: 'O+',
        mlCantidad: 450,
        fechaVencimiento: '2026-12-12T12:00:00.000Z',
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

  it('valida unidades seleccionadas considerando sede, estado, vigencia, compatibilidad y volumen', () => {
    const solicitud = crearSolicitudBase();
    const disponibles = [
      crearUnidadBase({ id: 1, tipoSangre: 'O+', mlCantidad: 450 }),
      crearUnidadBase({ id: 2, tipoSangre: 'A-', mlCantidad: 450 }),
      crearUnidadBase({
        id: 3,
        idBolsa: 'BOL-DESCARTADA',
        tipoSangre: 'O+',
        estado: 'descartada',
      }),
      crearUnidadBase({
        id: 4,
        idBolsa: 'BOL-DESPACHADA',
        tipoSangre: 'O+',
        estado: 'despachada',
      }),
      crearUnidadBase({
        id: 5,
        idBolsa: 'BOL-VENCIDA',
        tipoSangre: 'O+',
        diasRestantes: 0,
      }),
      crearUnidadBase({
        id: 6,
        idBolsa: 'BOL-OTRA-SEDE',
        sede: 'spp',
        tipoSangre: 'O+',
      }),
      crearUnidadBase({
        id: 7,
        idBolsa: 'BOL-INCOMPATIBLE',
        tipoSangre: 'AB+',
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

    for (const idInvalido of [3, 4, 5, 6, 999]) {
      assert.throws(
        () =>
          validarUnidadesSeleccionadasParaAceptar({
            solicitud,
            unidadesIds: [1, idInvalido],
            unidadesDisponiblesSede: disponibles,
          }),
        (error: unknown) =>
          error instanceof ErrorDespacho && error.statusCode === 409,
      );
    }

    assert.throws(
      () =>
        validarUnidadesSeleccionadasParaAceptar({
          solicitud,
          unidadesIds: [1, 7],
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
    const unidades = [
      crearUnidadBase({ id: 11, mlCantidad: 450, diasRestantes: 5 }),
      crearUnidadBase({ id: 12, mlCantidad: 450, diasRestantes: 8 }),
    ];

    const dependencias: DependenciasDespacho = {
      async buscarSolicitudPorId(id) {
        return crearSolicitudBase({ id, estado: estadoEnMemoria });
      },
      async actualizarEstadoSiPendiente(id, nuevoEstado) {
        if (estadoEnMemoria !== 'Pendiente') return null;
        estadoEnMemoria = nuevoEstado;
        return crearSolicitudBase({ id, estado: nuevoEstado });
      },
      async listarUnidadesSedeFefo() {
        return unidades;
      },
      async confirmarDespachoAceptado({ solicitudId, unidadesIds }) {
        estadoEnMemoria = 'Aceptado';
        const descontadas = unidades
          .filter((u) => unidadesIds.includes(u.id))
          .map((u) => ({ ...u, estado: 'despachada' }));
        const actualizada = crearSolicitudBase({
          id: solicitudId,
          estado: 'Aceptado',
        });
        return {
          solicitud: {
            ...actualizada,
            fechaCreacion: (actualizada.fechaCreacion as Date).toISOString(),
          },
          unidadesDescontadas: descontadas,
        };
      },
    };

    const detalle = await obtenerDetalleDespachoSolicitud(1, dependencias);
    assert.equal(detalle.recomendacion.unidadesRecomendadas.length, 2);

    const resultado = await resolverSolicitudDespacho(
      { solicitudId: 1, estado: 'Aceptado', unidadesIds: [11, 12] },
      dependencias,
    );

    assert.equal(resultado.solicitud.estado, 'Aceptado');
    assert.equal(resultado.unidadesDescontadas.length, 2);
    assert.equal(resultado.unidadesDescontadas[0].estado, 'despachada');
  });

  it('Escenario 2: al rechazar actualiza a Rechazado sin descontar unidades del inventario', async () => {
    let confirmacionAceptarInvocada = false;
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
      async listarUnidadesSedeFefo() {
        return [];
      },
      async confirmarDespachoAceptado() {
        confirmacionAceptarInvocada = true;
        throw new Error('No debe invocarse al rechazar');
      },
    };

    const resultado = await resolverSolicitudDespacho(
      { solicitudId: 1, estado: 'Rechazado' },
      dependencias,
    );

    assert.equal(resultado.solicitud.estado, 'Rechazado');
    assert.equal(confirmacionAceptarInvocada, false);
    assert.equal(resultado.unidadesDescontadas.length, 0);
  });

  it('Escenario 3: si falla la validación o transacción conserva la solicitud en Pendiente', async () => {
    let estadoEnMemoria: EstadoSolicitud = 'Pendiente';

    const dependencias: DependenciasDespacho = {
      async buscarSolicitudPorId(id) {
        return crearSolicitudBase({ id, estado: estadoEnMemoria });
      },
      async actualizarEstadoSiPendiente(id, nuevoEstado) {
        estadoEnMemoria = nuevoEstado;
        return crearSolicitudBase({ id, estado: nuevoEstado });
      },
      async listarUnidadesSedeFefo() {
        return [];
      },
      async confirmarDespachoAceptado() {
        throw new ErrorDespacho(
          'Una o más unidades seleccionadas dejaron de estar disponibles.',
          409,
        );
      },
    };

    await assert.rejects(
      () =>
        resolverSolicitudDespacho(
          { solicitudId: 1, estado: 'Aceptado', unidadesIds: [21, 22] },
          dependencias,
        ),
      (error: unknown) =>
        error instanceof ErrorDespacho && error.statusCode === 409,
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
