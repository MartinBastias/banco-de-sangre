'use client';

import '../SeleccionPerfil/SeleccionPerfil.css';

export interface PropsMenuInventario {
  alIrAInventario: () => void;
  alIrADespachos: () => void;
  alVolver: () => void;
}

/**
 * Menú principal del perfil Personal de inventario con acceso al stock FEFO (H2)
 * y a la gestión de solicitudes de despacho de hospitales (H6).
 */
export function MenuInventario({
  alIrAInventario,
  alIrADespachos,
  alVolver,
}: PropsMenuInventario) {
  return (
    <section className="seleccion-perfil">
      <p className="seleccion-perfil__subtitulo">
        Selecciona una opción para gestionar el inventario y los despachos:
      </p>

      <div className="seleccion-perfil__opciones">
        <button
          type="button"
          onClick={alIrAInventario}
          className="seleccion-perfil__opcion"
        >
          <span className="seleccion-perfil__opcion-titulo">
            Inventario de sangre disponible
          </span>
          <span className="seleccion-perfil__opcion-descripcion">
            Consultar stock disponible por sede, filtrar por tipo, priorizar
            por FEFO y gestionar bajas lógicas.
          </span>
        </button>

        <button
          type="button"
          onClick={alIrADespachos}
          className="seleccion-perfil__opcion"
        >
          <span className="seleccion-perfil__opcion-titulo">
            Solicitudes de despacho de hospitales
          </span>
          <span className="seleccion-perfil__opcion-descripcion">
            Revisar solicitudes recibidas por sede, ajustar recomendaciones FEFO
            y confirmar o rechazar despachos.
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
