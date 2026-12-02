'use client';

import { TIPOS_SANGRE } from '@/lib/constantes';
import { ListaBancosAlternativos } from './ListaBancosAlternativos';
import { ModalConfirmacionSolicitud } from './ModalConfirmacionSolicitud';
import {
  ML_MAXIMO_SOLICITUD,
  ML_MINIMO_SOLICITUD,
  type UnidadSolicitud,
} from './solicitudSangre.utils';
import { useSolicitudSangre } from './useSolicitudSangre';
import '../SeleccionPerfil/SeleccionPerfil.css';
import './HospitalSolicitante.css';

export interface PropsFormularioSolicitudSangre {
  alVolver: () => void;
  alIrAEstado: () => void;
}

/**
 * Formulario para que un Hospital Solicitante registre requerimientos de unidades de sangre
 * en ml o litros, seleccione uno o más tipos de sangre y revise bancos alternativos recomendados.
 */
export function FormularioSolicitudSangre({
  alVolver,
  alIrAEstado,
}: PropsFormularioSolicitudSangre) {
  const {
    bancos,
    bancoSeleccionado,
    bancosAlternativos,
    cargandoBancos,
    errorBancos,
    recargarBancos,
    hospitalSolicitante,
    setHospitalSolicitante,
    bancoCodigo,
    seleccionarBanco,
    tiposSangre,
    alternarTipoSangre,
    cantidad,
    setCantidad,
    unidad,
    setUnidad,
    cantidadMlEquivalente,
    observaciones,
    setObservaciones,
    mostrarBancosAlternativos,
    setMostrarBancosAlternativos,
    enviando,
    error,
    solicitudConfirmada,
    setSolicitudConfirmada,
    manejarEnviarSolicitud,
  } = useSolicitudSangre();

  return (
    <section className="seleccion-perfil seleccion-perfil--amplia">
      <div className="tarjeta-formulario tarjeta-formulario--amplia">
        <h2 className="tarjeta-formulario__titulo">
          Solicitar unidades de sangre
        </h2>
        <p className="tarjeta-formulario__descripcion">
          Completa los datos del requerimiento para enviarlo al banco de sangre
          seleccionado.
        </p>

        <form onSubmit={(e) => void manejarEnviarSolicitud(e)}>
          <div className="campo-formulario">
            <label
              htmlFor="hospital-solicitante"
              className="campo-formulario__etiqueta"
            >
              Hospital solicitante
            </label>
            <input
              id="hospital-solicitante"
              type="text"
              value={hospitalSolicitante}
              onChange={(e) => setHospitalSolicitante(e.target.value)}
              placeholder="Ej: Hospital Clínico Regional Guillermo Grant Benavente"
              maxLength={120}
              className="entrada-texto"
              disabled={enviando}
            />
          </div>

          <div className="campo-formulario">
            <label
              htmlFor="banco-sangre-solicitud"
              className="campo-formulario__etiqueta"
            >
              Banco de sangre
            </label>
            <div className="fila-banco-selector">
              <select
                id="banco-sangre-solicitud"
                value={bancoCodigo}
                onChange={(e) => seleccionarBanco(e.target.value)}
                className="entrada-texto"
                disabled={enviando || cargandoBancos || bancos.length === 0}
              >
                {bancos.length === 0 ? (
                  <option value="">
                    {cargandoBancos
                      ? 'Cargando bancos de sangre...'
                      : 'Sin bancos disponibles'}
                  </option>
                ) : (
                  bancos.map((banco) => (
                    <option key={banco.codigo} value={banco.codigo}>
                      {banco.nombre} ({banco.ciudad})
                    </option>
                  ))
                )}
              </select>
              <button
                type="button"
                onClick={() =>
                  setMostrarBancosAlternativos((previo) => !previo)
                }
                className="boton boton--neutro-borde"
                disabled={enviando || bancos.length === 0}
              >
                {mostrarBancosAlternativos
                  ? 'Ocultar alternativos'
                  : `Ver bancos alternativos (${bancosAlternativos.length})`}
              </button>
            </div>

            {bancoSeleccionado && (
              <span className="texto-ayuda">
                {bancoSeleccionado.direccion} · Despacho estimado:{' '}
                {bancoSeleccionado.tiempoEstimadoDespacho}
              </span>
            )}

            {errorBancos && (
              <div className="alerta-aviso" role="alert">
                {errorBancos}{' '}
                <button
                  type="button"
                  onClick={() => void recargarBancos()}
                  className="boton boton--neutro-borde"
                  style={{ fontSize: '12px', padding: '4px 8px', marginLeft: '8px' }}
                  disabled={cargandoBancos}
                >
                  Reintentar
                </button>
              </div>
            )}

            {mostrarBancosAlternativos && (
              <ListaBancosAlternativos
                bancos={bancosAlternativos}
                enviando={enviando}
                alSeleccionarBanco={(codigo) => {
                  seleccionarBanco(codigo);
                  setMostrarBancosAlternativos(false);
                }}
              />
            )}
          </div>

          <div className="campo-formulario">
            <span className="campo-formulario__etiqueta">
              Tipo(s) de sangre solicitados
            </span>
            <fieldset
              className="selector-tipos-sangre"
              aria-label="Tipos de sangre solicitados"
              disabled={enviando}
            >
              {TIPOS_SANGRE.map((tipo) => {
                const seleccionado = tiposSangre.includes(tipo);
                return (
                  <label
                    key={tipo}
                    className={`chip-tipo-sangre${
                      seleccionado ? ' chip-tipo-sangre--activo' : ''
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={seleccionado}
                      onChange={() => alternarTipoSangre(tipo)}
                    />
                    <span>{tipo}</span>
                  </label>
                );
              })}
            </fieldset>
            <span className="texto-ayuda">
              {tiposSangre.length > 0
                ? `Seleccionados: ${tiposSangre.join(', ')}`
                : 'Puedes seleccionar uno o varios tipos de sangre.'}
            </span>
          </div>

          <div className="campo-formulario">
            <label
              htmlFor="cantidad-sangre-solicitud"
              className="campo-formulario__etiqueta"
            >
              Cantidad solicitada
            </label>
            <div className="fila-cantidad-unidad">
              <input
                id="cantidad-sangre-solicitud"
                type="number"
                min={unidad === 'ml' ? ML_MINIMO_SOLICITUD : 0.05}
                max={unidad === 'ml' ? ML_MAXIMO_SOLICITUD : 50}
                step={unidad === 'ml' ? 1 : 'any'}
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
                placeholder={unidad === 'ml' ? 'Ej: 900' : 'Ej: 1.5'}
                className="entrada-texto"
                disabled={enviando}
              />
              <select
                aria-label="Unidad de volumen"
                value={unidad}
                onChange={(e) => setUnidad(e.target.value as UnidadSolicitud)}
                className="entrada-texto"
                disabled={enviando}
              >
                <option value="ml">ml (mililitros)</option>
                <option value="L">L (litros)</option>
              </select>
            </div>
            <span className="texto-ayuda">
              {cantidadMlEquivalente !== null
                ? unidad === 'L'
                  ? `Equivalente a ${cantidadMlEquivalente.toLocaleString('es-CL')} ml.`
                  : `Equivalente a ${(cantidadMlEquivalente / 1000).toLocaleString('es-CL', { maximumFractionDigits: 3 })} L.`
                : `Rango permitido: ${ML_MINIMO_SOLICITUD} ml (0,05 L) a ${ML_MAXIMO_SOLICITUD.toLocaleString('es-CL')} ml (50 L).`}
            </span>
          </div>

          <div className="campo-formulario">
            <label
              htmlFor="observaciones-solicitud"
              className="campo-formulario__etiqueta"
            >
              Observaciones (opcional)
            </label>
            <textarea
              id="observaciones-solicitud"
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              placeholder="Ej: Requerimiento para pabellón de urgencias, prioridad alta."
              maxLength={500}
              className="entrada-texto area-texto"
              disabled={enviando}
            />
          </div>

          {error && (
            <div className="alerta-aviso" role="alert">
              {error}
            </div>
          )}

          <div className="acciones-formulario">
            <button
              type="submit"
              disabled={enviando || cargandoBancos || bancos.length === 0}
              className="boton boton--primario"
            >
              {enviando ? 'Registrando solicitud...' : 'Registrar solicitud'}
            </button>
            <button
              type="button"
              onClick={alVolver}
              className="boton boton--neutro-borde"
              disabled={enviando}
            >
              Volver al menú de hospital
            </button>
          </div>
        </form>
      </div>

      {solicitudConfirmada && (
        <ModalConfirmacionSolicitud
          solicitud={solicitudConfirmada}
          alCerrar={() => setSolicitudConfirmada(null)}
          alVerEstado={() => {
            setSolicitudConfirmada(null);
            alIrAEstado();
          }}
        />
      )}
    </section>
  );
}
