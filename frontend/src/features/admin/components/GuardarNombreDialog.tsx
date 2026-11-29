import { zodResolver } from '@hookform/resolvers/zod'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { aplicarErrores, extraerError } from '@/shared/api/errores'
import { useNotificar } from '@/shared/notificaciones/useNotificar'
import { crearEsquemaNombreAdmin, type NombreAdminFormulario } from '../schemas/nombreAdmin.schema'

interface Props {
  abierto: boolean
  entidad: 'facultad' | 'carrera' | 'habilidad'
  nombreInicial: string
  nombresOcupados?: string[]
  onCerrar: () => void
  onGuardar: (nombre: string) => Promise<void>
}

const normalizarNombre = (nombre: string) => nombre.trim().replace(/\s+/g, ' ').toLowerCase()

export function GuardarNombreDialog({
  abierto,
  entidad,
  nombreInicial,
  nombresOcupados = [],
  onCerrar,
  onGuardar,
}: Props) {
  const notificar = useNotificar()
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const esquema = useMemo(() => crearEsquemaNombreAdmin(entidad), [entidad])
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isValid, isSubmitting },
  } = useForm<NombreAdminFormulario>({
    resolver: zodResolver(esquema),
    mode: 'onChange',
    values: { nombre: abierto ? nombreInicial : '' },
  })

  const cerrar = () => {
    if (isSubmitting) return
    reset({ nombre: '' })
    setErrorGeneral(null)
    onCerrar()
  }

  const alEnviar = handleSubmit(async ({ nombre }) => {
    setErrorGeneral(null)
    const nombreNormalizado = nombre.trim().replace(/\s+/g, ' ')
    if (nombresOcupados.some((existente) => normalizarNombre(existente) === normalizarNombre(nombreNormalizado))) {
      const mensaje = `Ya existe una ${entidad} con ese nombre.`
      setError('nombre', { type: 'validate', message: mensaje })
      notificar.error(mensaje)
      return
    }

    try {
      await onGuardar(nombreNormalizado)
      notificar.exito(`${entidad[0].toUpperCase()}${entidad.slice(1)} ${nombreInicial ? 'actualizada' : 'creada'}.`)
      reset({ nombre: '' })
      onCerrar()
    } catch (causa: unknown) {
      const error = extraerError(causa)
      aplicarErrores(error, setError)
      if (error.code?.endsWith('_NOMBRE_EN_USO')) {
        const mensaje = `Ya existe una ${entidad} con ese nombre.`
        setError('nombre', { type: 'server', message: mensaje })
        notificar.error(mensaje)
      } else if (Object.keys(error.campos).length === 0) {
        setErrorGeneral(error.mensaje)
        notificar.error(error.mensaje)
      }
    }
  })

  return (
    <Dialog open={abierto} onClose={cerrar} fullWidth maxWidth="sm">
      <form onSubmit={alEnviar} noValidate>
        <DialogTitle>{nombreInicial ? `Editar ${entidad}` : `Nueva ${entidad}`}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            {errorGeneral && <Alert severity="error">{errorGeneral}</Alert>}
            <TextField
              label="Nombre"
              fullWidth
              autoFocus
              {...register('nombre')}
              error={Boolean(errors.nombre)}
              helperText={errors.nombre?.message}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={cerrar} disabled={isSubmitting}>Cancelar</Button>
          <Button type="submit" variant="contained" disabled={!isValid || isSubmitting}>
            {isSubmitting ? 'Guardando…' : nombreInicial ? 'Guardar cambios' : 'Crear'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
