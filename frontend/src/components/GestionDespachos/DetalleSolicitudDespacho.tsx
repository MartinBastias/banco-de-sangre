'use client';

import { useCallback, useEffect, useState } from 'react';
import { API_URL } from '@/lib/constantes';
import {
  formatearFechaRealizacion,
  formatearVolumenSolicitud,
  obtenerClaseInsigniaSolicitud,
} from '../HospitalSolicitante/solicitudSangre.utils';
import {
  formatearDiasRestantes,
  formatearFechaInventario,
  obtenerEtiquetaNivelVencimiento,
  obtenerNivelProximidadVencimiento,
} from '../InventarioSangre/inventarioSangre.utils';
import { ModalConfirmacionDespacho } from './ModalConfirmacionDespacho';
import {
  type DetalleDespachoDTO,
  type EstadoDecisionDespacho,
  calcularResumenSeleccion,
  validarDecisionDespachoLocal,
} from './gestionDespachos.utils';
import '../SeleccionPerfil/SeleccionPerfil.css';
import '../HospitalSolicitante/HospitalSolicitante.css';
import '../InventarioSangre/InventarioSangre.css';
import './GestionDespachos.css';

export interface PropsDetalleSolicitudDespacho {
  solicitudId: number;
  alVolver: () => void;
}

/**
 * Vista de detalle para que el personal de inventario revise una solicitud, ajuste unidades FEFO
 * y confirme o rechace el despacho previo modal de confirmación.
 */
