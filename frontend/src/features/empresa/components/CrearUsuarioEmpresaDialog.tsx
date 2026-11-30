import { zodResolver } from '@hookform/resolvers/zod'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { aplicarErrores, extraerError } from '@/shared/api/errores'
import type { CuentaCreadaDto } from '@/shared/api/types'
import { empresaApi } from '../api'
import { esquemaCrearUsuarioEmpresa, type CrearUsuarioEmpresaFormulario } from '../schemas/usuario.schema'

interface Props {
  abierto: boolean
  onCerrar: () => void
  onCreado: (cuenta: CuentaCreadaDto) => void
}

const VACIO: CrearUsuarioEmpresaFormulario = {
  nombre1: '',
  nombre2: '',
  apellido1: '',
  apellido2: '',
  correo: '',
  rol: 'Reclutador',
}

/** HU-E02: nuevo usuario de la empresa. La empresa sale del token, no del formulario. */
export function CrearUsuarioEmpresaDialog({ abierto, onCerrar, onCreado }: Props) {
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isValid, isSubmitting },
  } = useForm<CrearUsuarioEmpresaFormulario>({
    resolver: zodResolver(esquemaCrearUsuarioEmpresa),
    mode: 'onChange',
    defaultValues: VACIO,
  })

  const cerrar = () => {
    if (isSubmitting) return
    reset(VACIO)
    setErrorGeneral(null)
    onCerrar()
  }

  const alEnviar = handleSubmit(async (datos) => {
    setErrorGeneral(null)
    try {
      const cuenta = await empresaApi.crearUsuario({
        ...datos,
        nombre2: datos.nombre2 || null,
        apellido2: datos.apellido2 || null,
      })
      reset(VACIO)
      onCreado(cuenta)
    } catch (causa) {
      const error = extraerError(causa)
      aplicarErrores(error, setError)
      if (Object.keys(error.campos).length === 0) setErrorGeneral(error.mensaje)
    }
  })

  const campo = (nombre: Exclude<keyof CrearUsuarioEmpresaFormulario, 'rol'>, etiqueta: string) => (
    <TextField label={etiqueta} {...register(nombre)} error={Boolean(errors[nombre])} helperText={errors[nombre]?.message} />
  )

  return (
    <Dialog open={abierto} onClose={cerrar} fullWidth maxWidth="sm">
      <form onSubmit={alEnviar} noValidate>
        <DialogTitle>Nuevo usuario</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            {errorGeneral && <Alert severity="error">{errorGeneral}</Alert>}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              {campo('nombre1', 'Primer nombre')}
              {campo('nombre2', 'Segundo nombre (opcional)')}
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              {campo('apellido1', 'Primer apellido')}
              {campo('apellido2', 'Segundo apellido (opcional)')}
            </Stack>
            {campo('correo', 'Correo')}
            <Controller
              name="rol"
              control={control}
              render={({ field }) => (
                <TextField
                  select
                  label="Rol"
                  {...field}
                  error={Boolean(errors.rol)}
                  helperText={errors.rol?.message ?? 'El administrador también gestiona usuarios y habilitaciones.'}
                >
                  <MenuItem value="Reclutador">Reclutador</MenuItem>
                  <MenuItem value="AdminEmpresa">Administrador de la empresa</MenuItem>
                </TextField>
              )}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={cerrar} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={!isValid || isSubmitting}>
            {isSubmitting ? 'Creando…' : 'Crear usuario'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
