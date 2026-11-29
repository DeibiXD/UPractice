import { useQuery } from '@tanstack/react-query'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useMemo, useState } from 'react'
import { extraerError } from '@/shared/api/errores'
import type { HabilitacionDto } from '@/shared/api/types'
import { ChipEstado } from '@/shared/components/ChipEstado'
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina'
import { TablaDatos, type ColumnaTabla } from '@/shared/components/TablaDatos'
import { formatearFechaHora } from '@/shared/lib/formatos'
import { empresaApi } from '../api'
import { SolicitarHabilitacionDialog } from '../components/SolicitarHabilitacionDialog'

const columnas: ColumnaTabla<HabilitacionDto>[] = [
  { id: 'universidad', encabezado: 'Universidad', render: (habilitacion) => habilitacion.universidad.nombre },
  { id: 'solicitud', encabezado: 'Fecha de solicitud', render: (habilitacion) => formatearFechaHora(habilitacion.fechaSolicitud) },
  { id: 'estado', encabezado: 'Estado', render: (habilitacion) => <ChipEstado estado={habilitacion.estado} /> },
  {
    id: 'motivo',
    encabezado: 'Motivo de rechazo',
    render: (habilitacion) => habilitacion.estado === 'Rechazada' ? habilitacion.motivoRechazo ?? '—' : '—',
  },
  { id: 'resolucion', encabezado: 'Fecha de resolución', render: (habilitacion) => formatearFechaHora(habilitacion.fechaResolucion) },
]

export function HabilitacionesPage() {
  const [dialogoAbierto, setDialogoAbierto] = useState(false)
  const habilitaciones = useQuery({
    queryKey: ['empresa', 'habilitaciones'],
    queryFn: empresaApi.listarHabilitaciones,
  })
  const universidades = useQuery({
    queryKey: ['catalogos', 'universidades'],
    queryFn: empresaApi.universidadesActivas,
  })
  const candidatas = useMemo(() => {
    const estadosNoSolicitables = new Set(
      (habilitaciones.data ?? [])
        .filter((habilitacion) => habilitacion.estado !== 'Rechazada')
        .map((habilitacion) => habilitacion.universidad.id),
    )
    return (universidades.data ?? []).filter((universidad) => !estadosNoSolicitables.has(universidad.id))
  }, [habilitaciones.data, universidades.data])
  const tieneAprobada = habilitaciones.data?.some((habilitacion) => habilitacion.estado === 'Aprobada') ?? false

  return (
    <>
      <EncabezadoPagina
        titulo="Habilitaciones universitarias"
        subtitulo="Consulte sus solicitudes y solicite habilitación ante nuevas universidades."
        acciones={
          <Button
            variant="contained"
            onClick={() => setDialogoAbierto(true)}
            disabled={universidades.isPending || universidades.isError || candidatas.length === 0}
          >
            Solicitar habilitación
          </Button>
        }
      />
      {habilitaciones.data && !tieneAprobada && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Su empresa aún no tiene habilitaciones aprobadas. No podrá publicar vacantes hasta que al menos una universidad
          apruebe su solicitud.
        </Alert>
      )}
      {universidades.isError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          No fue posible cargar el catálogo de universidades activas. La lista de solicitudes sigue disponible; intente
          recargar para pedir una nueva habilitación.
        </Alert>
      )}
      {universidades.data && candidatas.length === 0 && (
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          No hay universidades activas nuevas disponibles para solicitar.
        </Typography>
      )}
      <TablaDatos
        etiqueta="Habilitaciones universitarias de la empresa"
        columnas={columnas}
        filas={habilitaciones.data}
        idFila={(habilitacion) => habilitacion.id}
        cargando={habilitaciones.isPending}
        error={habilitaciones.isError ? extraerError(habilitaciones.error).mensaje : null}
        onReintentar={() => void habilitaciones.refetch()}
        vacio={{
          titulo: 'Aún no tiene solicitudes de habilitación.',
          descripcion: 'Solicite habilitación a una universidad activa para poder iniciar el proceso.',
        }}
      />
      <Stack>
        <SolicitarHabilitacionDialog
          abierto={dialogoAbierto}
          universidades={candidatas}
          onCerrar={() => setDialogoAbierto(false)}
        />
      </Stack>
    </>
  )
}
