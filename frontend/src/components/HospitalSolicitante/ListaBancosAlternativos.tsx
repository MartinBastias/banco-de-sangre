'use client';

import type { BancoSangreDTO } from './solicitudSangre.utils';

export interface PropsListaBancosAlternativos {
  bancos: BancoSangreDTO[];
  enviando: boolean;
  alSeleccionarBanco: (codigo: string) => void;
}

/**
 * Muestra la lista de bancos de sangre alternativos recomendados para que el hospital pueda cambiar su selección.
 */
export function ListaBancosAlternativos({
  bancos,
  enviando,
  alSeleccionarBanco,
}: PropsListaBancosAlternativos) {
  return (
    <div
      className="panel-bancos-alternativos"
      role="region"
      aria-label="Bancos alternativos recomendados"
    >
      <p className="panel-bancos-alternativos__titulo">
        Bancos alternativos recomendados
      </p>
      <p className="panel-bancos-alternativos__descripcion">
        Puedes seleccionar otro banco de sangre recomendado de la red regional.
      </p>

      {bancos.length === 0 ? (
        <p className="texto-ayuda">
          No hay otros bancos alternativos disponibles en este momento.
        </p>
      ) : (
        <div className="lista-bancos-alternativos">
          {bancos.map((banco) => (
            <div key={banco.codigo} className="tarjeta-banco-alternativo">
              <div className="tarjeta-banco-alternativo__info">
                <div className="tarjeta-banco-alternativo__encabezado">
                  <span className="tarjeta-banco-alternativo__nombre">
                    {banco.nombre}
                  </span>
                  <span className="insignia-estado insignia-estado--apto">
                    Recomendado
                  </span>
                </div>
                <span className="tarjeta-banco-alternativo__meta">
                  {banco.ciudad} — {banco.direccion}
                </span>
                <span className="tarjeta-banco-alternativo__meta">
                  Tel: {banco.telefono} · Despacho estimado:{' '}
                  {banco.tiempoEstimadoDespacho}
                </span>
              </div>
              <button
                type="button"
                onClick={() => alSeleccionarBanco(banco.codigo)}
                className="boton boton--neutro-borde"
                style={{ fontSize: '13px', padding: '7px 12px', whiteSpace: 'nowrap' }}
                disabled={enviando}
              >
                Seleccionar
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
