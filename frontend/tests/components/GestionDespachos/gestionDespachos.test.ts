import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  type UnidadInventarioDTO,
  calcularResumenSeleccion,
  formatearVigenciaDias,
  obtenerClaseVigencia,
  validarDecisionDespachoLocal,
} from '../../../src/components/GestionDespachos/gestionDespachos.utils.ts';

const UNIDADES_EJEMPLO: UnidadInventarioDTO[] = [
  {
    id: 1,
    idBolsa: 'BOL-20261101-AAA111',
    tipoSangre: 'O+',
    mlDisponibles: 450,
    fechaIngreso: '2026-11-01',
    fechaVencimiento: '2026-12-13',
    diasRestantes: 5,
    sedeCodigo: 'cpp',
    disponible: true,
  },
  {
    id: 2,
    idBolsa: 'BOL-20261110-BBB222',
    tipoSangre: 'O+',
    mlDisponibles: 450,
    fechaIngreso: '2026-11-10',
    fechaVencimiento: '2026-12-22',
    diasRestantes: 14,
    sedeCodigo: 'cpp',
    disponible: true,
  },
  {
    id: 3,
    idBolsa: 'BOL-20261120-CCC333',
    tipoSangre: 'A-',
    mlDisponibles: 450,
    fechaIngreso: '2026-11-20',
    fechaVencimiento: '2027-01-01',
    diasRestantes: 31,
    sedeCodigo: 'cpp',
    disponible: true,
  },
];

describe('Utilidades de Gestión de Despachos (H6)', () => {
  it('calcula correctamente las unidades seleccionadas, restantes y cobertura en ml', () => {
    const resumenCubierto = calcularResumenSeleccion(
      UNIDADES_EJEMPLO,
      [1, 2],
      900,
    );
    assert.deepEqual(
      resumenCubierto.unidadesSeleccionadas.map((u) => u.id),
      [1, 2],
    );
    assert.deepEqual(
      resumenCubierto.unidadesRestantes.map((u) => u.id),
      [3],
    );
    assert.equal(resumenCubierto.totalMlSeleccionado, 900);
    assert.equal(resumenCubierto.cubreRequerimiento, true);
    assert.equal(resumenCubierto.mlFaltantes, 0);

    const resumenIncompleto = calcularResumenSeleccion(
      UNIDADES_EJEMPLO,
      [1],
      900,
    );
    assert.equal(resumenIncompleto.totalMlSeleccionado, 450);
    assert.equal(resumenIncompleto.cubreRequerimiento, false);
    assert.equal(resumenIncompleto.mlFaltantes, 450);
  });

  it('valida decisiones de despacho antes de abrir la confirmación', () => {
    assert.equal(
      validarDecisionDespachoLocal({
        estadoActual: 'Pendiente',
        decision: 'Aceptado',
        unidadesDisponibles: UNIDADES_EJEMPLO,
        idsSeleccionados: [1, 2],
        cantidadMlRequerida: 900,
      }),
      null,
    );

    assert.equal(
      validarDecisionDespachoLocal({
        estadoActual: 'Pendiente',
        decision: 'Rechazado',
        unidadesDisponibles: UNIDADES_EJEMPLO,
        idsSeleccionados: [],
        cantidadMlRequerida: 900,
      }),
      null,
    );

    assert.ok(
      validarDecisionDespachoLocal({
        estadoActual: 'Pendiente',
        decision: '',
        unidadesDisponibles: UNIDADES_EJEMPLO,
        idsSeleccionados: [1, 2],
        cantidadMlRequerida: 900,
      }),
    );

    assert.ok(
      validarDecisionDespachoLocal({
        estadoActual: 'Aceptado',
        decision: 'Aceptado',
        unidadesDisponibles: UNIDADES_EJEMPLO,
        idsSeleccionados: [1, 2],
        cantidadMlRequerida: 900,
      }),
    );

    assert.ok(
      validarDecisionDespachoLocal({
        estadoActual: 'Pendiente',
        decision: 'Aceptado',
        unidadesDisponibles: UNIDADES_EJEMPLO,
        idsSeleccionados: [1],
        cantidadMlRequerida: 900,
      }),
    );

    assert.ok(
      validarDecisionDespachoLocal({
        estadoActual: 'Pendiente',
        decision: 'Aceptado',
        unidadesDisponibles: [
          ...UNIDADES_EJEMPLO,
          { ...UNIDADES_EJEMPLO[0], id: 99, disponible: false },
        ],
        idsSeleccionados: [1, 99],
        cantidadMlRequerida: 900,
      }),
    );
  });

  it('formatea los días restantes y asigna la clase visual de urgencia FEFO', () => {
    assert.equal(formatearVigenciaDias(0), 'Vencida');
    assert.equal(formatearVigenciaDias(1), 'Vence en 1 día');
    assert.equal(formatearVigenciaDias(12), 'Vence en 12 días');

    assert.equal(obtenerClaseVigencia(5), 'insignia-vigencia--critica');
    assert.equal(obtenerClaseVigencia(14), 'insignia-vigencia--alerta');
    assert.equal(obtenerClaseVigencia(25), 'insignia-vigencia--normal');
  });
});
