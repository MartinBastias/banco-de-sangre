import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  type BancoSangreCatalogo,
  obtenerNombreBanco,
} from '../../../src/lib/constantes.ts';
import {
  ML_MAXIMO_SOLICITUD,
  ML_MINIMO_SOLICITUD,
  convertirCantidadAMl,
  formatearFechaRealizacion,
  formatearVolumenSolicitud,
  obtenerBancosAlternativos,
  obtenerClaseInsigniaSolicitud,
  validarFormularioSolicitud,
} from '../../../src/components/HospitalSolicitante/solicitudSangre.utils.ts';

describe('Utilidades de Solicitud Hospitalaria de Sangre', () => {
  it('convierte cantidades válidas en ml y L a mililitros', () => {
    assert.equal(convertirCantidadAMl('450', 'ml'), 450);
    assert.equal(convertirCantidadAMl(900, 'ml'), 900);
    assert.equal(convertirCantidadAMl('1.5', 'L'), 1500);
    assert.equal(convertirCantidadAMl('0,45', 'L'), 450);
    assert.equal(convertirCantidadAMl('0.125', 'L'), 125);
  });

  it('retorna null al convertir cantidades con formato inválido', () => {
    for (const [cantidad, unidad] of [
      ['', 'ml'],
      ['450.5', 'ml'],
      ['0', 'ml'],
      ['-200', 'ml'],
      ['abc', 'L'],
      ['1.2345', 'L'],
      ['0', 'L'],
    ] as const) {
      assert.equal(
        convertirCantidadAMl(cantidad, unidad),
        null,
        `Debió retornar null para ${cantidad} ${unidad}`,
      );
    }
  });

  it('valida formularios correctos tanto en ml como en litros', () => {
    assert.equal(
      validarFormularioSolicitud({
        hospitalSolicitante: 'Hospital Regional de Concepción',
        bancoCodigo: 'cpp',
        tiposSangre: ['O+', 'A-'],
        cantidad: '900',
        unidad: 'ml',
      }),
      null,
    );

    assert.equal(
      validarFormularioSolicitud({
        hospitalSolicitante: 'Hospital Las Higueras',
        bancoCodigo: 'higueras',
        tiposSangre: ['AB-'],
        cantidad: '2.5',
        unidad: 'L',
        observaciones: 'Solicitud para pabellón.',
      }),
      null,
    );
  });

  it('rechaza formularios incompletos, con tipos inválidos o cantidades fuera de rango', () => {
    assert.ok(
      validarFormularioSolicitud({
        hospitalSolicitante: 'H',
        bancoCodigo: 'cpp',
        tiposSangre: ['O+'],
        cantidad: 500,
        unidad: 'ml',
      }),
    );

    assert.ok(
      validarFormularioSolicitud({
        hospitalSolicitante: 'Hospital Regional',
        bancoCodigo: 'cpp',
        tiposSangre: [],
        cantidad: 500,
        unidad: 'ml',
      }),
    );

    assert.ok(
      validarFormularioSolicitud({
        hospitalSolicitante: 'Hospital Regional',
        bancoCodigo: 'cpp',
        tiposSangre: ['X+'],
        cantidad: 500,
        unidad: 'ml',
      }),
    );

    assert.ok(
      validarFormularioSolicitud({
        hospitalSolicitante: 'Hospital Regional',
        bancoCodigo: 'cpp',
        tiposSangre: ['O+'],
        cantidad: ML_MINIMO_SOLICITUD - 1,
        unidad: 'ml',
      }),
    );

    assert.ok(
      validarFormularioSolicitud({
        hospitalSolicitante: 'Hospital Regional',
        bancoCodigo: 'cpp',
        tiposSangre: ['O+'],
        cantidad: ML_MAXIMO_SOLICITUD + 1,
        unidad: 'ml',
      }),
    );

    assert.ok(
      validarFormularioSolicitud({
        hospitalSolicitante: 'Hospital Regional',
        bancoCodigo: 'cpp',
        tiposSangre: ['O+'],
        cantidad: '60',
        unidad: 'L',
      }),
    );
  });

  it('filtra los bancos alternativos recomendados excluyendo el banco actual y resuelve nombres', () => {
    const catalogoMuestra: BancoSangreCatalogo[] = [
      {
        codigo: 'cpp',
        nombre: 'Banco de Sangre Sede Concepción',
        ciudad: 'Concepción',
        direccion: 'Av. San Martín 1436',
        telefono: '+56 41 272 1000',
        tiempoEstimadoDespacho: '30–45 min',
        recomendado: true,
      },
      {
        codigo: 'spp',
        nombre: 'Banco de Sangre Sede San Pedro de la Paz',
        ciudad: 'San Pedro de la Paz',
        direccion: 'Av. Pedro Aguirre Cerda 1055',
        telefono: '+56 41 272 2100',
        tiempoEstimadoDespacho: '45–60 min',
        recomendado: true,
      },
      {
        codigo: 'externo',
        nombre: 'Banco Externo No Recomendado',
        ciudad: 'Santiago',
        direccion: 'Calle 1',
        telefono: '+56 2 111 1111',
        tiempoEstimadoDespacho: '240 min',
        recomendado: false,
      },
    ];

    const alternativos = obtenerBancosAlternativos(catalogoMuestra, 'cpp');
    assert.equal(alternativos.length, 1);
    assert.equal(alternativos[0].codigo, 'spp');

    assert.equal(
      obtenerNombreBanco(catalogoMuestra, 'spp'),
      'Banco de Sangre Sede San Pedro de la Paz',
    );
    assert.equal(obtenerNombreBanco(catalogoMuestra, 'desconocido'), 'desconocido');
  });

  it('formatea volumen, fecha de realización y clase de insignia según estado', () => {
    assert.equal(formatearVolumenSolicitud(900, 'ml', 900), '900 ml');
    assert.equal(
      formatearVolumenSolicitud(1500, 'L', 1.5),
      '1.5 L (1.500 ml)',
    );
    assert.equal(formatearFechaRealizacion('2026-11-28'), '28/11/2026');
    assert.equal(
      obtenerClaseInsigniaSolicitud('Pendiente'),
      'insignia-estado--pendiente',
    );
    assert.equal(
      obtenerClaseInsigniaSolicitud('Aprobada'),
      'insignia-estado--apto',
    );
    assert.equal(
      obtenerClaseInsigniaSolicitud('Rechazada'),
      'insignia-estado--excluyente',
    );
  });
});
