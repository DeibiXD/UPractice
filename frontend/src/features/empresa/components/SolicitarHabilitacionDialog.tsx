import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import FormControl from '@mui/material/FormControl'
import FormHelperText from '@mui/material/FormHelperText'
import InputLabel from '@mui/material/InputLabel'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { aplicarErrores, extraerError } from '@/shared/api/errores'
import type { UniversidadDto } from '@/shared/api/types'
import { useNotificar } from '@/shared/notificaciones/useNotificar'
import { empresaApi } from '../api'
import { esquemaSolicitarHabilitacion, type SolicitarHabilitacionFormulario } from '../schemas/habilitacion.schema'

interface Props {
  abierto: boolean
  universidades: UniversidadDto[]
  onCerrar: () => void
}

export function SolicitarHabilitacionDialog({ abierto, universidades, onCerrar }: Props) {
  const queryClient = useQueryClient()
  const notificar = useNotificar()
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const {
    control,
    handleSubmit,
    setError,
    clearErrors,
    reset,
    formState: { errors, isValid, isSubmitting },
  } = useForm<SolicitarHabilitacionFormulario>({
    resolver: zodResolver(esquemaSolicitarHabilitacion),
    mode: 'onChange',
    defaultValues: { universidadId: '' },
  })
  const solicitud = useMutation({
    mutationFn: empresaApi.solicitarHabilitacion,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['empresa', 'habilitaciones'] })
      notificar.exito('Solicitud de habilitación enviada.')
      reset()
      onCerrar()
    },
  })

  const alEnviar = handleSubmit(async (datos) => {
    clearErrors()
    setErrorGeneral(null)
    try {
      await solicitud.mutateAsync(datos)
    } catch (causa) {
      const error = extraerError(causa)
      aplicarErrores(error, setError)
      if (error.code === 'HABILITACION_EN_CURSO') {
        setErrorGeneral('Ya existe una solicitud pendiente o aprobada para esta universidad. Actualice la lista.')
      } else if (Object.keys(error.campos).length === 0) {
        setErrorGeneral(error.mensaje)
      }
    }
  })

  return (
    <Dialog open={abierto} onClose={solicitud.isPending ? undefined : onCerrar} fullWidth maxWidth="sm">
      <DialogTitle>Solicitar habilitación universitaria</DialogTitle>
      <DialogContent>
        <form id="solicitar-habilitacion-form" onSubmit={alEnviar} noValidate>
          {errorGeneral && <Alert severity="error" sx={{ mt: 1, mb: 2 }}>{errorGeneral}</Alert>}
          <Controller
            name="universidadId"
            control={control}
            render={({ field }) => (
              <FormControl fullWidth sx={{ mt: 1 }} error={Boolean(errors.universidadId)}>
                <InputLabel id="universidad-solicitud-label">Universidad</InputLabel>
                <Select {...field} labelId="universidad-solicitud-label" label="Universidad">
                  {universidades.map((universidad) => (
                    <MenuItem key={universidad.id} value={universidad.id}>
                      {universidad.nombre}
                    </MenuItem>
                  ))}
                </Select>
                <FormHelperText>{errors.universidadId?.message}</FormHelperText>
              </FormControl>
            )}
          />
        </form>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onCerrar} disabled={solicitud.isPending}>Cancelar</Button>
        <Button
          type="submit"
          form="solicitar-habilitacion-form"
          variant="contained"
          disabled={!isValid || isSubmitting || solicitud.isPending}
        >
          {solicitud.isPending ? 'Enviando…' : 'Enviar solicitud'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
