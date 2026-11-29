'use client';

import { useState } from 'react';
import { API_URL } from '@/lib/constantes';
import { useBancosSangre } from '@/lib/useBancosSangre';
import {
  type SolicitudSangreDTO,
  type UnidadSolicitud,
  convertirCantidadAMl,
  obtenerBancosAlternativos,
  validarFormularioSolicitud,
} from './solicitudSangre.utils';

/**
 * Hook que administra el formulario de solicitud de unidades de sangre,
 * la selección de bancos alternativos y el modal de confirmación.
 */
export function useSolicitudSangre() {
  const { bancos, cargandoBancos, errorBancos, recargarBancos } =
    useBancosSangre();

  const [hospitalSolicitante, setHospitalSolicitante] = useState('');
  const [bancoCodigoManual, setBancoCodigoManual] = useState<string>('');
  const [tiposSangre, setTiposSangre] = useState<string[]>([]);
  const [cantidad, setCantidad] = useState('');
  const [unidad, setUnidad] = useState<UnidadSolicitud>('ml');
  const [observaciones, setObservaciones] = useState('');
  const [mostrarBancosAlternativos, setMostrarBancosAlternativos] =
    useState(false);

  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [solicitudConfirmada, setSolicitudConfirmada] =
    useState<SolicitudSangreDTO | null>(null);

  const bancoCodigo = bancoCodigoManual || bancos[0]?.codigo || '';
  const bancosAlternativos = obtenerBancosAlternativos(bancos, bancoCodigo);
  const bancoSeleccionado =
    bancos.find((banco) => banco.codigo === bancoCodigo) ?? null;

  const cantidadMlEquivalente = convertirCantidadAMl(cantidad, unidad);

  const alternarTipoSangre = (tipo: string) => {
    setError(null);
    setTiposSangre((previos) =>
      previos.includes(tipo)
        ? previos.filter((item) => item !== tipo)
        : [...previos, tipo],
    );
  };

  const seleccionarBanco = (codigo: string) => {
    setBancoCodigoManual(codigo);
    setError(null);
  };

  const manejarEnviarSolicitud = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const errorValidacion = validarFormularioSolicitud({
      hospitalSolicitante,
      bancoCodigo,
      tiposSangre,
      cantidad,
      unidad,
      observaciones,
    });

    if (errorValidacion) {
      setError(errorValidacion);
      return;
    }

    const numeroCantidad = Number(cantidad.trim().replace(',', '.'));
    setEnviando(true);

    try {
      const respuesta = await fetch(`${API_URL}/api/solicitudes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hospitalSolicitante: hospitalSolicitante.trim(),
          bancoCodigo,
          tiposSangre,
          cantidad: numeroCantidad,
          unidad,
          observaciones: observaciones.trim() || null,
        }),
      });

      const datos = (await respuesta.json()) as {
        mensaje?: string;
        solicitud?: SolicitudSangreDTO;
        error?: string;
      };

      if (!respuesta.ok || !datos.solicitud) {
        throw new Error(
          datos.error || 'No se pudo registrar la solicitud de sangre.',
        );
      }

      setSolicitudConfirmada(datos.solicitud);
      setTiposSangre([]);
      setCantidad('');
      setObservaciones('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Error al registrar la solicitud de sangre.',
      );
    } finally {
      setEnviando(false);
    }
  };

  return {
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
  };
}
