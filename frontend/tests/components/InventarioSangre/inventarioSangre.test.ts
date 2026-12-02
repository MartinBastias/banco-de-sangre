import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  construirUrlConsultaInventario,
  formatearDiasRestantes,
  formatearEstadoUnidad,
  obtenerEtiquetaNivelVencimiento,
  obtenerNivelProximidadVencimiento,
  obtenerTextoConteoInventario,
  UMBRAL_CRITICO_DIAS,
  UMBRAL_PROXIMO_DIAS,
} from '../../../src/components/InventarioSangre/inventarioSangre.utils.ts';

describe('Utilidades de Inventario de Sangre (T14–T19)', () => {
  it('clasifica correctamente la proximidad de vencimiento para indicadores visuales (T19)', () => {
    assert.equal(obtenerNivelProximidadVencimiento(1), 'critico');
    assert.equal(
      obtenerNivelProximidadVencimiento(UMBRAL_CRITICO_DIAS),
      'critico',
    );
    assert.equal(
      obtenerNivelProximidadVencimiento(UMBRAL_CRITICO_DIAS + 1),
      'proximo',
    );
    assert.equal(
      obtenerNivelProximidadVencimiento(UMBRAL_PROXIMO_DIAS),
      'proximo',
    );
    assert.equal(
      obtenerNivelProximidadVencimiento(UMBRAL_PROXIMO_DIAS + 1),
      'normal',
    );
    assert.equal(obtenerNivelProximidadVencimiento(42), 'normal');

    assert.equal(obtenerEtiquetaNivelVencimiento('critico'), 'Crítico');
    assert.equal(
      obtenerEtiquetaNivelVencimiento('proximo'),
      'Próximo a vencer',
    );
    assert.equal(obtenerEtiquetaNivelVencimiento('normal'), 'Vigente');
  });

  it('formatea días restantes y estado de unidad para listado y ficha (T14, T18)', () => {
    assert.equal(formatearDiasRestantes(0), 'Vencida');
    assert.equal(formatearDiasRestantes(-2), 'Vencida');
    assert.equal(formatearDiasRestantes(1), '1 día');
    assert.equal(formatearDiasRestantes(12), '12 días');

    assert.equal(formatearEstadoUnidad('disponible'), 'Disponible');
    assert.equal(formatearEstadoUnidad('descartada'), 'Descartada');
  });

  it('construye la URL de consulta combinando sede, filtro por tipo de sangre y FEFO sin conflictos (T14, T15, T16)', () => {
    const urlBase = construirUrlConsultaInventario('http://localhost:3001', {
      sede: 'cpp',
      tipoSangre: '',
      fefoActivo: false,
    });
    assert.equal(
      urlBase,
      'http://localhost:3001/api/inventario?sede=cpp&orden=ingreso',
    );

    const urlCombinada = construirUrlConsultaInventario(
      'http://localhost:3001',
      {
        sede: 'spp',
        tipoSangre: 'O+',
        fefoActivo: true,
      },
    );
    assert.equal(
      urlCombinada,
      'http://localhost:3001/api/inventario?sede=spp&tipoSangre=O%2B&orden=fefo',
    );
  });

  it('genera el texto de conteo consistente incluyendo 0 y filtros activos (T17)', () => {
    assert.equal(
      obtenerTextoConteoInventario(0, ''),
      '0 unidades disponibles en la sede',
    );
    assert.equal(
      obtenerTextoConteoInventario(1, ''),
      '1 unidad disponible en la sede',
    );
    assert.equal(
      obtenerTextoConteoInventario(4, ''),
      '4 unidades disponibles en la sede',
    );
    assert.equal(
      obtenerTextoConteoInventario(0, 'AB-'),
      '0 unidades disponibles de tipo AB-',
    );
    assert.equal(
      obtenerTextoConteoInventario(1, 'O+'),
      '1 unidad disponible de tipo O+',
    );
  });
});
