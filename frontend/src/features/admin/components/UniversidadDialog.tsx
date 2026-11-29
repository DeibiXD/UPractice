import { zodResolver } from '@hookform/resolvers/zod'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { aplicarErrores, extraerError } from '@/shared/api/errores'
import type { GuardarUniversidadRequest, UniversidadAdminDto } from '@/shared/api/types'
import { useNotificar } from '@/shared/notificaciones/useNotificar'
import { universidadesAdminApi } from '../api/universidadesApi'
import { esquemaUniversidad, type UniversidadFormulario } from '../schemas/universidad.schema'

interface Props {
  abierto: boolean
  universidad: UniversidadAdminDto | null
  onCerrar: () => void
}

const VACIO: UniversidadFormulario = { nombre: '', siglas: '', dominioCorreo: '' }

export function UniversidadDialog({ abierto, universidad, onCerrar }: Props) {
  const queryClient = useQueryClient()
  const notificar = useNotificar()
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isValid },
  } = useForm<UniversidadFormulario>({
    resolver: zodResolver(esquemaUniversidad),
    mode: 'onChange',
    defaultValues: VACIO,
    values: abierto
      ? universidad
        ? { nombre: universidad.nombre, siglas: universidad.siglas, dominioCorreo: universidad.dominioCorreo }
        : VACIO
      : VACIO,
  })

  const guardar = useMutation({
    mutationFn: (datos: GuardarUniversidadRequest) =>
      universidad
        ? universidadesAdminApi.actualizar(universidad.id, datos)
        : universidadesAdminApi.crear(datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin', 'universidades'] })
      notificar.exito(universidad ? 'Universidad actualizada.' : 'Universidad creada.')
      onCerrar()
    },
    onError: (causa: unknown) => {
      const error = extraerError(causa)
      aplicarErrores(error, setError)
      if (error.code === 'SIGLAS_EN_USO') {
        notificar.error('Las siglas ya están registradas. Elija otras siglas.')
      } else if (error.code === 'DOMINIO_EN_USO') {
        notificar.error('El dominio de correo ya está registrado. Ingrese otro dominio.')
      } else if (Object.keys(error.campos).length === 0) {
        notificar.error(error.mensaje)
      }
    },
  })

  const errorApi = guardar.error ? extraerError(guardar.error) : null
  const errorGeneral =
    errorApi && Object.keys(errorApi.campos).length === 0
      ? errorApi.code === 'SIGLAS_EN_USO'
        ? 'Las siglas ya están registradas.'
        : errorApi.code === 'DOMINIO_EN_USO'
          ? 'El dominio ya está registrado.'
          : errorApi.mensaje
      : null

  const cerrar = () => {
    if (guardar.isPending) return
    reset(VACIO)
    onCerrar()
  }

  const alEnviar = handleSubmit((datos) => guardar.mutate(datos))

  return (
    <Dialog open={abierto} onClose={cerrar} fullWidth maxWidth="sm">
      <form onSubmit={alEnviar} noValidate>
        <DialogTitle>{universidad ? 'Editar universidad' : 'Nueva universidad'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            {errorGeneral && <Alert severity="error">{errorGeneral}</Alert>}
            <TextField
              label="Nombre"
              fullWidth
              {...register('nombre')}
              error={Boolean(errors.nombre)}
              helperText={errors.nombre?.message}
              slotProps={{ htmlInput: { maxLength: 150 } }}
            />
            <TextField
              label="Siglas"
              fullWidth
              {...register('siglas')}
              error={Boolean(errors.siglas)}
              helperText={errors.siglas?.message}
              slotProps={{ htmlInput: { maxLength: 15 } }}
            />
            <TextField
              label="Dominio de correo"
              placeholder="universidad.edu"
              fullWidth
              {...register('dominioCorreo')}
              error={Boolean(errors.dominioCorreo)}
              helperText={errors.dominioCorreo?.message ?? 'Sin @; se usa para validar correos de estudiantes.'}
              slotProps={{ htmlInput: { maxLength: 100 } }}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={cerrar} disabled={guardar.isPending}>Cancelar</Button>
          <Button type="submit" variant="contained" disabled={!isValid || guardar.isPending}>
            {guardar.isPending ? 'Guardando…' : universidad ? 'Guardar cambios' : 'Crear universidad'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
