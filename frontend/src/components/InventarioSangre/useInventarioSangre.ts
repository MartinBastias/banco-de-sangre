'use client';

import { useCallback, useEffect, useState } from 'react';
import { API_URL, SEDES } from '@/lib/constantes';
import {
  construirUrlConsultaInventario,
  type UnidadInventario,
} from './inventarioSangre.utils';

interface RespuestaListaInventario {
  unidades?: UnidadInventario[];
  total?: number;
  error?: string;
}

interface RespuestaDetalleUnidad {
  unidad?: UnidadInventario;
  error?: string;
}

interface RespuestaBajaUnidad {
  mensaje?: string;
  unidad?: UnidadInventario;
  error?: string;
}

/**
 * Hook que gestiona la consulta de inventario por sede (T14),
 * filtro por tipo de sangre (T15), ordenamiento FEFO (T16),
 * conteo dinámico (T17) y ficha con baja lógica (T18).
 */
export function useInventarioSangre() {
  const [sede, setSede] = useState<string>(SEDES[0].codigo);
  const [tipoSangreFiltro, setTipoSangreFiltro] = useState<string>('');
  const [fefoActivo, setFefoActivo] = useState<boolean>(false);

  const [unidades, setUnidades] = useState<UnidadInventario[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [cargando, setCargando] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);

  const [unidadSeleccionada, setUnidadSeleccionada] =
    useState<UnidadInventario | null>(null);
  const [cargandoDetalle, setCargandoDetalle] = useState<boolean>(false);
  const [dandoDeBaja, setDandoDeBaja] = useState<boolean>(false);
  const [errorBaja, setErrorBaja] = useState<string | null>(null);

  const consultarInventario = useCallback(
    async (signal?: AbortSignal) => {
      setCargando(true);
      setError(null);

      try {
        const url = construirUrlConsultaInventario(API_URL, {
          sede,
          tipoSangre: tipoSangreFiltro,
          fefoActivo,
        });
        const respuesta = await fetch(url, { signal });
        const datos = (await respuesta.json()) as RespuestaListaInventario;

        if (!respuesta.ok) {
          throw new Error(
            datos.error || 'No se pudo consultar el inventario de la sede.',
          );
        }

        const lista = datos.unidades ?? [];
        setUnidades(lista);
        setTotal(typeof datos.total === 'number' ? datos.total : lista.length);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        setUnidades([]);
        setTotal(0);
        setError(
          err instanceof Error
            ? err.message
            : 'Error al consultar el inventario de sangre.',
        );
      } finally {
        if (!signal?.aborted) {
          setCargando(false);
        }
      }
    },
    [sede, tipoSangreFiltro, fefoActivo],
  );

  useEffect(() => {
    const controlador = new AbortController();
    void consultarInventario(controlador.signal);
    return () => controlador.abort();
  }, [consultarInventario]);

  const cambiarSede = (nuevaSede: string) => {
    setSede(nuevaSede);
    setMensajeExito(null);
  };

  const cambiarTipoSangreFiltro = (nuevoTipo: string) => {
    setTipoSangreFiltro(nuevoTipo);
    setMensajeExito(null);
  };

  const limpiarFiltroTipoSangre = () => {
    setTipoSangreFiltro('');
    setMensajeExito(null);
  };

  const alternarFefo = () => {
    setFefoActivo((previo) => !previo);
    setMensajeExito(null);
  };

  const abrirFichaUnidad = async (unidad: UnidadInventario) => {
    setUnidadSeleccionada(unidad);
    setErrorBaja(null);
    setCargandoDetalle(true);

    try {
      const respuesta = await fetch(`${API_URL}/api/inventario/${unidad.id}`);
      const datos = (await respuesta.json()) as RespuestaDetalleUnidad;
      if (!respuesta.ok || !datos.unidad) {
        throw new Error(
          datos.error || 'No se pudo cargar la ficha detallada de la unidad.',
        );
      }
      setUnidadSeleccionada(datos.unidad);
    } catch (err) {
      setErrorBaja(
        err instanceof Error
          ? err.message
          : 'Error al sincronizar el detalle de la unidad.',
      );
    } finally {
      setCargandoDetalle(false);
    }
  };

  const cerrarFichaUnidad = () => {
    if (dandoDeBaja) return;
    setUnidadSeleccionada(null);
    setErrorBaja(null);
  };

  const confirmarBajaLogica = async (id: number, motivo: string) => {
    setErrorBaja(null);
    setDandoDeBaja(true);

    try {
      const respuesta = await fetch(`${API_URL}/api/inventario/${id}/baja`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ motivo: motivo.trim() || null }),
      });

      const datos = (await respuesta.json()) as RespuestaBajaUnidad;
      if (!respuesta.ok) {
        throw new Error(
          datos.error || 'No se pudo dar de baja la unidad de sangre.',
        );
      }

      const idBolsa =
        datos.unidad?.idBolsa ?? unidadSeleccionada?.idBolsa ?? `#${id}`;
      setUnidadSeleccionada(null);
      setMensajeExito(
        `Muestra ${idBolsa} dada de baja correctamente. Se actualizó el stock disponible y el conteo de la sede.`,
      );

      await consultarInventario();
    } catch (err) {
      setErrorBaja(
        err instanceof Error
          ? err.message
          : 'Error al ejecutar la baja lógica de la unidad.',
      );
    } finally {
      setDandoDeBaja(false);
    }
  };

  return {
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
    recargar: () => consultarInventario(),
    abrirFichaUnidad,
    cerrarFichaUnidad,
    confirmarBajaLogica,
  };
}
