'use client';

import { API_URL, type BancoSangreCatalogo } from './constantes';
import { useConsultaLista } from './useConsultaLista';

export async function consultarBancosSangre(): Promise<BancoSangreCatalogo[]> {
  const respuesta = await fetch(`${API_URL}/api/bancos`);
  const datos = (await respuesta.json()) as {
    bancos?: BancoSangreCatalogo[];
    error?: string;
  };

  if (!respuesta.ok) {
    throw new Error(
      datos.error || 'No se pudo cargar el catálogo de bancos de sangre.',
    );
  }

  return datos.bancos ?? [];
}

/**
 * Hook compartido para consultar el catálogo único de bancos/sedes de sangre desde el backend.
 */
export function useBancosSangre() {
  const {
    items: bancos,
    cargando: cargandoBancos,
    error: errorBancos,
    actualizar: recargarBancos,
  } = useConsultaLista<BancoSangreCatalogo>(
    consultarBancosSangre,
    'Error al consultar el catálogo de bancos de sangre.',
  );

  return {
    bancos,
    cargandoBancos,
    errorBancos,
    recargarBancos,
  };
}