export function DetalleSolicitudDespacho({
  solicitudId,
  alVolver,
}: PropsDetalleSolicitudDespacho) {
  const [detalle, setDetalle] = useState<DetalleDespachoDTO | null>(null);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  const [idsSeleccionados, setIdsSeleccionados] = useState<number[]>([]);
  const [decision, setDecision] = useState<EstadoDecisionDespacho | ''>('');
  const [mostrarConfirmacion, setMostrarConfirmacion] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);

  const sincronizarDetalle = useCallback(
    async (id: number, conservarSeleccion = true) => {
      setSincronizando(true);
      try {
        const respuesta = await fetch(
          `${API_URL}/api/despachos/solicitudes/${id}`,
        );
        const datos = (await respuesta.json()) as Partial<DetalleDespachoDTO>;

        if (!respuesta.ok || !datos.solicitud || !datos.recomendacion) {
          return;
        }

        const detalleActualizado: DetalleDespachoDTO = {
          solicitud: datos.solicitud,
          recomendacion: datos.recomendacion,
        };

        setDetalle(detalleActualizado);

        const disponiblesIds = new Set(
          detalleActualizado.recomendacion.unidadesCompatiblesDisponibles.map(
            (u) => u.id,
          ),
        );

        setIdsSeleccionados((previos) =>
          conservarSeleccion
            ? previos.filter((item) => disponiblesIds.has(item))
            : detalleActualizado.recomendacion.unidadesRecomendadas.map(
                (u) => u.id,
              ),
        );
      } finally {
        setSincronizando(false);
      }
    },
    [],
  );

  const cargarDetalle = useCallback(async (id: number) => {
    setCargando(true);
    setErrorCarga(null);

    try {
      const respuesta = await fetch(
        `${API_URL}/api/despachos/solicitudes/${id}`,
      );
      const datos = (await respuesta.json()) as Partial<DetalleDespachoDTO> & {
        error?: string;
      };

      if (!respuesta.ok || !datos.solicitud || !datos.recomendacion) {
        throw new Error(
          datos.error || 'No se pudo cargar el detalle de la solicitud.',
        );
      }

      const detalleCargado: DetalleDespachoDTO = {
        solicitud: datos.solicitud,
        recomendacion: datos.recomendacion,
      };

      setDetalle(detalleCargado);
      setIdsSeleccionados(
        detalleCargado.recomendacion.unidadesRecomendadas.map((u) => u.id),
      );
    } catch (err) {
      setErrorCarga(
        err instanceof Error
          ? err.message
          : 'Error al consultar el detalle de despacho.',
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    let cancelado = false;

    const iniciar = async () => {
      try {
        const respuesta = await fetch(
          `${API_URL}/api/despachos/solicitudes/${solicitudId}`,
        );
        const datos = (await respuesta.json()) as Partial<DetalleDespachoDTO> & {
          error?: string;
        };

        if (!respuesta.ok || !datos.solicitud || !datos.recomendacion) {
          throw new Error(
            datos.error || 'No se pudo cargar el detalle de la solicitud.',
          );
        }

        if (!cancelado) {
          const detalleCargado: DetalleDespachoDTO = {
            solicitud: datos.solicitud,
            recomendacion: datos.recomendacion,
          };
          setDetalle(detalleCargado);
          setIdsSeleccionados(
            detalleCargado.recomendacion.unidadesRecomendadas.map((u) => u.id),
          );
          setErrorCarga(null);
        }
      } catch (err) {
        if (!cancelado) {
          setErrorCarga(
            err instanceof Error
              ? err.message
              : 'Error al consultar el detalle de despacho.',
          );
        }
      } finally {
        if (!cancelado) {
          setCargando(false);
        }
      }
    };

    void iniciar();
    return () => {
      cancelado = true;
    };
  }, [solicitudId]);

  const manejarQuitarUnidad = (id: number) => {
    setErrorAccion(null);
    setIdsSeleccionados((previos) => previos.filter((item) => item !== id));
  };

  const manejarAgregarUnidad = (id: number) => {
    setErrorAccion(null);
    setIdsSeleccionados((previos) =>
      previos.includes(id) ? previos : [...previos, id],
    );
  };

  const manejarRestablecerFefo = () => {
    if (!detalle) return;
    setErrorAccion(null);
    setIdsSeleccionados(
      detalle.recomendacion.unidadesRecomendadas.map((u) => u.id),
    );
  };

  const manejarSolicitarConfirmacion = () => {
    if (!detalle) return;
    setErrorAccion(null);
    setMensajeExito(null);

    const errorValidacion = validarDecisionDespachoLocal({
      estadoActual: detalle.solicitud.estado,
      decision,
      unidadesDisponibles: detalle.recomendacion.unidadesCompatiblesDisponibles,
      idsSeleccionados,
      cantidadMlRequerida: detalle.solicitud.cantidadMl,
    });

    if (errorValidacion) {
      setErrorAccion(errorValidacion);
      return;
    }

    setMostrarConfirmacion(true);
  };

  const manejarConfirmarDecision = async () => {
    if (!detalle || !decision) return;
    setEnviando(true);
    setErrorAccion(null);

    try {
      const respuesta = await fetch(
        `${API_URL}/api/despachos/solicitudes/${detalle.solicitud.id}/resolver`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            estado: decision,
            unidadesIds: decision === 'Aceptado' ? idsSeleccionados : [],
          }),
        },
      );

      const datos = (await respuesta.json()) as {
        mensaje?: string;
        solicitud?: DetalleDespachoDTO['solicitud'];
        error?: string;
      };

      if (!respuesta.ok || !datos.solicitud) {
        if (respuesta.status === 409) {
          void sincronizarDetalle(detalle.solicitud.id, true);
        }
        throw new Error(
          datos.error || 'No se pudo procesar la decisión de despacho.',
        );
      }

      setMostrarConfirmacion(false);
      setMensajeExito(
        datos.mensaje || 'Decisión de despacho registrada correctamente.',
      );
      setDetalle((previo) =>
        previo && datos.solicitud
          ? { ...previo, solicitud: datos.solicitud }
          : previo,
      );
    } catch (err) {
      setMostrarConfirmacion(false);
      setErrorAccion(
        err instanceof Error
          ? err.message
          : 'Error al aplicar la decisión de despacho.',
      );
    } finally {
      setEnviando(false);
    }
  };

  if (cargando) {
    return (
      <section className="seleccion-perfil seleccion-perfil--tabla-amplia">
        <div className="tarjeta-formulario tarjeta-formulario--tabla-amplia">
          <p className="texto-ayuda">Cargando detalle de la solicitud...</p>
        </div>
      </section>
    );
  }

  if (errorCarga || !detalle) {
    return (
      <section className="seleccion-perfil seleccion-perfil--tabla-amplia">
        <div className="tarjeta-formulario tarjeta-formulario--tabla-amplia">
          <div className="alerta-aviso" role="alert">
            {errorCarga || 'No se encontró la solicitud solicitada.'}
          </div>
          <div className="acciones-formulario">
            <button
              type="button"
              onClick={() => void cargarDetalle(solicitudId)}
              className="boton boton--primario"
            >
              Reintentar
            </button>
            <button
              type="button"
              onClick={alVolver}
              className="boton boton--neutro-borde"
            >
              Volver a solicitudes de la sede
            </button>
          </div>
        </div>
      </section>
    );
  }

  const { solicitud, recomendacion } = detalle;
  const resumenSeleccion = calcularResumenSeleccion(
    recomendacion.unidadesCompatiblesDisponibles,
    idsSeleccionados,
    solicitud.cantidadMl,
  );
  const estaPendiente = solicitud.estado === 'Pendiente';

  return (
    <section className="seleccion-perfil seleccion-perfil--tabla-amplia">
      <div className="tarjeta-formulario tarjeta-formulario--tabla-amplia">
        <div className="encabezado-tabla">
          <div>
            <h2 className="tarjeta-formulario__titulo">
              Gestión de solicitud {solicitud.codigoSolicitud}
            </h2>
            <p className="tarjeta-formulario__descripcion">
              Revisa el requerimiento, ajusta las muestras sugeridas por FEFO y
              confirma o rechaza el despacho.
            </p>
          </div>
          <span
            className={`insignia-estado ${obtenerClaseInsigniaSolicitud(solicitud.estado)}`}
          >
            {solicitud.estado}
          </span>
        </div>

        <div className="resumen-solicitud-despacho">
          <div className="resumen-solicitud-despacho__item">
            <span className="resumen-solicitud-despacho__etiqueta">
              Hospital solicitante
            </span>
            <span className="resumen-solicitud-despacho__valor">
              {solicitud.hospitalSolicitante}
            </span>
          </div>
          <div className="resumen-solicitud-despacho__item">
            <span className="resumen-solicitud-despacho__etiqueta">
              Fecha de solicitud
            </span>
            <span className="resumen-solicitud-despacho__valor">
              {formatearFechaRealizacion(solicitud.fechaRealizacion)}
            </span>
          </div>
          <div className="resumen-solicitud-despacho__item">
            <span className="resumen-solicitud-despacho__etiqueta">
              Sede / Banco asignado
            </span>
            <span className="resumen-solicitud-despacho__valor">
              {solicitud.bancoNombre}
            </span>
          </div>
          <div className="resumen-solicitud-despacho__item">
            <span className="resumen-solicitud-despacho__etiqueta">
              Requerimiento
            </span>
            <span className="resumen-solicitud-despacho__valor">
              {solicitud.tiposSangre.join(', ')} ·{' '}
              {formatearVolumenSolicitud(
                solicitud.cantidadMl,
                solicitud.unidadSolicitada,
                solicitud.cantidadOriginal,
              )}
            </span>
          </div>
          {solicitud.observaciones && (
            <div
              className="resumen-solicitud-despacho__item"
              style={{ gridColumn: '1 / -1' }}
            >
              <span className="resumen-solicitud-despacho__etiqueta">
                Observaciones del hospital
              </span>
              <span className="resumen-solicitud-despacho__valor">
                {solicitud.observaciones}
              </span>
            </div>
          )}
        </div>

        {mensajeExito && (
          <div className="alerta-exito" role="status">
            {mensajeExito}
          </div>
        )}

        {estaPendiente && (
          <>
            <div className="bloque-unidades-despacho">
              <div className="bloque-unidades-despacho__encabezado">
                <h3 className="bloque-unidades-despacho__titulo">
                  Unidades seleccionadas para despacho (FEFO)
                </h3>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => void sincronizarDetalle(solicitud.id, true)}
                    className="boton boton--neutro-borde"
                    style={{ fontSize: '12px', padding: '5px 10px' }}
                    disabled={enviando || sincronizando}
                  >
                    {sincronizando ? 'Actualizando...' : 'Actualizar stock'}
                  </button>
                  <button
                    type="button"
                    onClick={manejarRestablecerFefo}
                    className="boton boton--neutro-borde"
                    style={{ fontSize: '12px', padding: '5px 10px' }}
                    disabled={enviando || sincronizando}
                  >
                    Restablecer recomendación FEFO
                  </button>
                </div>
              </div>

              {resumenSeleccion.unidadesSeleccionadas.length === 0 ? (
                <p className="texto-ayuda">
                  No hay unidades seleccionadas. Agrega muestras compatibles
                  desde el inventario disponible abajo o rechaza la solicitud.
                </p>
              ) : (
                <div className="lista-unidades-fefo">
                  {resumenSeleccion.unidadesSeleccionadas.map((unidad) => {
                    const nivel = obtenerNivelProximidadVencimiento(
                      unidad.diasRestantes,
                    );
                    const etiquetaNivel =
                      obtenerEtiquetaNivelVencimiento(nivel);

                    return (
                      <div key={unidad.id} className="tarjeta-unidad-fefo">
                        <div className="tarjeta-unidad-fefo__info">
                          <div className="tarjeta-unidad-fefo__cabecera">
                            <span className="tarjeta-unidad-fefo__bolsa">
                              {unidad.idBolsa}
                            </span>
                            <span className="etiqueta-tipo">
                              {unidad.tipoSangre}
                            </span>
                            <span
                              className={`insignia-vencimiento insignia-vencimiento--${nivel}`}
                            >
                              {etiquetaNivel} ·{' '}
                              {formatearDiasRestantes(unidad.diasRestantes)}
                            </span>
                          </div>
                          <span className="tarjeta-unidad-fefo__meta">
                            Volumen: {unidad.mlCantidad} ml · Ingreso:{' '}
                            {formatearFechaInventario(unidad.fechaIngreso)} ·
                            Vence:{' '}
                            {formatearFechaInventario(unidad.fechaVencimiento)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => manejarQuitarUnidad(unidad.id)}
                          className="boton boton--neutro-borde"
                          style={{ fontSize: '13px', padding: '6px 12px' }}
                          disabled={enviando}
                        >
                          Quitar
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="barra-cobertura-despacho">
                <span>
                  <strong>Seleccionado:</strong>{' '}
                  {resumenSeleccion.totalMlSeleccionado.toLocaleString('es-CL')}{' '}
                  ml / {solicitud.cantidadMl.toLocaleString('es-CL')} ml
                  requeridos
                </span>
                <span
                  className={`insignia-estado ${
                    resumenSeleccion.cubreRequerimiento
                      ? 'insignia-estado--apto'
                      : 'insignia-estado--diferido'
                  }`}
                >
                  {resumenSeleccion.cubreRequerimiento
                    ? 'Cubre requerimiento'
                    : `Faltan ${resumenSeleccion.mlFaltantes.toLocaleString('es-CL')} ml`}
                </span>
              </div>
            </div>

            <div className="bloque-unidades-despacho">
              <div className="bloque-unidades-despacho__encabezado">
                <h3 className="bloque-unidades-despacho__titulo">
                  Otras unidades compatibles disponibles (FEFO)
                </h3>
              </div>

              {resumenSeleccion.unidadesRestantes.length === 0 ? (
                <p className="texto-ayuda">
                  {recomendacion.unidadesCompatiblesDisponibles.length === 0
                    ? 'No hay unidades compatibles vigentes disponibles en esta sede para este requerimiento.'
                    : 'Todas las unidades compatibles disponibles ya están seleccionadas.'}
                </p>
              ) : (
                <div className="lista-unidades-fefo">
                  {resumenSeleccion.unidadesRestantes.map((unidad) => {
                    const nivel = obtenerNivelProximidadVencimiento(
                      unidad.diasRestantes,
                    );
                    const etiquetaNivel =
                      obtenerEtiquetaNivelVencimiento(nivel);

                    return (
                      <div key={unidad.id} className="tarjeta-unidad-fefo">
                        <div className="tarjeta-unidad-fefo__info">
                          <div className="tarjeta-unidad-fefo__cabecera">
                            <span className="tarjeta-unidad-fefo__bolsa">
                              {unidad.idBolsa}
                            </span>
                            <span className="etiqueta-tipo">
                              {unidad.tipoSangre}
                            </span>
                            <span
                              className={`insignia-vencimiento insignia-vencimiento--${nivel}`}
                            >
                              {etiquetaNivel} ·{' '}
                              {formatearDiasRestantes(unidad.diasRestantes)}
                            </span>
                          </div>
                          <span className="tarjeta-unidad-fefo__meta">
                            Volumen: {unidad.mlCantidad} ml · Ingreso:{' '}
                            {formatearFechaInventario(unidad.fechaIngreso)} ·
                            Vence:{' '}
                            {formatearFechaInventario(unidad.fechaVencimiento)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => manejarAgregarUnidad(unidad.id)}
                          className="boton boton--neutro-borde"
                          style={{ fontSize: '13px', padding: '6px 12px' }}
                          disabled={enviando}
                        >
                          Agregar
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="campo-formulario" style={{ marginTop: '18px' }}>
              <span className="campo-formulario__etiqueta">
                Decisión sobre la solicitud (actual: {solicitud.estado})
              </span>
              <div className="selector-decision-despacho">
                <label
                  className={`opcion-decision-despacho${
                    decision === 'Aceptado'
                      ? ' opcion-decision-despacho--activa'
                      : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="decision-despacho"
                    value="Aceptado"
                    checked={decision === 'Aceptado'}
                    onChange={() => {
                      setDecision('Aceptado');
                      setErrorAccion(null);
                    }}
                    disabled={enviando}
                  />
                  <span>Aceptado (descontar inventario)</span>
                </label>

                <label
                  className={`opcion-decision-despacho${
                    decision === 'Rechazado'
                      ? ' opcion-decision-despacho--activa'
                      : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="decision-despacho"
                    value="Rechazado"
                    checked={decision === 'Rechazado'}
                    onChange={() => {
                      setDecision('Rechazado');
                      setErrorAccion(null);
                    }}
                    disabled={enviando}
                  />
                  <span>Rechazado (sin descontar stock)</span>
                </label>
              </div>
            </div>
          </>
        )}

        {errorAccion && (
          <div className="alerta-aviso" role="alert" style={{ marginTop: '12px' }}>
            {errorAccion}
          </div>
        )}

        <div className="acciones-formulario">
          {estaPendiente && (
            <button
              type="button"
              onClick={manejarSolicitarConfirmacion}
              className="boton boton--primario"
              disabled={enviando}
            >
              Aplicar decisión
            </button>
          )}
          <button
            type="button"
            onClick={alVolver}
            className="boton boton--neutro-borde"
            disabled={enviando}
          >
            Volver a solicitudes de la sede
          </button>
        </div>
      </div>

      {mostrarConfirmacion && decision && (
        <ModalConfirmacionDespacho
          solicitud={solicitud}
          decision={decision}
          unidadesSeleccionadas={resumenSeleccion.unidadesSeleccionadas}
          totalMlSeleccionado={resumenSeleccion.totalMlSeleccionado}
          enviando={enviando}
          alCancelar={() => setMostrarConfirmacion(false)}
          alConfirmar={() => void manejarConfirmarDecision()}
        />
      )}
    </section>
  );
}
