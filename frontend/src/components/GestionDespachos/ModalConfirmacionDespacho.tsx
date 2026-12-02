'use client';

import {
  type SolicitudSangreDTO,
  formatearVolumenSolicitud,
} from '../HospitalSolicitante/solicitudSangre.utils';
import type { UnidadInventario } from '../InventarioSangre/inventarioSangre.utils';
import type { EstadoDecisionDespacho } from './gestionDespachos.utils';

export interface PropsModalConfirmacionDespacho {
  solicitud: SolicitudSangreDTO;
  decision: EstadoDecisionDespacho;
  unidadesSeleccionadas: UnidadInventario[];
  totalMlSeleccionado: number;
  enviando: boolean;
  alCancelar: () => void;
  alConfirmar: () => void;
}

/**
 * Ventana emergente de confirmación previa antes de aplicar la decisión definitiva sobre una solicitud de despacho.
 */
export function ModalConfirmacionDespacho({
  solicitud,
  decision,
  unidadesSeleccionadas,
  totalMlSeleccionado,
  enviando,
  alCancelar,
  alConfirmar,
}: PropsModalConfirmacionDespacho) {
  const esAceptacion = decision === 'Aceptado';

  return (
    <div className="modal-superposicion">
      <div
        className="modal-contenido modal-contenido--amplio"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal-despacho"
      >
        <h3 id="titulo-modal-despacho">
          {esAceptacion
            ? 'Confirmar aceptación de despacho'
            : 'Confirmar rechazo de solicitud'}
        </h3>

        <p>
          {esAceptacion
            ? 'Al confirmar, la solicitud pasará a estado Aceptado y se descontarán las unidades seleccionadas del inventario de la sede.'
            : 'Al confirmar, la solicitud pasará a estado Rechazado sin descontar unidades del inventario.'}
        </p>

        <div className="modal-resumen">
          <p>
            <strong>Código de solicitud:</strong> {solicitud.codigoSolicitud}
          </p>
          <p>
            <strong>Hospital solicitante:</strong>{' '}
            {solicitud.hospitalSolicitante}
          </p>
          <p>
            <strong>Sede / Banco:</strong> {solicitud.bancoNombre}
          </p>
          <p>
            <strong>Requerimiento:</strong>{' '}
            {solicitud.tiposSangre.join(', ')} ·{' '}
            {formatearVolumenSolicitud(
              solicitud.cantidadMl,
              solicitud.unidadSolicitada,
              solicitud.cantidadOriginal,
            )}
          </p>
          <p>
            <strong>Nuevo estado a aplicar:</strong>{' '}
            <span
              className={`insignia-estado ${
                esAceptacion
                  ? 'insignia-estado--apto'
                  : 'insignia-estado--excluyente'
              }`}
            >
              {decision}
            </span>
          </p>
          {esAceptacion && (
            <>
              <p>
                <strong>
                  Unidades a despachar ({unidadesSeleccionadas.length}):
                </strong>{' '}
                {unidadesSeleccionadas.map((u) => u.idBolsa).join(', ')}
              </p>
              <p>
                <strong>Volumen total seleccionado:</strong>{' '}
                {totalMlSeleccionado.toLocaleString('es-CL')} ml
              </p>
            </>
          )}
        </div>

        <p className="texto-ayuda" style={{ marginTop: '10px' }}>
          Si cancelas esta ventana, la solicitud conservará su estado actual (
          {solicitud.estado}).
        </p>

        <div className="acciones acciones--modal">
          <button
            type="button"
            onClick={alCancelar}
            className="boton boton--flex-1 boton--neutro-borde"
            disabled={enviando}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={alConfirmar}
            className={`boton boton--flex-1 ${
              esAceptacion ? 'boton--primario' : 'boton--peligro-solido'
            }`}
            disabled={enviando}
          >
            {enviando
              ? 'Aplicando...'
              : esAceptacion
                ? 'Confirmar despacho'
                : 'Confirmar rechazo'}
          </button>
        </div>
      </div>
    </div>
  );
}
