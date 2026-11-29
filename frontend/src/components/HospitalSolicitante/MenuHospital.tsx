'use client';

import '../SeleccionPerfil/SeleccionPerfil.css';

export interface PropsMenuHospital {
  alIrASolicitud: () => void;
  alIrAEstado: () => void;
  alVolver: () => void;
}

/**
 * Menú principal del perfil de Hospital Solicitante.
 */
export function MenuHospital({
  alIrASolicitud,
  alIrAEstado,
  alVolver,
}: PropsMenuHospital) {
  return (
    <section className="seleccion-perfil">
      <p className="seleccion-perfil__subtitulo">
        Selecciona una opción para gestionar requerimientos de sangre:
      </p>

      <div className="seleccion-perfil__opciones">
        <button
          type="button"
          onClick={alIrASolicitud}
          className="seleccion-perfil__opcion"
        >
          <span className="seleccion-perfil__opcion-titulo">
            Ingresar solicitud de sangre
          </span>
          <span className="seleccion-perfil__opcion-descripcion">
            Solicitar unidades indicando cantidad en ml o litros, tipo(s) de
            sangre y banco de origen.
          </span>
        </button>

        <button
          type="button"
          onClick={alIrAEstado}
          className="seleccion-perfil__opcion"
        >
          <span className="seleccion-perfil__opcion-titulo">
            Estado de solicitudes
          </span>
          <span className="seleccion-perfil__opcion-descripcion">
            Consultar las solicitudes registradas con su fecha, banco
            seleccionado, detalle y estado.
          </span>
        </button>
      </div>

      <div className="acciones-formulario" style={{ marginTop: '20px' }}>
        <button
          type="button"
          onClick={alVolver}
          className="boton boton--flex-1 boton--neutro-borde"
        >
          Volver a selección de perfil
        </button>
      </div>
    </section>
  );
}
