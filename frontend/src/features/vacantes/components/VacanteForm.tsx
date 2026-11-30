import { zodResolver } from '@hookform/resolvers/zod'
import Alert from '@mui/material/Alert'
import Autocomplete from '@mui/material/Autocomplete'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import FormControlLabel from '@mui/material/FormControlLabel'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Switch from '@mui/material/Switch'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { aplicarErrores, extraerError } from '@/shared/api/errores'
import type { CarreraDto, HabilidadDto } from '@/shared/api/types'
import { Cargando } from '@/shared/components/Cargando'
import { hoyHonduras } from '@/shared/lib/fechas'
import { vacantesApi } from '../api'
import { esquemaVacante, type VacanteFormulario } from '../schemas/vacante.schema'

interface Props {
  valoresIniciales: VacanteFormulario
  /** Carreras que la vacante ya tenía (al editar), aunque hoy estén inactivas. */
  carrerasActuales?: CarreraDto[]
  /** Crear ofrece "Guardar borrador" y "Publicar"; editar, solo "Guardar cambios". */
  modo: 'crear' | 'editar'
  onGuardar: (datos: VacanteFormulario, publicar: boolean) => Promise<void>
  onCancelar: () => void
}

type CarreraOpcion = CarreraDto & { universidad: string }

/** HU-E03: formulario de la vacante con Zod en vivo y los errores del servidor en su campo. */
export function VacanteForm({ valoresIniciales, carrerasActuales = [], modo, onGuardar, onCancelar }: Props) {
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [publicando, setPublicando] = useState(false)

  const habilitaciones = useQuery({ queryKey: ['empresa', 'habilitaciones'], queryFn: vacantesApi.habilitaciones })
  const carreras = useQuery({ queryKey: ['catalogos', 'carreras', 'todas'], queryFn: vacantesApi.carreras })
  const habilidades = useQuery({ queryKey: ['catalogos', 'habilidades'], queryFn: vacantesApi.habilidades })

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isValid, isSubmitting },
  } = useForm<VacanteFormulario>({
    resolver: zodResolver(esquemaVacante),
    mode: 'onChange',
    defaultValues: valoresIniciales,
  })
  const habilidadesElegidas = useWatch({ control, name: 'habilidades' })

  // Solo carreras de universidades donde la empresa está aprobada (el backend responde 422 CARRERA_NO_PERMITIDA si no).
  const aprobadas = useMemo(
    () => new Map((habilitaciones.data ?? []).filter((h) => h.estado === 'Aprobada').map((h) => [h.universidad.id, h.universidad.nombre])),
    [habilitaciones.data],
  )
  const opcionesCarrera = useMemo<CarreraOpcion[]>(() => {
    const porId = new Map<string, CarreraOpcion>()
    for (const c of [...(carreras.data ?? []).filter((c) => aprobadas.has(c.universidadId)), ...carrerasActuales])
      porId.set(c.id, { ...c, universidad: aprobadas.get(c.universidadId) ?? 'Otra universidad' })
    return [...porId.values()].sort((a, b) => a.universidad.localeCompare(b.universidad) || a.nombre.localeCompare(b.nombre))
  }, [carreras.data, carrerasActuales, aprobadas])
  const nombreHabilidad = useMemo(() => new Map((habilidades.data ?? []).map((h) => [h.id, h.nombre])), [habilidades.data])

  if (habilitaciones.isPending || carreras.isPending || habilidades.isPending) return <Cargando />
  const errorCatalogos = habilitaciones.error ?? carreras.error ?? habilidades.error
  if (errorCatalogos) return <Alert severity="error">{extraerError(errorCatalogos).mensaje}</Alert>

  const guardar = (publicar: boolean) =>
    handleSubmit(async (datos) => {
      setErrorGeneral(null)
      setPublicando(publicar)
      try {
        await onGuardar(datos, publicar)
      } catch (causa) {
        const error = extraerError(causa)
        aplicarErrores(error, setError)
        if (Object.keys(error.campos).length === 0) setErrorGeneral(error.mensaje)
      }
    })

  const texto = (nombre: 'titulo' | 'ubicacion' | 'cupos' | 'indiceMinimo', etiqueta: string, extra: object = {}) => (
    <TextField label={etiqueta} {...register(nombre)} error={Boolean(errors[nombre])} helperText={errors[nombre]?.message} fullWidth {...extra} />
  )

  return (
    <Paper variant="outlined" sx={{ p: 3 }} component="form" noValidate onSubmit={guardar(false)}>
      <Stack spacing={2.5}>
        {aprobadas.size === 0 && (
          <Alert severity="warning">
            Su empresa todavía no tiene habilitaciones aprobadas. Cuando una universidad apruebe la solicitud podrá elegir
            sus carreras y publicar.
          </Alert>
        )}
        {errorGeneral && <Alert severity="error">{errorGeneral}</Alert>}

        {texto('titulo', 'Título')}
        <TextField
          label="Descripción"
          multiline
          minRows={4}
          {...register('descripcion')}
          error={Boolean(errors.descripcion)}
          helperText={errors.descripcion?.message ?? 'Entre 30 y 4000 caracteres.'}
          fullWidth
        />

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <Controller
            name="modalidad"
            control={control}
            render={({ field }) => (
              <TextField select label="Modalidad" {...field} error={Boolean(errors.modalidad)} helperText={errors.modalidad?.message} fullWidth>
                <MenuItem value="Presencial">Presencial</MenuItem>
                <MenuItem value="Remota">Remota</MenuItem>
                <MenuItem value="Hibrida">Híbrida</MenuItem>
              </TextField>
            )}
          />
          {texto('ubicacion', 'Ubicación')}
        </Stack>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'flex-start' } }}>
          {texto('cupos', 'Cupos', { type: 'number', slotProps: { htmlInput: { min: 1, max: 50 } } })}
          {texto('indiceMinimo', 'Índice mínimo deseable (opcional)', {
            type: 'number',
            slotProps: { htmlInput: { min: 0, max: 100, step: 0.01 } },
          })}
          <TextField
            label="Fecha de cierre"
            type="date"
            {...register('fechaCierre')}
            error={Boolean(errors.fechaCierre)}
            helperText={errors.fechaCierre?.message}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: hoyHonduras() } }}
            fullWidth
          />
        </Stack>

        <Controller
          name="remunerada"
          control={control}
          render={({ field }) => (
            <FormControlLabel control={<Switch checked={field.value} onChange={(e) => field.onChange(e.target.checked)} />} label="Remunerada" />
          )}
        />

        <Controller
          name="carrerasIds"
          control={control}
          render={({ field }) => (
            <Autocomplete
              multiple
              options={opcionesCarrera}
              groupBy={(c) => c.universidad}
              getOptionLabel={(c) => c.nombre}
              isOptionEqualToValue={(a, b) => a.id === b.id}
              value={opcionesCarrera.filter((c) => field.value.includes(c.id))}
              onChange={(_, elegidas) => field.onChange(elegidas.map((c) => c.id))}
              renderOption={({ key, ...props }, c) => (
                <li key={key} {...props}>
                  <Box>
                    <Typography variant="body2">{c.nombre}</Typography>
                    <Typography variant="caption" color="text.secondary">{c.facultad}</Typography>
                  </Box>
                </li>
              )}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Carreras"
                  error={Boolean(errors.carrerasIds)}
                  helperText={errors.carrerasIds?.message ?? 'Solo carreras de universidades donde su empresa está aprobada.'}
                />
              )}
              noOptionsText="No hay carreras disponibles"
            />
          )}
        />

        <Controller
          name="habilidades"
          control={control}
          render={({ field }) => (
            <Stack spacing={1}>
              <Autocomplete
                multiple
                options={habilidades.data ?? []}
                getOptionLabel={(h: HabilidadDto) => h.nombre}
                isOptionEqualToValue={(a, b) => a.id === b.id}
                value={(habilidades.data ?? []).filter((h) => field.value.some((x) => x.habilidadId === h.id))}
                onChange={(_, elegidas) =>
                  field.onChange(
                    elegidas.map((h) => field.value.find((x) => x.habilidadId === h.id) ?? { habilidadId: h.id, esRequerida: false }),
                  )
                }
                renderValue={() => null}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Habilidades (opcional)"
                    error={Boolean(errors.habilidades)}
                    helperText={errors.habilidades?.message ?? 'Marque como requeridas las indispensables; el resto son deseables.'}
                  />
                )}
              />
              {habilidadesElegidas.length > 0 && (
                <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
                  {habilidadesElegidas.map((h) => (
                    <Chip
                      key={h.habilidadId}
                      label={`${nombreHabilidad.get(h.habilidadId) ?? 'Habilidad'} · ${h.esRequerida ? 'requerida' : 'deseable'}`}
                      color={h.esRequerida ? 'primary' : 'default'}
                      variant={h.esRequerida ? 'filled' : 'outlined'}
                      onClick={() =>
                        field.onChange(field.value.map((x) => (x.habilidadId === h.habilidadId ? { ...x, esRequerida: !x.esRequerida } : x)))
                      }
                      onDelete={() => field.onChange(field.value.filter((x) => x.habilidadId !== h.habilidadId))}
                    />
                  ))}
                </Stack>
              )}
              {habilidadesElegidas.length > 0 && (
                <Typography variant="caption" color="text.secondary">
                  Haga clic en una habilidad para cambiarla entre requerida y deseable.
                </Typography>
              )}
            </Stack>
          )}
        />

        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
          <Button onClick={onCancelar} disabled={isSubmitting}>
            Cancelar
          </Button>
          {modo === 'crear' ? (
            <>
              <Button type="submit" variant="outlined" disabled={!isValid || isSubmitting}>
                {isSubmitting && !publicando ? 'Guardando…' : 'Guardar borrador'}
              </Button>
              <Button variant="contained" disabled={!isValid || isSubmitting || aprobadas.size === 0} onClick={guardar(true)}>
                {isSubmitting && publicando ? 'Publicando…' : 'Publicar'}
              </Button>
            </>
          ) : (
            <Button type="submit" variant="contained" disabled={!isValid || isSubmitting}>
              {isSubmitting ? 'Guardando…' : 'Guardar cambios'}
            </Button>
          )}
        </Stack>
      </Stack>
    </Paper>
  )
}
