'use client';

import { useCallback, useState } from 'react';
import { API_URL } from '@/lib/constantes';
import { useBancosSangre } from '@/lib/useBancosSangre';
import { useConsultaLista } from '@/lib/useConsultaLista';
import {
  type SolicitudSangreDTO,
  formatearFechaRealizacion,
  formatearVolumenSolicitud,
  obtenerClaseInsigniaSolicitud,
} from '../HospitalSolicitante/solicitudSangre.utils';
import '../SeleccionPerfil/SeleccionPerfil.css';
import '../HospitalSolicitante/HospitalSolicitante.css';
import './GestionDespachos.css';

export interface PropsPanelDespachosSede {
  sedeSeleccionada: string;
  alCambiarSede: (sedeCodigo: string) => void;
  alGestionarSolicitud: (solicitudId: number) => void;
  alVolver: () => void;
}

const FILTROS_ESTADO = ['Todos', 'Pendiente', 'Aceptado', 'Rechazado'] as const;

/**
 * Pantalla del personal de inventario para consultar las solicitudes de despacho recibidas en su sede.
 */
export function PanelDespachosSede({
  sedeSeleccionada,
  alCambiarSede,
  alGestionarSolicitud,
  alVolver,
}: PropsPanelDespachosSede) {
  const {
    bancos,
    cargandoBancos,
    errorBancos,
    recargarBancos,
  } = useBancosSangre();

  const sedeActiva = sedeSeleccionada || bancos[0]?.codigo || '';
  const [filtroEstado, setFiltroEstado] = useState<string>('Todos');

  const consultarSolicitudesSede = useCallback(async () => {
    if (!sedeActiva) {
      return [];
    }

    const parametros = new URLSearchParams({ bancoCodigo: sedeActiva });
    if (filtroEstado !== 'Todos') {
      parametros.set('estado', filtroEstado);
    }

    const respuesta = await fetch(
      `${API_URL}/api/solicitudes?${parametros.toString()}`,
    );
    const datos = (await respuesta.json()) as {
      solicitudes?: SolicitudSangreDTO[];
      error?: string;
    };

    if (!respuesta.ok) {
      throw new Error(
        datos.error ||
          'No se pudieron consultar las solicitudes de despacho de la sede.',
      );
    }

    return datos.solicitudes ?? [];
  }, [sedeActiva, filtroEstado]);

  const {
    items: solicitudes,
    cargando,
    error,
    actualizar,
  } = useConsultaLista<SolicitudSangreDTO>(
    consultarSolicitudesSede,
    'Error al consultar las solicitudes de la sede.',
  );

  return (
    <section className="seleccion-perfil seleccion-perfil--tabla-amplia">
      <div className="tarjeta-formulario tarjeta-formulario--tabla-amplia">
        <div className="encabezado-tabla">
          <div>
            <h2 className="tarjeta-formulario__titulo">
              Solicitudes de despacho por sede
            </h2>
            <p className="tarjeta-formulario__descripcion">
              Selecciona tu sede para revisar las solicitudes recibidas,
              recomendar unidades por FEFO y confirmar o rechazar el despacho.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void actualizar()}
            className="boton boton--neutro-borde"
            disabled={cargando || cargandoBancos}
          >
            {cargando ? 'Actualizando...' : 'Actualizar'}
          </button>
        </div>

        {errorBancos && (
          <div className="alerta-aviso" role="alert">
            <span>{errorBancos}</span>
            <button
              type="button"
              onClick={() => void recargarBancos()}
              className="boton boton--neutro-borde"
              style={{ marginLeft: '10px', padding: '4px 10px', fontSize: '12px' }}
            >
              Reintentar
            </button>
          </div>
        )}

        <div className="filtros-despacho">
          <div className="campo-formulario" style={{ marginBottom: 0 }}>
            <label
              htmlFor="sede-inventario"
              className="campo-formulario__etiqueta"
            >
              Sede / Banco de sangre
            </label>
            <select
              id="sede-inventario"
              value={sedeActiva}
              onChange={(e) => alCambiarSede(e.target.value)}
              className="entrada-texto"
              disabled={cargandoBancos || bancos.length === 0}
            >
              {bancos.length === 0 ? (
                <option value="">
                  {cargandoBancos ? 'Cargando sedes...' : 'Sin sedes disponibles'}
                </option>
              ) : (
                bancos.map((banco) => (
                  <option key={banco.codigo} value={banco.codigo}>
                    {banco.nombre} ({banco.ciudad})
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="campo-formulario" style={{ marginBottom: 0 }}>
            <label
              htmlFor="filtro-estado-despacho"
              className="campo-formulario__etiqueta"
            >
              Estado
            </label>
            <select
              id="filtro-estado-despacho"
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
              className="entrada-texto"
            >
              {FILTROS_ESTADO.map((estado) => (
                <option key={estado} value={estado}>
                  {estado}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="alerta-aviso" role="alert">
            {error}
          </div>
        )}

        {!error && (cargando || cargandoBancos) && (
          <p className="texto-ayuda">
            Cargando solicitudes recibidas en la sede...
          </p>
        )}

        {!error && !cargando && !cargandoBancos && solicitudes.length === 0 && (
          <p className="alerta-info">
            No hay solicitudes de despacho registradas para esta sede con el
            filtro seleccionado.
          </p>
        )}

        {!error && !cargando && !cargandoBancos && solicitudes.length > 0 && (
          <div className="contenedor-tabla">
            <table className="tabla-datos">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Fecha</th>
                  <th>Hospital y requerimiento</th>
                  <th>Estado</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {solicitudes.map((solicitud) => (
                  <tr key={solicitud.id}>
                    <td>{solicitud.codigoSolicitud}</td>
                    <td>
                      {formatearFechaRealizacion(solicitud.fechaRealizacion)}
                    </td>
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
                          {formatearVolumenSolicitud(
                            solicitud.cantidadMl,
                            solicitud.unidadSolicitada,
                            solicitud.cantidadOriginal,
                          )}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span
                        className={`insignia-estado ${obtenerClaseInsigniaSolicitud(solicitud.estado)}`}
                      >
                        {solicitud.estado}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => alGestionarSolicitud(solicitud.id)}
                        className="boton boton--neutro-borde"
                        style={{
                          fontSize: '13px',
                          padding: '6px 12px',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {solicitud.estado === 'Pendiente'
                          ? 'Gestionar'
                          : 'Ver detalle'}
                      </button>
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
            onClick={alVolver}
            className="boton boton--neutro-borde"
          >
            Volver al menú de inventario
          </button>
        </div>
      </div>
    </section>
  );
}
