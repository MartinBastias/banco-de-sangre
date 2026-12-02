import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Request } from 'express';
import {
  manejadorConteoInventario,
  manejadorDarDeBajaUnidadInventario,
  manejadorListarInventario,
  manejadorObtenerUnidadInventario,
  manejadorRegistrarUnidadInventario,
} from '../../../src/features/inventario/inventario.controller.ts';
import {
  DIAS_VENCIMIENTO_SANGRE,
  ErrorInventario,
  ML_MAXIMO_UNIDAD,
  ML_MINIMO_UNIDAD,
} from '../../../src/features/inventario/inventario.types.ts';
import {
  calcularDiasRestantes,
  calcularFechaVencimiento,
  mapearInventarioADTO,
  validarEntradaInventario,
  validarIdUnidadInventario,
  validarMotivoBaja,
  validarOrdenInventario,
  validarSedeInventario,
  validarTipoSangreInventario,
} from '../../../src/features/inventario/inventario.validation.ts';
import { crearRespuestaSimulada } from '../../helpers/http-mock.ts';

describe('Validaciones y Controlador de Inventario de Sangre', () => {
  it('calcula automáticamente la fecha de vencimiento a 42 días desde el ingreso', () => {
    const fechaIngreso = new Date('2026-11-01T12:00:00.000Z');
    const vencimiento = calcularFechaVencimiento(fechaIngreso);

    const diferenciaDias = Math.round(
      (vencimiento.getTime() - fechaIngreso.getTime()) / (1000 * 60 * 60 * 24),
    );
    assert.equal(diferenciaDias, DIAS_VENCIMIENTO_SANGRE);
    assert.equal(calcularDiasRestantes(vencimiento, fechaIngreso), 42);
  });

  it('calcula días restantes negativos o cero para unidades vencidas', () => {
    const ahora = new Date('2026-12-01T12:00:00.000Z');
    const vencidaAyer = new Date('2026-11-30T12:00:00.000Z');
    const venceMismoMomento = new Date('2026-12-01T12:00:00.000Z');

    assert.equal(calcularDiasRestantes(vencidaAyer, ahora), -1);
    assert.equal(calcularDiasRestantes(venceMismoMomento, ahora), 0);
  });

  it('valida y normaliza una entrada de inventario completa (T14)', () => {
    const fechaIngreso = new Date('2026-11-15T10:00:00.000Z');
    const resultado = validarEntradaInventario(
      {
        idBolsa: '  bol-20261115-abc123  ',
        sede: ' CPP ',
        tipoSangre: ' o- ',
        mlCantidad: '450',
      },
      fechaIngreso,
    );

    assert.equal(resultado.idBolsa, 'BOL-20261115-ABC123');
    assert.equal(resultado.sede, 'cpp');
    assert.equal(resultado.tipoSangre, 'O-');
    assert.equal(resultado.mlCantidad, 450);
    assert.equal(
      calcularDiasRestantes(resultado.fechaVencimiento, fechaIngreso),
      42,
    );
  });

  it('valida sedes permitidas y rechaza sedes inválidas o vacías', () => {
    assert.equal(validarSedeInventario('cpp'), 'cpp');
    assert.equal(validarSedeInventario(' SPP '), 'spp');

    for (const sedeInvalida of ['', '   ', 'scl', null, undefined]) {
      assert.throws(
        () => validarSedeInventario(sedeInvalida),
        (error: unknown) =>
          error instanceof ErrorInventario && error.statusCode === 400,
      );
    }
  });

  it('valida tipos de sangre permitidos y rechaza desconocidos (T15)', () => {
    for (const tipo of ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-']) {
      assert.equal(validarTipoSangreInventario(tipo.toLowerCase()), tipo);
    }

    for (const tipoInvalido of ['', 'X+', 'O', 'ABC', null]) {
      assert.throws(
        () => validarTipoSangreInventario(tipoInvalido),
        (error: unknown) =>
          error instanceof ErrorInventario && error.statusCode === 400,
      );
    }
  });

  it('valida criterio de ordenamiento FEFO e ingreso (T16)', () => {
    assert.equal(validarOrdenInventario(undefined), 'ingreso');
    assert.equal(validarOrdenInventario(''), 'ingreso');
    assert.equal(validarOrdenInventario(' FEFO '), 'fefo');
    assert.equal(validarOrdenInventario('ingreso'), 'ingreso');

    assert.throws(
      () => validarOrdenInventario('aleatorio'),
      (error: unknown) =>
        error instanceof ErrorInventario && error.statusCode === 400,
    );
  });

  it('rechaza cantidades en ml fuera del rango [50, 1000] o no enteras', () => {
    for (const mlInvalido of [
      ML_MINIMO_UNIDAD - 1,
      ML_MAXIMO_UNIDAD + 1,
      450.5,
      -100,
      0,
      'abc',
    ]) {
      assert.throws(
        () =>
          validarEntradaInventario({
            idBolsa: 'BOL-20261115-ABC123',
            sede: 'cpp',
            tipoSangre: 'O+',
            mlCantidad: mlInvalido,
          }),
        (error: unknown) =>
          error instanceof ErrorInventario && error.statusCode === 400,
      );
    }
  });

  it('valida ID de unidad y motivo de baja lógica (T18)', () => {
    assert.equal(validarIdUnidadInventario('12'), 12);
    assert.equal(validarIdUnidadInventario(7), 7);

    for (const idInvalido of ['0', '-3', '1.5', 'abc', '', null]) {
      assert.throws(
        () => validarIdUnidadInventario(idInvalido),
        (error: unknown) =>
          error instanceof ErrorInventario && error.statusCode === 400,
      );
    }

    assert.equal(validarMotivoBaja(undefined), null);
    assert.equal(validarMotivoBaja('   '), null);
    assert.equal(validarMotivoBaja('  Muestra defectuosa  '), 'Muestra defectuosa');
    assert.throws(
      () => validarMotivoBaja('x'.repeat(201)),
      (error: unknown) =>
        error instanceof ErrorInventario && error.statusCode === 400,
    );
  });

  it('mapea una fila de base de datos a InventarioDTO con todos los campos requeridos', () => {
    const ahora = new Date('2026-11-20T12:00:00.000Z');
    const ingreso = new Date('2026-11-10T12:00:00.000Z');
    const vencimiento = calcularFechaVencimiento(ingreso);

    const dto = mapearInventarioADTO(
      {
        id: 5,
        idBolsa: 'BOL-20261110-AA11BB',
        sede: 'spp',
        tipoSangre: 'A+',
        mlCantidad: 450,
        estado: 'disponible',
        motivoBaja: null,
        fechaBaja: null,
        fechaIngreso: ingreso,
        fechaVencimiento: vencimiento,
      },
      ahora,
    );

    assert.equal(dto.id, 5);
    assert.equal(dto.idBolsa, 'BOL-20261110-AA11BB');
    assert.equal(dto.sede, 'spp');
    assert.equal(dto.tipoSangre, 'A+');
    assert.equal(dto.mlCantidad, 450);
    assert.equal(dto.estado, 'disponible');
    assert.equal(dto.motivoBaja, null);
    assert.equal(dto.fechaBaja, null);
    assert.equal(dto.diasRestantes, 32);
  });

  it('retorna 400 en manejadorListarInventario si falta o es inválida la sede, tipoSangre u orden', async () => {
    const reqSinSede = { query: {} } as unknown as Request;
    const mock1 = crearRespuestaSimulada();
    await manejadorListarInventario(reqSinSede, mock1.res);
    assert.equal(mock1.obtenerResultado().statusCode, 400);

    const reqTipoInvalido = {
      query: { sede: 'cpp', tipoSangre: 'Z+' },
    } as unknown as Request;
    const mock2 = crearRespuestaSimulada();
    await manejadorListarInventario(reqTipoInvalido, mock2.res);
    assert.equal(mock2.obtenerResultado().statusCode, 400);

    const reqOrdenInvalido = {
      query: { sede: 'cpp', orden: 'invalido' },
    } as unknown as Request;
    const mock3 = crearRespuestaSimulada();
    await manejadorListarInventario(reqOrdenInvalido, mock3.res);
    assert.equal(mock3.obtenerResultado().statusCode, 400);
  });

  it('retorna 400 en manejadorConteoInventario si falta la sede', async () => {
    const req = { query: {} } as unknown as Request;
    const { res, obtenerResultado } = crearRespuestaSimulada();
    await manejadorConteoInventario(req, res);
    assert.equal(obtenerResultado().statusCode, 400);
  });

  it('retorna 400 en manejadorRegistrarUnidadInventario cuando faltan campos obligatorios', async () => {
    const req = {
      body: { idBolsa: 'BOL-20261110-AA11BB', sede: 'cpp' },
    } as Request;
    const { res, obtenerResultado } = crearRespuestaSimulada();
    await manejadorRegistrarUnidadInventario(req, res);
    assert.equal(obtenerResultado().statusCode, 400);
  });

  it('retorna 400 en manejadorObtenerUnidadInventario y manejadorDarDeBajaUnidadInventario con ID inválido', async () => {
    const reqGet = { params: { id: 'no-numerico' } } as unknown as Request;
    const mockGet = crearRespuestaSimulada();
    await manejadorObtenerUnidadInventario(reqGet, mockGet.res);
    assert.equal(mockGet.obtenerResultado().statusCode, 400);

    const reqPatch = {
      params: { id: '-5' },
      body: { motivo: 'Vencimiento' },
    } as unknown as Request;
    const mockPatch = crearRespuestaSimulada();
    await manejadorDarDeBajaUnidadInventario(reqPatch, mockPatch.res);
    assert.equal(mockPatch.obtenerResultado().statusCode, 400);
  });
});
