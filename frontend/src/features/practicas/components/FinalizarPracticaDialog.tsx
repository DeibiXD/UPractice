import { zodResolver } from '@hookform/resolvers/zod'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { aplicarErrores, extraerError } from '@/shared/api/errores'
import type { FinalizarPracticaRequest, PracticaEmpresaDto } from '@/shared/api/types'
import { hoyHonduras } from '@/shared/lib/fechas'
import { esquemaFinalizarPractica, type FinalizarPracticaFormulario } from '../schemas/practicas'

interface Props {
  practica: PracticaEmpresaDto | null
  enviar: (datos: FinalizarPracticaRequest) => Promise<unknown>
  onCerrar: () => void
}

/** HU-07: la empresa cierra la práctica con la fecha de fin y las horas completadas. */
export function FinalizarPracticaDialog({ practica, ...resto }: Props) {
  // El formulario se monta solo con el diálogo abierto: así se reinicia en cada apertura.
  return practica ? <Formulario practica={practica} {...resto} /> : null
}

function Formulario({ practica, enviar, onCerrar }: Omit<Props, 'practica'> & { practica: PracticaEmpresaDto }) {
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FinalizarPracticaFormulario>({
    resolver: zodResolver(esquemaFinalizarPractica),
    mode: 'onChange',
    defaultValues: { fechaFin: '', horasCompletadas: '' },
  })

  const alEnviar = handleSubmit(async (datos) => {
    setErrorGeneral(null)
    try {
      await enviar({ fechaFin: datos.fechaFin, horasCompletadas: Number(datos.horasCompletadas) })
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
        <DialogTitle>Finalizar práctica</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            {practica.estudiante} · {practica.vacante}. Después de cerrarla podrá evaluar al practicante.
          </DialogContentText>
          <Stack spacing={2}>
            {errorGeneral && <Alert severity="error">{errorGeneral}</Alert>}
            <TextField
              label="Fecha de cierre"
              type="date"
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: practica.fechaInicio, max: hoyHonduras() } }}
              {...register('fechaFin')}
              error={Boolean(errors.fechaFin)}
              helperText={errors.fechaFin?.message}
            />
            <TextField
              label="Horas completadas"
              inputMode="numeric"
              {...register('horasCompletadas')}
              error={Boolean(errors.horasCompletadas)}
              helperText={errors.horasCompletadas?.message ?? 'De 1 a 2000.'}
            />
            <Alert severity="info">Una práctica cerrada no se puede reabrir.</Alert>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onCerrar} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Guardando…' : 'Finalizar práctica'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
