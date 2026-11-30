import Chip from '@mui/material/Chip'
import type { EstadoPractica } from '@/shared/api/types'
import { ETIQUETA_ESTADO_PRACTICA } from '../estados'

const COLOR: Record<EstadoPractica, 'info' | 'success' | 'default'> = {
  EnCurso: 'info',
  Finalizada: 'success',
  Abandonada: 'default',
}

export function EstadoPracticaChip({ estado }: { estado: EstadoPractica }) {
  return <Chip size="small" color={COLOR[estado]} label={ETIQUETA_ESTADO_PRACTICA[estado]} />
}
