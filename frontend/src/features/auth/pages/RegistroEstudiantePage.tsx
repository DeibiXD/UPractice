import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Container from '@mui/material/Container'
import Link from '@mui/material/Link'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link as RouterLink, Navigate, useNavigate } from 'react-router-dom'
import { aplicarErrores, extraerError } from '@/shared/api/errores'
import { rutaInicio } from '@/shared/auth/rutaInicio'
import { useAuth } from '@/shared/auth/useAuth'
import { authApi } from '@/shared/auth/authApi'
import { esquemaRegistroEstudiante, type RegistroEstudianteFormulario } from '../schemas/auth'

const MENSAJE_CORREO_NO_INSTITUCIONAL =
  'El correo debe pertenecer al dominio de una universidad activa.'
const MENSAJE_CORREO_EN_USO = 'Este correo ya está registrado. Inicie sesión o use otro correo.'

export function RegistroEstudiantePage() {
  const { usuario, registrarEstudiante } = useAuth()
  const navigate = useNavigate()
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const universidades = useQuery({
    queryKey: ['catalogos', 'universidades'],
    queryFn: authApi.universidades,
  })
  const registro = useMutation({ mutationFn: registrarEstudiante })

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isValid, isSubmitting },
  } = useForm<RegistroEstudianteFormulario>({
    resolver: zodResolver(esquemaRegistroEstudiante),
    mode: 'onChange',
    defaultValues: {
      nombre1: '',
      nombre2: '',
      apellido1: '',
      apellido2: '',
      correo: '',
      password: '',
      confirmarPassword: '',
    },
  })

  if (usuario) return <Navigate to={rutaInicio(usuario.rol)} replace />

  const alEnviar = handleSubmit(async (datos) => {
    clearErrors()
    setErrorGeneral(null)
    try {
      const actual = await registro.mutateAsync({
        ...datos,
        nombre2: datos.nombre2 || null,
        apellido2: datos.apellido2 || null,
      })
      navigate(rutaInicio(actual.rol), { replace: true })
    } catch (causa) {
      const error = extraerError(causa)
      aplicarErrores(error, setError)
      if (error.code === 'CORREO_NO_INSTITUCIONAL') {
        setErrorGeneral(MENSAJE_CORREO_NO_INSTITUCIONAL)
      } else if (error.code === 'CORREO_EN_USO') {
        setErrorGeneral(MENSAJE_CORREO_EN_USO)
      } else if (Object.keys(error.campos).length === 0) {
        setErrorGeneral(error.mensaje)
      }
    }
  })

  const campo = (nombre: keyof RegistroEstudianteFormulario, etiqueta: string, tipo = 'text') => (
    <TextField
      label={etiqueta}
      type={tipo}
      fullWidth
      {...register(nombre)}
      error={Boolean(errors[nombre])}
      helperText={errors[nombre]?.message}
    />
  )

  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <Paper sx={{ p: { xs: 3, sm: 4 } }} elevation={3}>
        <Stack component="form" spacing={2.5} onSubmit={alEnviar} noValidate>
          <Typography variant="h5" component="h1">
            Registro de Estudiante
          </Typography>
          <Typography color="text.secondary">
            Use su correo institucional. La universidad se asignará automáticamente según el dominio.
          </Typography>

          {errorGeneral && <Alert severity="error">{errorGeneral}</Alert>}
          {universidades.isError && (
            <Alert severity="warning">
              No fue posible cargar los dominios admitidos. Puede intentar registrarse de todas formas.
            </Alert>
          )}
          {universidades.data && universidades.data.length > 0 && (
            <Stack spacing={1}>
              <Typography variant="body2" color="text.secondary">
                Dominios institucionales admitidos:
              </Typography>
              <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
                {universidades.data.map((universidad) => (
                  <Chip
                    key={universidad.id}
                    size="small"
                    label={`@${universidad.dominioCorreo}`}
                    title={`${universidad.siglas} · ${universidad.nombre}`}
                  />
                ))}
              </Stack>
            </Stack>
          )}

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            {campo('nombre1', 'Primer nombre')}
            {campo('nombre2', 'Segundo nombre (opcional)')}
          </Stack>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            {campo('apellido1', 'Primer apellido')}
            {campo('apellido2', 'Segundo apellido (opcional)')}
          </Stack>
          {campo('correo', 'Correo institucional', 'email')}
          {campo('password', 'Contraseña', 'password')}
          {campo('confirmarPassword', 'Confirmar contraseña', 'password')}

          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={!isValid || isSubmitting || registro.isPending}
          >
            {isSubmitting || registro.isPending ? 'Registrando…' : 'Crear cuenta'}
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
