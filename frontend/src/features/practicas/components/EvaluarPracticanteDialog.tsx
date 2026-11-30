import { zodResolver } from '@hookform/resolvers/zod'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'
import FormHelperText from '@mui/material/FormHelperText'
import Rating from '@mui/material/Rating'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { aplicarErrores, extraerError } from '@/shared/api/errores'
import type { EvaluarRequest, PracticaEmpresaDto } from '@/shared/api/types'
import { COMENTARIO_MAXIMO, esquemaEvaluar, type EvaluarFormulario } from '../schemas/practicas'

interface Props {
  practica: PracticaEmpresaDto | null
  enviar: (datos: EvaluarRequest) => Promise<unknown>
  onCerrar: () => void
}

/** HU-E08: la empresa evalúa al practicante al cierre (1 a 5 y comentario). Se hace una sola vez. */
export function EvaluarPracticanteDialog({ practica, ...resto }: Props) {
  return practica ? <Formulario practica={practica} {...resto} /> : null
}

function Formulario({ practica, enviar, onCerrar }: Omit<Props, 'practica'> & { practica: PracticaEmpresaDto }) {
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<EvaluarFormulario>({
    resolver: zodResolver(esquemaEvaluar),
    mode: 'onChange',
    defaultValues: { calificacion: null, comentario: '' },
  })
  const comentario = useWatch({ control, name: 'comentario' })

  const alEnviar = handleSubmit(async (datos) => {
    setErrorGeneral(null)
    try {
      await enviar({ calificacion: datos.calificacion ?? 0, comentario: datos.comentario.trim() || null })
      onCerrar()
    } catch (causa) {
      const error = extraerError(causa)
      aplicarErrores(error, setError)
      if (Object.keys(error.campos).length === 0) setErrorGeneral(error.mensaje)
    }
  })

  return (
    <Dialog open onClose={isSubmitting ? undefined : onCerrar} maxWidth="xs" fullWidth>
      <form onSubmit={alEnviar} noValidate>
        <DialogTitle>Evaluar al practicante</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            {practica.estudiante} · {practica.vacante}. La evaluación se registra una sola vez y no se puede cambiar.
          </DialogContentText>
          <Stack spacing={2}>
            {errorGeneral && <Alert severity="error">{errorGeneral}</Alert>}
            <Stack>
              <Typography component="legend" variant="body2" color="text.secondary">
                Desempeño
              </Typography>
              <Controller
                control={control}
                name="calificacion"
                render={({ field }) => (
                  <Rating
                    name="calificacion"
                    value={field.value}
                    onChange={(_, valor) => field.onChange(valor)}
                    size="large"
                  />
                )}
              />
              {errors.calificacion && <FormHelperText error>{errors.calificacion.message}</FormHelperText>}
            </Stack>
            <TextField
              label="Comentario (opcional)"
              multiline
              minRows={3}
              {...register('comentario')}
              error={Boolean(errors.comentario)}
              helperText={errors.comentario?.message ?? `${comentario.length}/${COMENTARIO_MAXIMO}`}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onCerrar} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Guardando…' : 'Guardar evaluación'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
