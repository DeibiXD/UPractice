import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Container from '@mui/material/Container'
import FormControl from '@mui/material/FormControl'
import FormHelperText from '@mui/material/FormHelperText'
import InputLabel from '@mui/material/InputLabel'
import Link from '@mui/material/Link'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Select from '@mui/material/Select'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Link as RouterLink, Navigate, useNavigate } from 'react-router-dom'
import { aplicarErrores, extraerError } from '@/shared/api/errores'
import type { RegistroEmpresaRequest } from '@/shared/api/types'
import { authApi } from '@/shared/auth/authApi'
import { rutaInicio } from '@/shared/auth/rutaInicio'
import { useAuth } from '@/shared/auth/useAuth'
import { esquemaRegistroEmpresa, type RegistroEmpresaFormulario } from '../schemas/registroEmpresa.schema'

export function RegistroEmpresaPage() {
  const { usuario, registrarEmpresa } = useAuth()
  const navigate = useNavigate()
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const universidades = useQuery({
    queryKey: ['catalogos', 'universidades'],
    queryFn: authApi.universidades,
  })
  const registro = useMutation({ mutationFn: registrarEmpresa })
  const {
    register,
    handleSubmit,
    control,
    setError,
    clearErrors,
    formState: { errors, isValid, isSubmitting },
  } = useForm<RegistroEmpresaFormulario>({
    resolver: zodResolver(esquemaRegistroEmpresa),
    mode: 'onChange',
    defaultValues: {
      nombreComercial: '',
      razonSocial: '',
      rtn: '',
      sector: '',
      sitioWeb: '',
      universidadesIds: [],
      admin: {
        nombre1: '',
        nombre2: '',
        apellido1: '',
        apellido2: '',
        correo: '',
        password: '',
        confirmarPassword: '',
      },
    },
  })

  if (usuario) return <Navigate to={rutaInicio(usuario.rol)} replace />

  const alEnviar = handleSubmit(async (datos) => {
    clearErrors()
    setErrorGeneral(null)
    const solicitud: RegistroEmpresaRequest = {
      ...datos,
      sitioWeb: datos.sitioWeb.trim() || undefined,
      admin: {
        ...datos.admin,
        nombre2: datos.admin.nombre2 || null,
        apellido2: datos.admin.apellido2 || null,
      },
    }
    try {
      const actual = await registro.mutateAsync(solicitud)
      navigate(rutaInicio(actual.rol), { replace: true })
    } catch (causa) {
      const error = extraerError(causa)
      aplicarErrores(error, setError)
      if (error.code === 'RTN_EN_USO') {
        setErrorGeneral('Este RTN ya está registrado. Verifique el número o contacte a soporte.')
      } else if (error.code === 'CORREO_EN_USO') {
        setErrorGeneral('Este correo ya está registrado. Inicie sesión o use otro correo.')
      } else if (Object.keys(error.campos).length === 0) {
        setErrorGeneral(error.mensaje)
      }
    }
  })

  const campoAdmin = (
    nombre: keyof RegistroEmpresaFormulario['admin'],
    etiqueta: string,
    tipo = 'text',
  ) => (
    <TextField
      label={etiqueta}
      type={tipo}
      fullWidth
      {...register(`admin.${nombre}`)}
      error={Boolean(errors.admin?.[nombre])}
      helperText={errors.admin?.[nombre]?.message}
    />
  )

  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <Paper sx={{ p: { xs: 3, sm: 4 } }} elevation={3}>
        <Stack component="form" spacing={2.5} onSubmit={alEnviar} noValidate>
          <Typography variant="h5" component="h1">
            Registro de Empresa
          </Typography>
          <Typography color="text.secondary">
            Registre la empresa, su cuenta administradora y las universidades a las que desea solicitar habilitación.
          </Typography>

          {errorGeneral && <Alert severity="error">{errorGeneral}</Alert>}
          {universidades.isError && (
            <Alert severity="error">
              No fue posible cargar las universidades activas. Vuelva a intentar cargar la página.
            </Alert>
          )}

          <Typography variant="h6">Datos de la empresa</Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="Nombre comercial"
              fullWidth
              {...register('nombreComercial')}
              error={Boolean(errors.nombreComercial)}
              helperText={errors.nombreComercial?.message}
            />
            <TextField
              label="Razón social"
              fullWidth
              {...register('razonSocial')}
              error={Boolean(errors.razonSocial)}
              helperText={errors.razonSocial?.message}
            />
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="RTN (14 dígitos)"
              slotProps={{ htmlInput: { maxLength: 14, inputMode: 'numeric' } }}
              fullWidth
              {...register('rtn')}
              error={Boolean(errors.rtn)}
              helperText={errors.rtn?.message}
            />
            <TextField
              label="Sector"
              fullWidth
              {...register('sector')}
              error={Boolean(errors.sector)}
              helperText={errors.sector?.message}
            />
          </Stack>
          <TextField
            label="Sitio web (opcional)"
            placeholder="https://ejemplo.com"
            fullWidth
            {...register('sitioWeb')}
            error={Boolean(errors.sitioWeb)}
            helperText={errors.sitioWeb?.message}
          />
          <Controller
            name="universidadesIds"
            control={control}
            render={({ field }) => (
              <FormControl fullWidth error={Boolean(errors.universidadesIds)}>
                <InputLabel id="universidades-label">Universidades para solicitar habilitación</InputLabel>
                <Select
                  {...field}
                  labelId="universidades-label"
                  label="Universidades para solicitar habilitación"
                  multiple
                  disabled={universidades.isPending || !universidades.data?.length}
                  renderValue={(seleccionadas) =>
                    universidades.data
                      ?.filter((universidad) => seleccionadas.includes(universidad.id))
                      .map((universidad) => universidad.nombre)
                      .join(', ') ?? ''
                  }
                >
                  {universidades.data?.map((universidad) => (
                    <MenuItem key={universidad.id} value={universidad.id}>
                      <Checkbox checked={field.value.includes(universidad.id)} />
                      {universidad.nombre}
                    </MenuItem>
                  ))}
                </Select>
                <FormHelperText>
                  {errors.universidadesIds?.message ??
                    (universidades.data?.length ? 'Seleccione al menos una universidad.' : 'No hay universidades activas disponibles.')}
                </FormHelperText>
              </FormControl>
            )}
          />

          <Typography variant="h6">Datos del administrador</Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            {campoAdmin('nombre1', 'Primer nombre')}
            {campoAdmin('nombre2', 'Segundo nombre (opcional)')}
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            {campoAdmin('apellido1', 'Primer apellido')}
            {campoAdmin('apellido2', 'Segundo apellido (opcional)')}
          </Stack>
          {campoAdmin('correo', 'Correo', 'email')}
          {campoAdmin('password', 'Contraseña', 'password')}
          {campoAdmin('confirmarPassword', 'Confirmar contraseña', 'password')}

          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={!isValid || isSubmitting || registro.isPending || !universidades.data?.length}
          >
            {isSubmitting || registro.isPending ? 'Registrando…' : 'Registrar empresa'}
          </Button>
          <Typography sx={{ textAlign: 'center' }}>
            ¿Ya tiene cuenta?{' '}
            <Link component={RouterLink} to="/login" underline="hover">
              Iniciar sesión
            </Link>
          </Typography>
        </Stack>
      </Paper>
    </Container>
  )
}
