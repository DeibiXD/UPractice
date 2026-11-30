import type { EstadoPractica } from '@/shared/api/types'

export const ETIQUETA_ESTADO_PRACTICA: Record<EstadoPractica, string> = {
  EnCurso: 'En curso',
  Finalizada: 'Finalizada',
  Abandonada: 'Abandonada',
}

export const ESTADOS_PRACTICA: EstadoPractica[] = ['EnCurso', 'Finalizada', 'Abandonada']
