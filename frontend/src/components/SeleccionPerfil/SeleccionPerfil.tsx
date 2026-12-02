'use client';

import './SeleccionPerfil.css';

export interface PropsSeleccionPerfil {
  alSeleccionarEnfermero: () => void;
  alSeleccionarDonante: () => void;
  alSeleccionarInventario: () => void;
  alSeleccionarHospital: () => void;
  mensajeAviso?: string | null;
}

/**
 * Pantalla inicial para seleccionar el perfil de acceso (Enfermero, Donante, Personal de inventario o Hospital Solicitante).
 */
export function SeleccionPerfil({
  alSeleccionarEnfermero,
  alSeleccionarDonante,
  alSeleccionarInventario,
  alSeleccionarHospital,
  mensajeAviso = null,
}: PropsSeleccionPerfil) {
  return (
    <section className="seleccion-perfil">
      <p className="seleccion-perfil__subtitulo">
        Selecciona tu perfil para continuar:
      </p>

      {mensajeAviso && (
        <div className="alerta-aviso" role="alert">
          {mensajeAviso}
        </div>
      )}

      <div className="seleccion-perfil__opciones">
        <button
          type="button"
          onClick={alSeleccionarEnfermero}
          className="seleccion-perfil__opcion"
        >
          <span className="seleccion-perfil__opcion-titulo">Enfermero</span>
          <span className="seleccion-perfil__opcion-descripcion">
            Registrar un donante en el sistema mediante su RUT.
          </span>
        </button>

        <button
          type="button"
          onClick={alSeleccionarDonante}
          className="seleccion-perfil__opcion"
        >
          <span className="seleccion-perfil__opcion-titulo">Donante</span>
          <span className="seleccion-perfil__opcion-descripcion">
            Ingresar con tu RUT para agendar o gestionar tu cita.
          </span>
        </button>

        <button
          type="button"
          onClick={alSeleccionarInventario}
          className="seleccion-perfil__opcion"
        >
          <span className="seleccion-perfil__opcion-titulo">
            Personal de inventario
          </span>
          <span className="seleccion-perfil__opcion-descripcion">
            Consultar stock FEFO, gestionar bajas lógicas y resolver
            solicitudes de despacho de hospitales.
          </span>
        </button>

        <button
          type="button"
          onClick={alSeleccionarHospital}
          className="seleccion-perfil__opcion"
        >
          <span className="seleccion-perfil__opcion-titulo">
            Hospital Solicitante
          </span>
          <span className="seleccion-perfil__opcion-descripcion">
            Ingresar requerimientos de unidades de sangre y consultar el estado
            de tus solicitudes.
          </span>
        </button>
      </div>
    </section>
  );
}
