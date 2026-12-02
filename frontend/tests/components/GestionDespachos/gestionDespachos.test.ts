import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calcularResumenSeleccion,
  validarDecisionDespachoLocal,
} from '../../../src/components/GestionDespachos/gestionDespachos.utils.ts';
import type { UnidadInventario } from '../../../src/components/InventarioSangre/inventarioSangre.utils.ts';

const UNIDADES_EJEMPLO: UnidadInventario[] = [
  {
    id: 1,
    idBolsa: 'BOL-20261101-AAA111',
    sede: 'cpp',
    tipoSangre: 'O+',
    mlCantidad: 450,
    estado: 'disponible',
    motivoBaja: null,
    fechaBaja: null,
    fechaIngreso: '2026-11-01T12:00:00.000Z',
    fechaVencimiento: '2026-12-13T12:00:00.000Z',
    diasRestantes: 5,
  },
  {
    id: 2,
    idBolsa: 'BOL-20261110-BBB222',
    sede: 'cpp',
    tipoSangre: 'O+',
    mlCantidad: 450,
    estado: 'disponible',
    motivoBaja: null,
    fechaBaja: null,
    fechaIngreso: '2026-11-10T12:00:00.000Z',
    fechaVencimiento: '2026-12-22T12:00:00.000Z',
    diasRestantes: 14,
  },
  {
    id: 3,
    idBolsa: 'BOL-20261120-CCC333',
    sede: 'cpp',
    tipoSangre: 'A-',
    mlCantidad: 450,
    estado: 'disponible',
    motivoBaja: null,
    fechaBaja: null,
    fechaIngreso: '2026-11-20T12:00:00.000Z',
    fechaVencimiento: '2027-01-01T12:00:00.000Z',
    diasRestantes: 31,
  },
];

describe('Utilidades de Gestión de Despachos (H6 + US 2)', () => {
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
          { ...UNIDADES_EJEMPLO[0], id: 99, estado: 'despachada' },
        ],
        idsSeleccionados: [1, 99],
        cantidadMlRequerida: 900,
      }),
    );
  });
});
