import Rating from '@mui/material/Rating'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { ReputacionDto } from '@/shared/api/types'
import { formatearPromedio, textoEvaluaciones } from '@/shared/lib/formatos'

/** Estrellas de solo lectura con el promedio y la cantidad de evaluaciones. */
export function Calificacion({ promedio, totalEvaluaciones }: { promedio: number; totalEvaluaciones: number }) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      <Rating value={promedio} precision={0.1} readOnly size="small" aria-label={`${formatearPromedio(promedio)} de 5`} />
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        {formatearPromedio(promedio)}
      </Typography>
      <Typography variant="body2" color="text.secondary">
        ({textoEvaluaciones(totalEvaluaciones)})
      </Typography>
    </Stack>
  )
}

/** Reputación de una empresa (HU-10). Sin evaluaciones, lo dice en vez de mostrar cero estrellas. */
export function ReputacionEmpresa({ reputacion }: { reputacion: ReputacionDto }) {
  if (reputacion.promedio === null || reputacion.totalEvaluaciones === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        Sin evaluaciones de practicantes todavía
      </Typography>
    )
  }
  return <Calificacion promedio={reputacion.promedio} totalEvaluaciones={reputacion.totalEvaluaciones} />
}
