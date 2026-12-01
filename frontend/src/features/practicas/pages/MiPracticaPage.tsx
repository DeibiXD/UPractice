import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Paper from '@mui/material/Paper'
import Rating from '@mui/material/Rating'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { extraerError } from '@/shared/api/errores'
import type { EvaluacionDto, EvaluarRequest, MiPracticaDto } from '@/shared/api/types'
import { Cargando } from '@/shared/components/Cargando'
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina'
import { EstadoError } from '@/shared/components/EstadoError'
import { EstadoVacio } from '@/shared/components/EstadoVacio'
import { formatearFecha } from '@/shared/lib/formatos'
import { useNotificar } from '@/shared/notificaciones/useNotificar'
import { practicasApi } from '../api'
import { EstadoPracticaChip } from '../components/EstadoPracticaChip'
import { EvaluarEmpresaDialog } from '../components/EvaluarEmpresaDialog'

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <Box>
      <Typography variant="overline" color="text.secondary">{etiqueta}</Typography>
      <Typography component="div">{children}</Typography>
    </Box>
  )
}

function Evaluacion({ titulo, evaluacion, vacia }: { titulo: string; evaluacion: EvaluacionDto | null; vacia: string }) {
  return (
    <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
      <Typography variant="subtitle2" sx={{ mb: 1 }}>{titulo}</Typography>
      {evaluacion ? (
        <Stack spacing={0.5}>
          <Rating value={evaluacion.calificacion} readOnly aria-label={`${evaluacion.calificacion} de 5`} />
          <Typography variant="body2" color={evaluacion.comentario ? 'text.primary' : 'text.secondary'}>
            {evaluacion.comentario ?? 'Sin comentario.'}
          </Typography>
        </Stack>
      ) : (
        <Typography variant="body2" color="text.secondary">{vacia}</Typography>
      )}
    </Paper>
  )
}

/** HU-09: el estudiante ve su práctica, la evaluación que recibió y evalúa a la empresa al terminar. */
export function MiPracticaPage() {
  const queryClient = useQueryClient()
  const notificar = useNotificar()
  const [evaluando, setEvaluando] = useState<MiPracticaDto | null>(null)
  const consulta = useQuery({ queryKey: ['practicas', 'mia'], queryFn: practicasApi.mias })
  const evaluar = useMutation({
    mutationFn: ({ id, datos }: { id: string; datos: EvaluarRequest }) => practicasApi.evaluarEmpresa(id, datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['practicas'] })
      notificar.exito('Gracias. Su evaluación ya cuenta en el ranking de empresas.')
    },
  })

  if (consulta.isPending) return <Cargando />
  if (consulta.isError) return <EstadoError mensaje={extraerError(consulta.error).mensaje} onReintentar={() => void consulta.refetch()} />

  const practica = consulta.data[0]
  return (
    <>
      <EncabezadoPagina titulo="Mi práctica" subtitulo="Su práctica profesional y las evaluaciones al terminarla." />
      {!practica ? (
        <EstadoVacio
          titulo="Todavía no tiene una práctica"
          descripcion="Aparece aquí cuando acepte una oferta de alguna de sus postulaciones."
          accion={
            <Button component={Link} to="/estudiante/vacantes" variant="outlined">
              Ver vacantes
            </Button>
          }
        />
      ) : (
        <Stack spacing={2}>
          <Paper variant="outlined" sx={{ p: 3 }}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">{practica.empresa.nombre}</Typography>
              <EstadoPracticaChip estado={practica.estado} />
            </Stack>
            <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' } }}>
              <Dato etiqueta="Vacante">{practica.vacante}</Dato>
              <Dato etiqueta="Inicio">{formatearFecha(practica.fechaInicio)}</Dato>
              <Dato etiqueta="Cierre">{practica.fechaFin ? formatearFecha(practica.fechaFin) : 'En curso'}</Dato>
              <Dato etiqueta="Horas completadas">{practica.horasCompletadas ?? '—'}</Dato>
            </Box>
          </Paper>

          {practica.estado === 'EnCurso' && (
            <Alert severity="info">Cuando la empresa cierre su práctica podrá evaluarla aquí.</Alert>
          )}

          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <Evaluacion
              titulo="Lo que dijo la empresa de su desempeño"
              evaluacion={practica.evaluacionRecibida}
              vacia="La empresa todavía no lo ha evaluado."
            />
            <Evaluacion
              titulo="Su evaluación de la empresa"
              evaluacion={practica.miEvaluacion}
              vacia={practica.puedeEvaluar ? 'Pendiente: cuéntenos cómo le fue.' : 'Disponible al finalizar la práctica.'}
            />
          </Stack>

          {practica.puedeEvaluar && (
            <Box>
              <Button variant="contained" onClick={() => setEvaluando(practica)}>
                Evaluar a la empresa
              </Button>
            </Box>
          )}
        </Stack>
      )}

      <EvaluarEmpresaDialog
        practica={evaluando}
        enviar={(datos) => evaluar.mutateAsync({ id: evaluando!.id, datos })}
        onCerrar={() => setEvaluando(null)}
      />
    </>
  )
}
