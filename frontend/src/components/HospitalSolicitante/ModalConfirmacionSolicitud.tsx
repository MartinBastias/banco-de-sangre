'use client';

import {
  type SolicitudSangreDTO,
  formatearFechaRealizacion,
  formatearVolumenSolicitud,
} from './solicitudSangre.utils';

export interface PropsModalConfirmacionSolicitud {
  solicitud: SolicitudSangreDTO;
  alCerrar: () => void;
  alVerEstado: () => void;
}

/**
 * Ventana emergente de confirmación mostrada luego de registrar exitosamente una solicitud de sangre.
 */
export function ModalConfirmacionSolicitud({
  solicitud,
  alCerrar,
  alVerEstado,
}: PropsModalConfirmacionSolicitud) {
  return (
    <div className="modal-superposicion">
      <div
        className="modal-contenido modal-contenido--amplio"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-modal-solicitud"
      >
        <h3 id="titulo-modal-solicitud">
          Solicitud registrada correctamente
        </h3>
        <p>
          Tu requerimiento de unidades de sangre fue recibido y guardado en el
          sistema.
        </p>

        <div className="modal-resumen">
          <p>
            <strong>Código de solicitud:</strong> {solicitud.codigoSolicitud}
          </p>
          <p>
            <strong>Día realizado:</strong>{' '}
            {formatearFechaRealizacion(solicitud.fechaRealizacion)}
          </p>
          <p>
            <strong>Hospital solicitante:</strong>{' '}
            {solicitud.hospitalSolicitante}
          </p>
          <p>
            <strong>Banco de sangre seleccionado:</strong>{' '}
            {solicitud.bancoNombre}
          </p>
          <p>
            <strong>Tipo(s) de sangre:</strong>{' '}
            {solicitud.tiposSangre.join(', ')}
          </p>
          <p>
            <strong>Cantidad solicitada:</strong>{' '}
            {formatearVolumenSolicitud(
              solicitud.cantidadMl,
              solicitud.unidadSolicitada,
              solicitud.cantidadOriginal,
            )}
          </p>
          {solicitud.observaciones && (
            <p>
              <strong>Observaciones:</strong> {solicitud.observaciones}
            </p>
          )}
          <p>
            <strong>Estado actual:</strong>{' '}
            <span className="insignia-estado insignia-estado--pendiente">
              {solicitud.estado}
            </span>
          </p>
        </div>

        <div className="acciones acciones--modal">
          <button
            type="button"
            onClick={alCerrar}
            className="boton boton--flex-1 boton--neutro-borde"
          >
            Aceptar
          </button>
          <button
            type="button"
            onClick={alVerEstado}
            className="boton boton--flex-1 boton--primario"
          >
            Ver estado de solicitudes
          </button>
        </div>
      </div>
    </div>
  );
}
