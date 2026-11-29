'use client';

import { API_URL } from '@/lib/constantes';
import { useConsultaLista } from '@/lib/useConsultaLista';
import {
  type SolicitudSangreDTO,
  formatearFechaRealizacion,
  formatearVolumenSolicitud,
  obtenerClaseInsigniaSolicitud,
} from './solicitudSangre.utils';
import '../SeleccionPerfil/SeleccionPerfil.css';
import './HospitalSolicitante.css';

export interface PropsTablaEstadoSolicitudes {
  alIrASolicitud: () => void;
  alVolver: () => void;
}

async function consultarSolicitudes(): Promise<SolicitudSangreDTO[]> {
  const respuesta = await fetch(`${API_URL}/api/solicitudes`);
  const datos = (await respuesta.json()) as {
    solicitudes?: SolicitudSangreDTO[];
    error?: string;
  };

  if (!respuesta.ok) {
    throw new Error(
      datos.error || 'No se pudo cargar el registro de solicitudes.',
    );
  }

  return datos.solicitudes ?? [];
}

/**
 * Tabla con el registro del estado de las solicitudes de sangre realizadas por hospitales.
 */
export function TablaEstadoSolicitudes({
  alIrASolicitud,
  alVolver,
}: PropsTablaEstadoSolicitudes) {
  const {
    items: solicitudes,
    cargando,
    error,
    actualizar,
  } = useConsultaLista<SolicitudSangreDTO>(
    consultarSolicitudes,
    'Error al consultar el estado de solicitudes.',
  );

  return (
    <section className="seleccion-perfil seleccion-perfil--tabla-amplia">
      <div className="tarjeta-formulario tarjeta-formulario--tabla-amplia">
        <div className="encabezado-tabla">
          <div>
            <h2 className="tarjeta-formulario__titulo">
              Estado de solicitudes de sangre
            </h2>
            <p className="tarjeta-formulario__descripcion">
              Registro de peticiones realizadas, banco seleccionado, detalle del
              requerimiento y estado actual.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void actualizar()}
            className="boton boton--neutro-borde"
            disabled={cargando}
          >
            {cargando ? 'Actualizando...' : 'Actualizar'}
          </button>
        </div>

        {error && (
          <div className="alerta-aviso" role="alert">
            {error}
          </div>
        )}

        {!error && cargando && (
          <p className="texto-ayuda">Cargando registro de solicitudes...</p>
        )}

        {!error && !cargando && solicitudes.length === 0 && (
          <p className="alerta-info">
            Aún no hay solicitudes de sangre registradas en el sistema.
          </p>
        )}

        {!error && !cargando && solicitudes.length > 0 && (
          <div className="contenedor-tabla">
            <table className="tabla-datos">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Día realizado</th>
                  <th>Banco de sangre seleccionado</th>
                  <th>Información de la petición</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {solicitudes.map((solicitud) => (
                  <tr key={solicitud.id}>
                    <td>{solicitud.codigoSolicitud}</td>
                    <td>
                      {formatearFechaRealizacion(solicitud.fechaRealizacion)}
                    </td>
                    <td>{solicitud.bancoNombre}</td>
                    <td>
                      <div className="detalle-peticion">
                        <span className="detalle-peticion__hospital">
                          {solicitud.hospitalSolicitante}
                        </span>
                        <div className="etiquetas-tipos">
                          {solicitud.tiposSangre.map((tipo) => (
                            <span key={tipo} className="etiqueta-tipo">
                              {tipo}
                            </span>
                          ))}
                        </div>
                        <span className="detalle-peticion__volumen">
                          Cantidad:{' '}
                          {formatearVolumenSolicitud(
                            solicitud.cantidadMl,
                            solicitud.unidadSolicitada,
                            solicitud.cantidadOriginal,
                          )}
                        </span>
                        {solicitud.observaciones && (
                          <span className="detalle-peticion__observaciones">
                            Obs: {solicitud.observaciones}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span
                        className={`insignia-estado ${obtenerClaseInsigniaSolicitud(solicitud.estado)}`}
                      >
                        {solicitud.estado}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="acciones-formulario">
          <button
            type="button"
            onClick={alIrASolicitud}
            className="boton boton--primario"
          >
            Ingresar nueva solicitud
          </button>
          <button
            type="button"
            onClick={alVolver}
            className="boton boton--neutro-borde"
          >
            Volver al menú de hospital
          </button>
        </div>
      </div>
    </section>
  );
}
