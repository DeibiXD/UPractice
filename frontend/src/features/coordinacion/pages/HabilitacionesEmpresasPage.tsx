import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import Typography from '@mui/material/Typography'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { extraerError } from '@/shared/api/errores'
import type { EstadoHabilitacion, HabilitacionCoordinacionDto } from '@/shared/api/types'
import { ChipEstado } from '@/shared/components/ChipEstado'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina'
import { TablaDatos, type ColumnaTabla } from '@/shared/components/TablaDatos'
import { formatearFechaHora } from '@/shared/lib/formatos'
import { useNotificar } from '@/shared/notificaciones/useNotificar'
import { habilitacionesApi } from '../api'
import { RechazarHabilitacionDialog } from '../components/RechazarHabilitacionDialog'

type Filtro = EstadoHabilitacion
const FILTROS: { valor: Filtro; etiqueta: string }[] = [
  { valor: 'Pendiente', etiqueta: 'Pendientes' },
  { valor: 'Aprobada', etiqueta: 'Aprobadas' },
  { valor: 'Rechazada', etiqueta: 'Rechazadas' },
]

export function HabilitacionesEmpresasPage() {
  const queryClient = useQueryClient()
  const notificar = useNotificar()
  const [filtro, setFiltro] = useState<Filtro>('Pendiente')
  const [porAprobar, setPorAprobar] = useState<HabilitacionCoordinacionDto | null>(null)
  const [porRechazar, setPorRechazar] = useState<HabilitacionCoordinacionDto | null>(null)

  const solicitudes = useQuery({
    queryKey: ['coordinacion', 'habilitaciones', filtro],
    queryFn: () =>
      habilitacionesApi.listar({ estado: filtro }),
    placeholderData: keepPreviousData,
  })
  const refrescar = () =>
    queryClient.invalidateQueries({ queryKey: ['coordinacion', 'habilitaciones'] })

  const aprobar = useMutation({
    mutationFn: (solicitud: HabilitacionCoordinacionDto) =>
      habilitacionesApi.resolver(solicitud.id, { estado: 'Aprobada' }),
    onSuccess: async (_, solicitud) => {
      setPorAprobar(null)
      await refrescar()
      notificar.exito(`Solicitud de ${solicitud.nombreComercial} aprobada.`)
    },
    onError: (causa) => notificar.error(extraerError(causa).mensaje),
  })

  const columnas: ColumnaTabla<HabilitacionCoordinacionDto>[] = [
    {
      id: 'empresa',
      encabezado: 'Empresa',
      render: (solicitud) => (
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{solicitud.nombreComercial}</Typography>
          <Typography variant="body2" color="text.secondary">{solicitud.razonSocial}</Typography>
        </Box>
      ),
    },
    { id: 'rtn', encabezado: 'RTN', render: (solicitud) => solicitud.rtn },
    { id: 'sector', encabezado: 'Sector', render: (solicitud) => solicitud.sector },
    {
      id: 'sitio',
      encabezado: 'Sitio web',
      render: (solicitud) =>
        solicitud.sitioWeb ? (
          <Link href={solicitud.sitioWeb} target="_blank" rel="noopener noreferrer">
            {solicitud.sitioWeb}
          </Link>
        ) : '—',
    },
    {
      id: 'solicitud',
      encabezado: 'Fecha de solicitud',
      render: (solicitud) => formatearFechaHora(solicitud.fechaSolicitud),
    },
    { id: 'estado', encabezado: 'Estado', render: (solicitud) => <ChipEstado estado={solicitud.estado} /> },
    {
      id: 'resolucion',
      encabezado: 'Resolución',
      render: (solicitud) =>
        solicitud.estado === 'Pendiente' ? '—' : (
          <Box>
            <Typography variant="body2">{solicitud.resueltaPorNombre ?? '—'}</Typography>
            <Typography variant="body2" color="text.secondary">
              {formatearFechaHora(solicitud.fechaResolucion)}
            </Typography>
            {solicitud.estado === 'Rechazada' && (
              <Typography variant="body2" color="error.main">
                {solicitud.motivoRechazo ?? '—'}
              </Typography>
            )}
          </Box>
        ),
    },
    {
      id: 'acciones',
      encabezado: 'Acciones',
      alinear: 'right',
      render: (solicitud) =>
        solicitud.estado === 'Pendiente' ? (
          <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
            <Button size="small" variant="contained" onClick={() => setPorAprobar(solicitud)}>
              Aprobar
            </Button>
            <Button size="small" color="error" onClick={() => setPorRechazar(solicitud)}>
              Rechazar
            </Button>
          </Stack>
        ) : null,
    },
  ]

  return (
    <>
      <EncabezadoPagina
        titulo="Gestión de solicitudes de habilitación"
        subtitulo="Revise las solicitudes de las empresas que desean habilitarse ante esta universidad."
      />
      <Tabs
        value={filtro}
        onChange={(_, valor: Filtro) => setFiltro(valor)}
        sx={{ mb: 2 }}
      >
        {FILTROS.map((item) => (
          <Tab key={item.valor} value={item.valor} label={item.etiqueta} />
        ))}
      </Tabs>
      <TablaDatos
        etiqueta="Solicitudes de habilitación de empresas"
        columnas={columnas}
        filas={solicitudes.data}
        idFila={(solicitud) => solicitud.id}
        cargando={solicitudes.isPending}
        error={solicitudes.isError ? extraerError(solicitudes.error).mensaje : null}
        onReintentar={() => void solicitudes.refetch()}
        vacio={{
          titulo: filtro === 'Pendiente'
            ? 'No hay solicitudes pendientes'
            : 'No hay solicitudes en este estado',
          descripcion: 'Las solicitudes aparecerán aquí cuando una empresa las envíe.',
        }}
      />
      <ConfirmDialog
        abierto={porAprobar !== null}
        titulo="Aprobar solicitud"
        mensaje={
          <>
            ¿Confirma la aprobación de <strong>{porAprobar?.nombreComercial}</strong>? Las vacantes
            publicadas de esta empresa serán visibles para los estudiantes de la universidad.
          </>
        }
        textoConfirmar="Aprobar"
        cargando={aprobar.isPending}
        onConfirmar={() => porAprobar && aprobar.mutate(porAprobar)}
        onCancelar={() => setPorAprobar(null)}
      />
      <RechazarHabilitacionDialog
        solicitud={porRechazar}
        onCerrar={() => setPorRechazar(null)}
        onRechazada={async () => {
          const nombre = porRechazar?.nombreComercial
          setPorRechazar(null)
          await refrescar()
          notificar.info(`Solicitud de ${nombre ?? 'la empresa'} rechazada.`)
        }}
      />
    </>
  )
}
