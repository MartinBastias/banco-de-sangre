'use client';

import { useCallback, useEffect, useState } from 'react';
import { API_URL } from '@/lib/constantes';
import { useBancosSangre } from '@/lib/useBancosSangre';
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
  const { bancos, cargandoBancos, errorBancos, recargarBancos } =
    useBancosSangre();

  const [sedeManual, setSedeManual] = useState<string>('');
  const [tipoSangreFiltro, setTipoSangreFiltro] = useState<string>('');
  const [fefoActivo, setFefoActivo] = useState<boolean>(false);

  const sede = sedeManual || bancos[0]?.codigo || '';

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

  const ejecutarConsultaInventario = useCallback(
    async (signal?: AbortSignal) => {
      if (!sede) {
        return { unidades: [] as UnidadInventario[], total: 0 };
      }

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
      return {
        unidades: lista,
        total: typeof datos.total === 'number' ? datos.total : lista.length,
      };
    },
    [sede, tipoSangreFiltro, fefoActivo],
  );

  const recargar = useCallback(async () => {
    if (!sede) {
      setUnidades([]);
      setTotal(0);
      setCargando(false);
      return;
    }

    setCargando(true);
    setError(null);
    try {
      const resultado = await ejecutarConsultaInventario();
      setUnidades(resultado.unidades);
      setTotal(resultado.total);
    } catch (err) {
      setUnidades([]);
      setTotal(0);
      setError(
        err instanceof Error
          ? err.message
          : 'Error al consultar el inventario de sangre.',
      );
    } finally {
      setCargando(false);
    }
  }, [sede, ejecutarConsultaInventario]);

  useEffect(() => {
    if (!sede) {
      return;
    }

    const controlador = new AbortController();

    const cargar = async () => {
      try {
        const resultado = await ejecutarConsultaInventario(controlador.signal);
        if (!controlador.signal.aborted) {
          setUnidades(resultado.unidades);
          setTotal(resultado.total);
          setError(null);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        if (!controlador.signal.aborted) {
          setUnidades([]);
          setTotal(0);
          setError(
            err instanceof Error
              ? err.message
              : 'Error al consultar el inventario de sangre.',
          );
        }
      } finally {
        if (!controlador.signal.aborted) {
          setCargando(false);
        }
      }
    };

    void cargar();
    return () => controlador.abort();
  }, [sede, ejecutarConsultaInventario]);

  const cambiarSede = (nuevaSede: string) => {
    setSedeManual(nuevaSede);
    setCargando(true);
    setMensajeExito(null);
  };

  const cambiarTipoSangreFiltro = (nuevoTipo: string) => {
    setTipoSangreFiltro(nuevoTipo);
    setCargando(true);
    setMensajeExito(null);
  };

  const limpiarFiltroTipoSangre = () => {
    setTipoSangreFiltro('');
    setCargando(true);
    setMensajeExito(null);
  };

  const alternarFefo = () => {
    setFefoActivo((previo) => !previo);
    setCargando(true);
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

      await recargar();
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
    bancos,
    cargandoBancos,
    errorBancos,
    recargarBancos,
    sede,
    tipoSangreFiltro,
    fefoActivo,
    unidades: sede ? unidades : [],
    total: sede ? total : 0,
    cargando: Boolean(sede) && cargando,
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
  };
}
