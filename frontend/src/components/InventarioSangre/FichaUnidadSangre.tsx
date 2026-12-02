'use client';

import { useState } from 'react';
import { obtenerNombreSede } from '@/lib/constantes';
import {
  formatearDiasRestantes,
  formatearEstadoUnidad,
  formatearFechaInventario,
  MOTIVOS_BAJA_INVENTARIO,
  obtenerEtiquetaNivelVencimiento,
  obtenerNivelProximidadVencimiento,
  type UnidadInventario,
} from './inventarioSangre.utils';

export interface PropsFichaUnidadSangre {
  unidad: UnidadInventario;
  cargandoDetalle: boolean;
  dandoDeBaja: boolean;
  errorBaja: string | null;
  alCerrar: () => void;
  alConfirmarBaja: (id: number, motivo: string) => void;
}

/**
 * Modal de ficha detallada de una unidad de sangre (T18) con opción
 * para ejecutar baja lógica previa confirmación.
 */
export function FichaUnidadSangre({
  unidad,
  cargandoDetalle,
  dandoDeBaja,
  errorBaja,
  alCerrar,
  alConfirmarBaja,
}: PropsFichaUnidadSangre) {
  const [confirmandoBaja, setConfirmandoBaja] = useState(false);
  const [motivoSeleccionado, setMotivoSeleccionado] = useState<string>(
    MOTIVOS_BAJA_INVENTARIO[0],
  );
  const [detalleMotivo, setDetalleMotivo] = useState('');

  const nivel = obtenerNivelProximidadVencimiento(unidad.diasRestantes);
  const etiquetaNivel = obtenerEtiquetaNivelVencimiento(nivel);
  const motivoFinal =
    motivoSeleccionado === 'Otro' && detalleMotivo.trim()
      ? detalleMotivo.trim()
      : motivoSeleccionado;

  return (
    <div className="modal-superposicion">
      <div
        className="modal-contenido modal-contenido--ficha"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-ficha-unidad"
      >
        <div className="ficha-encabezado">
          <h3 id="titulo-ficha-unidad">Ficha de unidad de sangre</h3>
          <span
            className={`insignia-vencimiento insignia-vencimiento--${nivel}`}
          >
            {etiquetaNivel}
          </span>
        </div>

        {cargandoDetalle && (
          <p className="texto-ayuda" style={{ marginBottom: '12px' }}>
            Sincronizando información actualizada de la muestra...
          </p>
        )}

        <dl className="ficha-detalles">
          <div className="ficha-detalle-item">
            <dt>ID de muestra</dt>
            <dd>
              <strong>{unidad.idBolsa}</strong> (#{unidad.id})
            </dd>
          </div>
          <div className="ficha-detalle-item">
            <dt>Sede</dt>
            <dd>{obtenerNombreSede(unidad.sede, unidad.sede)}</dd>
          </div>
          <div className="ficha-detalle-item">
            <dt>Tipo de sangre</dt>
            <dd>
              <span className="insignia-tipo-sangre">{unidad.tipoSangre}</span>
            </dd>
          </div>
          <div className="ficha-detalle-item">
            <dt>Volumen</dt>
            <dd>{unidad.mlCantidad} ml</dd>
          </div>
          <div className="ficha-detalle-item">
            <dt>Fecha de ingreso / extracción</dt>
            <dd>{formatearFechaInventario(unidad.fechaIngreso)}</dd>
          </div>
          <div className="ficha-detalle-item">
            <dt>Fecha de vencimiento</dt>
            <dd>{formatearFechaInventario(unidad.fechaVencimiento)}</dd>
          </div>
          <div className="ficha-detalle-item">
            <dt>Días antes de vencer</dt>
            <dd>
              <strong>{formatearDiasRestantes(unidad.diasRestantes)}</strong>
            </dd>
          </div>
          <div className="ficha-detalle-item">
            <dt>Estado</dt>
            <dd>
              <span className="insignia-estado insignia-estado--apto">
                {formatearEstadoUnidad(unidad.estado)}
              </span>
            </dd>
          </div>
        </dl>

        {errorBaja && (
          <div
            className="alerta-aviso"
            role="alert"
            style={{ marginTop: '14px', marginBottom: 0 }}
          >
            {errorBaja}
          </div>
        )}

        {!confirmandoBaja ? (
          <div className="acciones acciones--modal">
            <button
              type="button"
              onClick={alCerrar}
              className="boton boton--flex-1 boton--neutro-borde"
              disabled={dandoDeBaja}
            >
              Cerrar
            </button>
            {unidad.estado === 'disponible' && (
              <button
                type="button"
                onClick={() => setConfirmandoBaja(true)}
                className="boton boton--flex-1 boton--peligro"
                disabled={dandoDeBaja}
              >
                Dar de baja unidad
              </button>
            )}
          </div>
        ) : (
          <div className="caja-confirmacion-baja">
            <p className="caja-confirmacion-baja__titulo">
              Confirmar baja lógica
            </p>
            <p className="caja-confirmacion-baja__texto">
              ¿Estás seguro de dar de baja la muestra{' '}
              <strong>{unidad.idBolsa}</strong>? Pasará a estado{' '}
              <strong>Descartada</strong>, dejará de mostrarse como disponible y
              se descontará del conteo manteniendo su trazabilidad.
            </p>

            <div className="campo-formulario" style={{ marginBottom: '12px' }}>
              <label
                htmlFor="motivo-baja-unidad"
                className="campo-formulario__etiqueta"
              >
                Motivo de la baja
              </label>
              <select
                id="motivo-baja-unidad"
                value={motivoSeleccionado}
                onChange={(e) => setMotivoSeleccionado(e.target.value)}
                className="entrada-texto"
                disabled={dandoDeBaja}
              >
                {MOTIVOS_BAJA_INVENTARIO.map((motivo) => (
                  <option key={motivo} value={motivo}>
                    {motivo}
                  </option>
                ))}
              </select>
            </div>

            {motivoSeleccionado === 'Otro' && (
              <div
                className="campo-formulario"
                style={{ marginBottom: '12px' }}
              >
                <label
                  htmlFor="detalle-motivo-baja"
                  className="campo-formulario__etiqueta"
                >
                  Especificar motivo (opcional)
                </label>
                <input
                  id="detalle-motivo-baja"
                  type="text"
                  maxLength={200}
                  value={detalleMotivo}
                  onChange={(e) => setDetalleMotivo(e.target.value)}
                  placeholder="Describe el motivo de descarte..."
                  className="entrada-texto"
                  disabled={dandoDeBaja}
                />
              </div>
            )}

            <div className="acciones">
              <button
                type="button"
                onClick={() => setConfirmandoBaja(false)}
                className="boton boton--flex-1 boton--neutro-borde"
                disabled={dandoDeBaja}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => alConfirmarBaja(unidad.id, motivoFinal)}
                className="boton boton--flex-1 boton--peligro"
                disabled={dandoDeBaja}
              >
                {dandoDeBaja ? 'Procesando baja...' : 'Confirmar baja'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
