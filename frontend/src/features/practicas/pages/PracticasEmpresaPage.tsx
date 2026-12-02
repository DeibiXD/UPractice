import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import MenuItem from '@mui/material/MenuItem'
import Rating from '@mui/material/Rating'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { extraerError } from '@/shared/api/errores'
import type { EstadoPractica, PracticaEmpresaDto } from '@/shared/api/types'
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina'
import { TablaDatos, type ColumnaTabla } from '@/shared/components/TablaDatos'
import { formatearFecha } from '@/shared/lib/formatos'
import { useNotificar } from '@/shared/notificaciones/useNotificar'
import { ContratacionDialog } from '../components/ContratacionDialog'
import { EstadoPracticaChip } from '../components/EstadoPracticaChip'
import { ESTADOS_PRACTICA, ETIQUETA_ESTADO_PRACTICA } from '../estados'
import { EvaluarPracticanteDialog } from '../components/EvaluarPracticanteDialog'
import { FinalizarPracticaDialog } from '../components/FinalizarPracticaDialog'
import {
  useEvaluarPracticante,
  useFinalizarPractica,
  usePracticasEmpresa,
  useRegistrarContratacion,
} from '../hooks'

type Accion = { tipo: 'finalizar' | 'evaluar' | 'contratacion'; practica: PracticaEmpresaDto }

function Contratacion({ practica }: { practica: PracticaEmpresaDto }) {
  if (practica.fueContratado === true) return <Chip size="small" color="success" variant="outlined" label="Contratado" />
  if (practica.fueContratado === false) return <Chip size="small" variant="outlined" label="No contratado" />
  return <Typography variant="body2" color="text.secondary">{practica.puedeRegistrarContratacion ? 'Sin registrar' : '—'}</Typography>
}

function Evaluacion({ practica }: { practica: PracticaEmpresaDto }) {
  const evaluacion = practica.evaluacionPracticante
  if (evaluacion) {
    return <Rating value={evaluacion.calificacion} readOnly size="small" aria-label={`${evaluacion.calificacion} de 5`} />
  }
  return <Typography variant="body2" color="text.secondary">{practica.puedeEvaluar ? 'Pendiente' : '—'}</Typography>
}

/** HU-07 (cierre), HU-E08 (evaluar al practicante) y HU-E09 (registrar si se contrató): los practicantes de la empresa. */
export function PracticasEmpresaPage() {
  const notificar = useNotificar()
  const [estado, setEstado] = useState<EstadoPractica | ''>('')
  const [accion, setAccion] = useState<Accion | null>(null)
  const consulta = usePracticasEmpresa(estado || undefined)
  const finalizar = useFinalizarPractica()
  const evaluar = useEvaluarPracticante()
  const contratacion = useRegistrarContratacion()

  const columnas: ColumnaTabla<PracticaEmpresaDto>[] = [
    {
      id: 'practicante',
      encabezado: 'Practicante',
      render: (p) => (
        <Stack>
          <Typography variant="body2">{p.estudiante}</Typography>
          <Typography variant="caption" color="text.secondary">{p.universidad}</Typography>
        </Stack>
      ),
    },
    { id: 'vacante', encabezado: 'Vacante', render: (p) => p.vacante },
    { id: 'inicio', encabezado: 'Inicio', render: (p) => formatearFecha(p.fechaInicio) },
    {
      id: 'cierre',
      encabezado: 'Cierre',
      render: (p) => (p.fechaFin ? `${formatearFecha(p.fechaFin)} · ${p.horasCompletadas ?? 0} h` : '—'),
    },
    { id: 'estado', encabezado: 'Estado', render: (p) => <EstadoPracticaChip estado={p.estado} /> },
    { id: 'evaluacion', encabezado: 'Evaluación', render: (p) => <Evaluacion practica={p} /> },
    { id: 'contratacion', encabezado: 'Contratación', render: (p) => <Contratacion practica={p} /> },
    {
      id: 'acciones',
      encabezado: 'Acciones',
      alinear: 'right',
      render: (p) => (
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', flexWrap: 'wrap' }} useFlexGap>
          {p.puedeFinalizar && (
            <Button size="small" variant="contained" onClick={() => setAccion({ tipo: 'finalizar', practica: p })}>
              Finalizar
            </Button>
          )}
          {p.puedeEvaluar && (
            <Button size="small" variant="contained" onClick={() => setAccion({ tipo: 'evaluar', practica: p })}>
              Evaluar
            </Button>
          )}
          {p.puedeRegistrarContratacion && (
            <Button size="small" variant="outlined" onClick={() => setAccion({ tipo: 'contratacion', practica: p })}>
              {p.fueContratado === null ? 'Registrar contratación' : 'Corregir contratación'}
            </Button>
          )}
        </Stack>
      ),
    },
  ]

  const cerrar = () => setAccion(null)
  const practica = accion?.practica ?? null

  return (
    <>
      <EncabezadoPagina
        titulo="Prácticas"
        subtitulo="Cierre las prácticas, evalúe a sus practicantes e indique si los contrató."
      />
      <Stack spacing={2}>
        <TextField
          select
          size="small"
          label="Estado"
          value={estado}
          onChange={(evento) => setEstado(evento.target.value as EstadoPractica | '')}
          // Con el valor vacío, mostrar "Todas" y dejar la etiqueta arriba (sin esto el campo se ve vacío).
          slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
          sx={{ maxWidth: 220, minWidth: 180 }}
        >
          <MenuItem value="">Todas</MenuItem>
          {ESTADOS_PRACTICA.map((e) => (
            <MenuItem key={e} value={e}>
              {ETIQUETA_ESTADO_PRACTICA[e]}
            </MenuItem>
          ))}
        </TextField>

        <TablaDatos
          columnas={columnas}
          filas={consulta.data}
          idFila={(p) => p.id}
          cargando={consulta.isPending}
          error={consulta.isError ? extraerError(consulta.error).mensaje : null}
          onReintentar={() => void consulta.refetch()}
          vacio={{
            titulo: estado ? 'Sin resultados' : 'Todavía no tiene practicantes',
            descripcion: estado
              ? 'No hay prácticas con ese estado.'
              : 'La práctica empieza cuando un estudiante acepta su oferta.',
          }}
        />
      </Stack>

      <FinalizarPracticaDialog
        practica={accion?.tipo === 'finalizar' ? practica : null}
        enviar={async (datos) => {
          await finalizar.mutateAsync({ id: practica!.id, datos })
          notificar.exito('Práctica finalizada.')
        }}
        onCerrar={cerrar}
      />
      <EvaluarPracticanteDialog
        practica={accion?.tipo === 'evaluar' ? practica : null}
        enviar={async (datos) => {
          await evaluar.mutateAsync({ id: practica!.id, datos })
          notificar.exito('Evaluación registrada.')
        }}
        onCerrar={cerrar}
      />
      <ContratacionDialog
        practica={accion?.tipo === 'contratacion' ? practica : null}
        enviar={async (datos) => {
          await contratacion.mutateAsync({ id: practica!.id, datos })
          notificar.exito('Contratación registrada.')
        }}
        onCerrar={cerrar}
      />
    </>
  )
}
