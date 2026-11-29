import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Request } from 'express';
import { SEDES_VALIDAS } from '../../../src/features/citas/citas.types.ts';
import {
  manejadorListarBancosSangre,
  manejadorRegistrarSolicitud,
} from '../../../src/features/solicitudes/solicitudes.controller.ts';
import {
  BANCOS_SANGRE,
  ErrorSolicitud,
  ML_MAXIMO_SOLICITUD,
  ML_MINIMO_SOLICITUD,
  obtenerBancosAlternativos,
} from '../../../src/features/solicitudes/solicitudes.types.ts';
import {
  generarCodigoSolicitud,
  validarYPrepararSolicitud,
} from '../../../src/features/solicitudes/solicitudes.validation.ts';
import { crearRespuestaSimulada } from '../../helpers/http-mock.ts';

describe('Validación, Catálogo y Controlador de Solicitudes Hospitalarias', () => {
  it('genera un código de solicitud con formato SOL-YYYYMMDD-XXXXXX', () => {
    const fecha = new Date('2026-11-28T15:00:00Z');
    assert.equal(generarCodigoSolicitud(fecha, 'ab12cd'), 'SOL-20261128-AB12CD');
    assert.match(generarCodigoSolicitud(), /^SOL-\d{8}-[A-F0-9]{6}$/);
  });

  it('valida y prepara una solicitud en ml con múltiples tipos de sangre normalizados y deduplicados', () => {
    const fecha = new Date('2026-11-28T15:00:00Z');
    const resultado = validarYPrepararSolicitud(
      {
        hospitalSolicitante: '  Hospital Regional de Concepción  ',
        bancoCodigo: 'cpp',
        tiposSangre: [' o+ ', 'A-', 'O+', 'ab+'],
        cantidad: 900,
        unidad: 'ml',
        observaciones: '  Urgencia pabellón 2  ',
      },
      fecha,
    );

    assert.equal(
      resultado.hospitalSolicitante,
      'Hospital Regional de Concepción',
    );
    assert.equal(resultado.bancoCodigo, 'cpp');
    assert.equal(resultado.bancoNombre, 'Banco de Sangre Sede Concepción');
    assert.deepEqual(resultado.tiposSangre, ['O+', 'A-', 'AB+']);
    assert.equal(resultado.cantidadMl, 900);
    assert.equal(resultado.cantidadOriginal, 900);
    assert.equal(resultado.unidadSolicitada, 'ml');
    assert.equal(resultado.observaciones, 'Urgencia pabellón 2');
    assert.equal(resultado.estado, 'Pendiente');
    assert.equal(resultado.fechaRealizacion, '2026-11-28');
    assert.match(resultado.codigoSolicitud, /^SOL-20261128-[A-F0-9]{6}$/);
  });

  it('acepta solicitudes ingresadas en litros (incluyendo coma o punto decimal) y las convierte a ml', () => {
    const conPunto = validarYPrepararSolicitud({
      hospitalSolicitante: 'Hospital Las Higueras',
      bancoCodigo: 'spp',
      tiposSangre: ['O-'],
      cantidad: 1.5,
      unidad: 'L',
    });

    assert.equal(conPunto.unidadSolicitada, 'L');
    assert.equal(conPunto.cantidadOriginal, 1.5);
    assert.equal(conPunto.cantidadMl, 1500);
    assert.equal(conPunto.observaciones, null);

    const conComa = validarYPrepararSolicitud({
      hospitalSolicitante: 'Hospital Las Higueras',
      bancoCodigo: 'spp',
      tiposSangre: ['B+'],
      cantidad: '0,45',
      unidad: 'l',
    });

    assert.equal(conComa.unidadSolicitada, 'L');
    assert.equal(conComa.cantidadOriginal, 0.45);
    assert.equal(conComa.cantidadMl, 450);
  });

  it('rechaza hospital vacío/corto, banco inexistente o tipos de sangre inválidos o vacíos', () => {
    assert.throws(
      () =>
        validarYPrepararSolicitud({
          hospitalSolicitante: 'ab',
          bancoCodigo: 'cpp',
          tiposSangre: ['O+'],
          cantidad: 450,
          unidad: 'ml',
        }),
      (error: unknown) =>
        error instanceof ErrorSolicitud && error.statusCode === 400,
    );

    assert.throws(
      () =>
        validarYPrepararSolicitud({
          hospitalSolicitante: 'Hospital Regional',
          bancoCodigo: 'desconocido',
          tiposSangre: ['O+'],
          cantidad: 450,
          unidad: 'ml',
        }),
      (error: unknown) =>
        error instanceof ErrorSolicitud && error.statusCode === 400,
    );

    for (const tiposInvalidos of [[], ['X+'], ['O+', 'Z-']]) {
      assert.throws(
        () =>
          validarYPrepararSolicitud({
            hospitalSolicitante: 'Hospital Regional',
            bancoCodigo: 'cpp',
            tiposSangre: tiposInvalidos,
            cantidad: 450,
            unidad: 'ml',
          }),
        (error: unknown) =>
          error instanceof ErrorSolicitud && error.statusCode === 400,
      );
    }
  });

  it('rechaza cantidades fuera de rango, negativas, cero o con precisión inválida', () => {
    const casosInvalidos: Array<{ cantidad: number | string; unidad: string }> =
      [
        { cantidad: ML_MINIMO_SOLICITUD - 1, unidad: 'ml' },
        { cantidad: ML_MAXIMO_SOLICITUD + 1, unidad: 'ml' },
        { cantidad: 450.5, unidad: 'ml' },
        { cantidad: -100, unidad: 'ml' },
        { cantidad: 0, unidad: 'ml' },
        { cantidad: 'abc', unidad: 'ml' },
        { cantidad: 0.04, unidad: 'L' },
        { cantidad: 51, unidad: 'L' },
        { cantidad: 1.2345, unidad: 'L' },
        { cantidad: 1, unidad: 'gal' },
      ];

    for (const caso of casosInvalidos) {
      assert.throws(
        () =>
          validarYPrepararSolicitud({
            hospitalSolicitante: 'Hospital Regional',
            bancoCodigo: 'cpp',
            tiposSangre: ['O+'],
            cantidad: caso.cantidad,
            unidad: caso.unidad,
          }),
        (error: unknown) =>
          error instanceof ErrorSolicitud && error.statusCode === 400,
        `Debió rechazar cantidad=${String(caso.cantidad)} unidad=${caso.unidad}`,
      );
    }
  });

  it('obtiene los bancos alternativos recomendados excluyendo el banco seleccionado', () => {
    const alternativos = obtenerBancosAlternativos('cpp');
    assert.equal(alternativos.length, BANCOS_SANGRE.length - 1);
    assert.ok(alternativos.every((banco) => banco.codigo !== 'cpp'));
    assert.ok(alternativos.every((banco) => banco.recomendado));
  });

  it('retorna 400 en manejadorRegistrarSolicitud cuando faltan datos obligatorios o son inválidos', async () => {
    const reqFaltantes = {
      body: {
        hospitalSolicitante: 'Hospital Regional',
      },
    } as Request;
    const mockFaltantes = crearRespuestaSimulada();

    await manejadorRegistrarSolicitud(reqFaltantes, mockFaltantes.res);
    const resFaltantes = mockFaltantes.obtenerResultado();
    assert.equal(resFaltantes.statusCode, 400);
    assert.equal(typeof resFaltantes.body.error, 'string');

    const reqInvalido = {
      body: {
        hospitalSolicitante: 'Hospital Regional',
        bancoCodigo: 'cpp',
        tiposSangre: ['X+'],
        cantidad: 450,
        unidad: 'ml',
      },
    } as Request;
    const mockInvalido = crearRespuestaSimulada();

    await manejadorRegistrarSolicitud(reqInvalido, mockInvalido.res);
    const resInvalido = mockInvalido.obtenerResultado();
    assert.equal(resInvalido.statusCode, 400);
    assert.equal(typeof resInvalido.body.error, 'string');
  });

  it('retorna 200 en manejadorListarBancosSangre completo y filtrado por excluir', async () => {
    const reqTodos = { query: {} } as unknown as Request;
    const mockTodos = crearRespuestaSimulada();
    await manejadorListarBancosSangre(reqTodos, mockTodos.res);
    const resTodos = mockTodos.obtenerResultado();
    assert.equal(resTodos.statusCode, 200);
    assert.equal(
      (resTodos.body.bancos as unknown[]).length,
      BANCOS_SANGRE.length,
    );

    const reqExcluido = { query: { excluir: 'spp' } } as unknown as Request;
    const mockExcluido = crearRespuestaSimulada();
    await manejadorListarBancosSangre(reqExcluido, mockExcluido.res);
    const resExcluido = mockExcluido.obtenerResultado();
    assert.equal(resExcluido.statusCode, 200);
    const bancosFiltrados = resExcluido.body.bancos as Array<{ codigo: string }>;
    assert.equal(bancosFiltrados.length, BANCOS_SANGRE.length - 1);
    assert.ok(bancosFiltrados.every((banco) => banco.codigo !== 'spp'));
  });

  it('unifica SEDES_VALIDAS de citas con el catálogo único BANCOS_SANGRE', () => {
    assert.deepEqual(
      SEDES_VALIDAS,
      BANCOS_SANGRE.map((banco) => banco.codigo),
    );
  });
});
