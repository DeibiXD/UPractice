import type { CambiarEstadoVacanteRequest, EstadoVacante } from '@/shared/api/types'

export type DestinoVacante = CambiarEstadoVacanteRequest['nuevoEstado']

export interface AccionVacante {
  destino: DestinoVacante
  etiqueta: string
  /** Cerrar no se puede deshacer: pide confirmación y se pinta en rojo. */
  definitiva: boolean
}

/**
 * Espejo de TransicionesVacante (backend, §3.6): Borrador → Publicada; Publicada ↔ Pausada;
 * Publicada/Pausada → Cerrada. Cerrada es final. El backend responde 422 TRANSICION_INVALIDA ante cualquier otra.
 */
export function accionesVacante(estado: EstadoVacante): AccionVacante[] {
  switch (estado) {
    case 'Borrador':
      return [{ destino: 'Publicada', etiqueta: 'Publicar', definitiva: false }]
    case 'Publicada':
      return [
        { destino: 'Pausada', etiqueta: 'Pausar', definitiva: false },
        { destino: 'Cerrada', etiqueta: 'Cerrar', definitiva: true },
      ]
    case 'Pausada':
      return [
        { destino: 'Publicada', etiqueta: 'Reanudar', definitiva: false },
        { destino: 'Cerrada', etiqueta: 'Cerrar', definitiva: true },
      ]
    default:
      return []
  }
}

/** Solo se edita en Borrador o Pausada (HU-E04). */
export const sePuedeEditar = (estado: EstadoVacante) => estado === 'Borrador' || estado === 'Pausada'

export const ESTADOS_VACANTE: EstadoVacante[] = ['Borrador', 'Publicada', 'Pausada', 'Cerrada']
