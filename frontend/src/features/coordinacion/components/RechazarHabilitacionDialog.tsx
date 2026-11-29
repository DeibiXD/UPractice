import { zodResolver } from '@hookform/resolvers/zod'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'
import TextField from '@mui/material/TextField'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { aplicarErrores, extraerError } from '@/shared/api/errores'
import type { HabilitacionCoordinacionDto } from '@/shared/api/types'
import { habilitacionesApi } from '../api'
import {
  esquemaRechazoHabilitacion,
  type RechazoHabilitacionFormulario,
} from '../schemas/habilitacion'

interface Props {
  solicitud: HabilitacionCoordinacionDto | null
  onCerrar: () => void
  onRechazada: () => void
}

export function RechazarHabilitacionDialog({
  solicitud,
  onCerrar,
  onRechazada,
}: Props) {
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [longitud, setLongitud] = useState(0)
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isValid, isSubmitting },
  } = useForm<RechazoHabilitacionFormulario>({
    resolver: zodResolver(esquemaRechazoHabilitacion),
    mode: 'onChange',
    defaultValues: { motivoRechazo: '' },
  })
  const registroMotivo = register('motivoRechazo')

  const cerrar = () => {
    if (isSubmitting) return
    reset()
    setLongitud(0)
    setErrorGeneral(null)
    onCerrar()
  }

  const enviar = handleSubmit(async (datos) => {
    if (!solicitud) return
    setErrorGeneral(null)
    try {
      await habilitacionesApi.resolver(solicitud.id, {
        estado: 'Rechazada',
        motivoRechazo: datos.motivoRechazo,
      })
      reset()
      setLongitud(0)
      onRechazada()
    } catch (causa) {
      const error = extraerError(causa)
      aplicarErrores(error, setError)
      if (Object.keys(error.campos).length === 0) setErrorGeneral(error.mensaje)
    }
  })

  return (
    <Dialog open={solicitud !== null} onClose={cerrar} fullWidth maxWidth="sm">
      <form onSubmit={enviar} noValidate>
        <DialogTitle>Rechazar solicitud</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            Indique por qué se rechaza la solicitud de <strong>{solicitud?.nombreComercial}</strong>.
          </DialogContentText>
          {errorGeneral && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {errorGeneral}
            </Alert>
          )}
          <TextField
            label="Motivo del rechazo"
            multiline
            minRows={4}
            fullWidth
            autoFocus
            {...registroMotivo}
            onChange={(evento) => {
              void registroMotivo.onChange(evento)
              setLongitud(evento.target.value.trim().length)
            }}
            error={Boolean(errors.motivoRechazo)}
            helperText={errors.motivoRechazo?.message ?? `${longitud}/500 caracteres`}
            slotProps={{ htmlInput: { maxLength: 500 } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={cerrar} disabled={isSubmitting}>Cancelar</Button>
          <Button type="submit" color="error" variant="contained" disabled={!isValid || isSubmitting}>
            {isSubmitting ? 'Rechazando…' : 'Rechazar'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
