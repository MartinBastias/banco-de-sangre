'use client';

import { obtenerNombreBanco, TIPOS_SANGRE } from '@/lib/constantes';
import '../SeleccionPerfil/SeleccionPerfil.css';
import { FichaUnidadSangre } from './FichaUnidadSangre';
import './InventarioSangre.css';
import {
  formatearDiasRestantes,
  formatearFechaInventario,
  obtenerEtiquetaNivelVencimiento,
  obtenerNivelProximidadVencimiento,
  obtenerTextoConteoInventario,
} from './inventarioSangre.utils';
import { useInventarioSangre } from './useInventarioSangre';

export interface PropsInventarioSangre {
  alVolver: () => void;
}

/**
 * Vista gráfica principal de gestión de inventario de sangre por sede (T14–T19).
 */
export function InventarioSangre({ alVolver }: PropsInventarioSangre) {
  const {
    bancos,
    cargandoBancos,
    errorBancos,
    recargarBancos,
    sede,
    tipoSangreFiltro,
    fefoActivo,
    unidades,
    total,
    cargando,
    error,
    mensajeExito,
    unidadSeleccionada,
    cargandoDetalle,
    dandoDeBaja,
    errorBaja,
    cambiarSede,
    cambiarTipoSangreFiltro,
    limpiarFiltroTipoSangre,
    alternarFefo,
    recargar,
    abrirFichaUnidad,
    cerrarFichaUnidad,
    confirmarBajaLogica,
  } = useInventarioSangre();

  const nombreSedeActual = sede
    ? obtenerNombreBanco(bancos, sede, sede)
    : 'la sede';

  return (
    <section className="inventario-contenedor">
      <div className="tarjeta-formulario inventario-tarjeta">
        <div className="encabezado-tabla">
          <div>
            <h2 className="tarjeta-formulario__titulo">
              Inventario de sangre disponible
            </h2>
            <p className="tarjeta-formulario__descripcion">
              Stock vigente de muestras disponibles en{' '}
              <strong>{nombreSedeActual}</strong> (se excluyen unidades vencidas
              o dadas de baja).
            </p>
          </div>
          <button
            type="button"
            onClick={() => void recargar()}
            className="boton boton--neutro-borde"
            disabled={cargando || cargandoBancos}
          >
            {cargando ? 'Actualizando...' : 'Actualizar'}
          </button>
        </div>

        <div className="inventario-controles">
          <div className="campo-formulario" style={{ marginBottom: 0 }}>
            <label
              htmlFor="selector-sede-inventario"
              className="campo-formulario__etiqueta"
            >
              Sede del inventario
            </label>
            <select
              id="selector-sede-inventario"
              value={sede}
              onChange={(e) => cambiarSede(e.target.value)}
              className="entrada-texto"
              disabled={cargandoBancos || bancos.length === 0}
            >
              {bancos.length === 0 ? (
                <option value="">
                  {cargandoBancos
                    ? 'Cargando sedes...'
                    : 'Sin sedes disponibles'}
                </option>
              ) : (
                bancos.map((item) => (
                  <option key={item.codigo} value={item.codigo}>
                    {item.nombre} ({item.ciudad})
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="campo-formulario" style={{ marginBottom: 0 }}>
            <label
              htmlFor="filtro-tipo-sangre"
              className="campo-formulario__etiqueta"
            >
              Filtrar por tipo de sangre
            </label>
            <div className="inventario-filtro-fila">
              <select
                id="filtro-tipo-sangre"
                value={tipoSangreFiltro}
                onChange={(e) => cambiarTipoSangreFiltro(e.target.value)}
                className="entrada-texto"
              >
                <option value="">Todos los tipos</option>
                {TIPOS_SANGRE.map((tipo) => (
                  <option key={tipo} value={tipo}>
                    {tipo}
                  </option>
                ))}
              </select>
              {tipoSangreFiltro && (
                <button
                  type="button"
                  onClick={limpiarFiltroTipoSangre}
                  className="boton boton--neutro-borde boton--limpiar"
                >
                  Limpiar
                </button>
              )}
            </div>
          </div>

          <div className="campo-formulario" style={{ marginBottom: 0 }}>
            <span className="campo-formulario__etiqueta">
              Ordenamiento por vencimiento
            </span>
            <button
              type="button"
              onClick={alternarFefo}
              aria-pressed={fefoActivo}
              className={`boton boton--fefo ${
                fefoActivo ? 'boton--fefo-activo' : ''
              }`}
            >
              {fefoActivo
                ? 'FEFO activo: próximas a vencer primero'
                : 'Activar prioridad FEFO'}
            </button>
          </div>
        </div>

        <div className="inventario-resumen-barra">
          <div className="inventario-contador" role="status" aria-live="polite">
            <span
              className="inventario-contador__numero"
              data-testid="contador-inventario"
            >
              {total}
            </span>
            <div className="inventario-contador__texto">
              <strong>
                {obtenerTextoConteoInventario(total, tipoSangreFiltro)}
              </strong>
              <span className="inventario-contador__subtexto">
                {fefoActivo
                  ? 'Ordenado por prioridad FEFO (menor tiempo restante primero)'
                  : 'Ordenado por fecha de ingreso al sistema'}
              </span>
            </div>
          </div>

          <div className="inventario-leyenda" aria-label="Leyenda de vencimiento">
            <span className="insignia-vencimiento insignia-vencimiento--critico">
              Crítico (≤ 5 días)
            </span>
            <span className="insignia-vencimiento insignia-vencimiento--proximo">
              Próximo (6–14 días)
            </span>
            <span className="insignia-vencimiento insignia-vencimiento--normal">
              Vigente (&gt; 14 días)
            </span>
          </div>
        </div>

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

        {mensajeExito && (
          <div
            className="alerta-exito"
            role="status"
            style={{ marginBottom: '16px', marginTop: 0 }}
          >
            {mensajeExito}
          </div>
        )}

        {error && (
          <div className="alerta-aviso" role="alert">
            {error}
          </div>
        )}

        {!error && (cargando || cargandoBancos) && (
          <p className="texto-ayuda">
            Cargando inventario de sangre de {nombreSedeActual}...
          </p>
        )}

        {!error && !cargando && !cargandoBancos && unidades.length === 0 && (
          <div className="alerta-info" role="status" style={{ marginBottom: 0 }}>
            {tipoSangreFiltro ? (
              <>
                No existen unidades disponibles de tipo{' '}
                <strong>{tipoSangreFiltro}</strong> en {nombreSedeActual}.{' '}
                <button
                  type="button"
                  onClick={limpiarFiltroTipoSangre}
                  className="boton boton--neutro-borde"
                  style={{
                    marginLeft: '8px',
                    padding: '4px 10px',
                    fontSize: '12px',
                  }}
                >
                  Restablecer filtro
                </button>
              </>
            ) : (
              `No existen unidades de sangre disponibles en ${nombreSedeActual}.`
            )}
          </div>
        )}

        {!error && !cargando && !cargandoBancos && unidades.length > 0 && (
          <div className="contenedor-tabla">
            <table className="tabla-datos">
              <thead>
                <tr>
                  <th>ID Muestra</th>
                  <th>Tipo de sangre</th>
                  <th>Cantidad</th>
                  <th>Fecha de ingreso</th>
                  <th>Días antes de vencer</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {unidades.map((unidad) => {
                  const nivel = obtenerNivelProximidadVencimiento(
                    unidad.diasRestantes,
                  );
                  const etiquetaNivel = obtenerEtiquetaNivelVencimiento(nivel);

                  return (
                    <tr key={unidad.id} className={`fila-unidad--${nivel}`}>
                      <td>
                        <strong>{unidad.idBolsa}</strong>
                      </td>
                      <td>
                        <span className="insignia-tipo-sangre">
                          {unidad.tipoSangre}
                        </span>
                      </td>
                      <td>{unidad.mlCantidad} ml</td>
                      <td>{formatearFechaInventario(unidad.fechaIngreso)}</td>
                      <td>
                        <span
                          className={`insignia-vencimiento insignia-vencimiento--${nivel}`}
                        >
                          {etiquetaNivel} ·{' '}
                          {formatearDiasRestantes(unidad.diasRestantes)}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          onClick={() => void abrirFichaUnidad(unidad)}
                          className="boton boton--neutro-borde boton--ficha"
                        >
                          Ver ficha
                        </button>
                      </td>
                    </tr>
                  );
                })}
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
            Volver a selección de perfil
          </button>
        </div>
      </div>

      {unidadSeleccionada && (
        <FichaUnidadSangre
          unidad={unidadSeleccionada}
          nombreSede={obtenerNombreBanco(
            bancos,
            unidadSeleccionada.sede,
            unidadSeleccionada.sede,
          )}
          cargandoDetalle={cargandoDetalle}
          dandoDeBaja={dandoDeBaja}
          errorBaja={errorBaja}
          alCerrar={cerrarFichaUnidad}
          alConfirmarBaja={(id, motivo) => void confirmarBajaLogica(id, motivo)}
        />
      )}
    </section>
  );
}
