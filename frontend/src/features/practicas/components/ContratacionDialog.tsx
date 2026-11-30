import { zodResolver } from '@hookform/resolvers/zod'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'
import FormControl from '@mui/material/FormControl'
import FormControlLabel from '@mui/material/FormControlLabel'
import FormHelperText from '@mui/material/FormHelperText'
import FormLabel from '@mui/material/FormLabel'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import Stack from '@mui/material/Stack'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { aplicarErrores, extraerError } from '@/shared/api/errores'
import type { PracticaEmpresaDto, RegistrarContratacionRequest } from '@/shared/api/types'
import { esquemaContratacion, type ContratacionFormulario } from '../schemas/practicas'

interface Props {
  practica: PracticaEmpresaDto | null
  enviar: (datos: RegistrarContratacionRequest) => Promise<unknown>
  onCerrar: () => void
}

/** HU-E09: la empresa indica si contrató al practicante al finalizar. Se puede corregir después. */
export function ContratacionDialog({ practica, ...resto }: Props) {
  return practica ? <Formulario practica={practica} {...resto} /> : null
}

function valorInicial(practica: PracticaEmpresaDto): string {
  if (practica.fueContratado === null) return ''
  return practica.fueContratado ? 'si' : 'no'
}

function Formulario({ practica, enviar, onCerrar }: Omit<Props, 'practica'> & { practica: PracticaEmpresaDto }) {
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const {
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ContratacionFormulario>({
    resolver: zodResolver(esquemaContratacion),
    mode: 'onChange',
    defaultValues: { contratado: valorInicial(practica) },
  })

  const alEnviar = handleSubmit(async (datos) => {
    setErrorGeneral(null)
    try {
      await enviar({ fueContratado: datos.contratado === 'si' })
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
        <DialogTitle>Contratación del practicante</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>
            {practica.estudiante} · {practica.vacante}. Esta respuesta ayuda a medir la empleabilidad de las prácticas.
          </DialogContentText>
          <Stack spacing={2}>
            {errorGeneral && <Alert severity="error">{errorGeneral}</Alert>}
            <FormControl error={Boolean(errors.contratado)}>
              <FormLabel id="contratado-etiqueta">¿Contrató al practicante?</FormLabel>
              <Controller
                control={control}
                name="contratado"
                render={({ field }) => (
                  <RadioGroup {...field} aria-labelledby="contratado-etiqueta">
                    <FormControlLabel value="si" control={<Radio />} label="Sí, lo contratamos" />
                    <FormControlLabel value="no" control={<Radio />} label="No lo contratamos" />
                  </RadioGroup>
                )}
              />
              {errors.contratado && <FormHelperText>{errors.contratado.message}</FormHelperText>}
            </FormControl>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onCerrar} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Guardando…' : 'Guardar'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
