import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import Typography from '@mui/material/Typography'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { extraerError } from '@/shared/api/errores'
import type { EstadoPostulacion, EstadoVacante, VacanteEmpresaDto } from '@/shared/api/types'
import { ChipEstado } from '@/shared/components/ChipEstado'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina'
import { Paginacion } from '@/shared/components/Paginacion'
import { TablaDatos, type ColumnaTabla } from '@/shared/components/TablaDatos'
import { formatearFecha } from '@/shared/lib/formatos'
import { useNotificar } from '@/shared/notificaciones/useNotificar'
import { vacantesApi } from '../api'
import { ESTADOS_VACANTE, accionesVacante, sePuedeEditar, type AccionVacante } from '../lib/acciones'

const ETIQUETA_POSTULACION: Partial<Record<EstadoPostulacion, string>> = {
  Enviada: 'Enviadas',
  EnRevision: 'En revisión',
  Entrevista: 'Entrevista',
  Oferta: 'Oferta',
  Aceptada: 'Aceptadas',
}

type Pendiente = { vacante: VacanteEmpresaDto; accion: AccionVacante }

const RESULTADO: Record<string, string> = { Publicar: 'publicada', Pausar: 'pausada', Reanudar: 'reanudada', Cerrar: 'cerrada' }

/** HU-E04: panel de vacantes de la empresa con su ciclo de vida (publicar, pausar, reanudar, cerrar y editar). */
export function VacantesEmpresaPage() {
  const queryClient = useQueryClient()
  const notificar = useNotificar()
  const [estado, setEstado] = useState<EstadoVacante | 'todas'>('todas')
  const [pagina, setPagina] = useState(1)
  const [pendiente, setPendiente] = useState<Pendiente | null>(null)

  const filtro = estado === 'todas' ? undefined : estado
  const lista = useQuery({
    queryKey: ['vacantes-empresa', 'panel', filtro ?? 'todas', pagina],
    queryFn: () => vacantesApi.listar(filtro, pagina),
  })

  const cambiar = useMutation({
    mutationFn: ({ vacante, accion }: Pendiente) => vacantesApi.cambiarEstado(vacante.id, { nuevoEstado: accion.destino }),
    onSuccess: async (_, { vacante, accion }) => {
      setPendiente(null)
      await queryClient.invalidateQueries({ queryKey: ['vacantes-empresa'] })
      notificar.exito(`"${vacante.titulo}" ${RESULTADO[accion.etiqueta] ?? 'actualizada'}.`)
    },
    onError: (causa) => {
      setPendiente(null)
      notificar.error(extraerError(causa).mensaje)
    },
  })

  // Cerrar es definitivo: se confirma. Lo demás se aplica directo.
  const ejecutar = (vacante: VacanteEmpresaDto, accion: AccionVacante) =>
    accion.definitiva ? setPendiente({ vacante, accion }) : cambiar.mutate({ vacante, accion })

  const columnas: ColumnaTabla<VacanteEmpresaDto>[] = [
    {
      id: 'titulo',
      encabezado: 'Vacante',
      render: (v) => (
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{v.titulo}</Typography>
          <Typography variant="body2" color="text.secondary">
            {v.cupos} {v.cupos === 1 ? 'cupo' : 'cupos'} · creada por {v.creadaPor}
          </Typography>
        </Box>
      ),
    },
    { id: 'estado', encabezado: 'Estado', render: (v) => <ChipEstado estado={v.estado} /> },
    { id: 'cierre', encabezado: 'Cierra', render: (v) => formatearFecha(v.fechaCierre) },
    {
      id: 'postulaciones',
      encabezado: 'Postulaciones',
      render: (v) => (
        <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', rowGap: 0.5, alignItems: 'center' }}>
          <Typography variant="body2" sx={{ fontWeight: 600, mr: 0.5 }}>{v.totalPostulaciones}</Typography>
          {Object.entries(ETIQUETA_POSTULACION)
            .filter(([e]) => (v.postulacionesPorEstado[e as EstadoPostulacion] ?? 0) > 0)
            .map(([e, etiqueta]) => (
              <Chip key={e} size="small" variant="outlined" label={`${etiqueta}: ${v.postulacionesPorEstado[e as EstadoPostulacion]}`} />
            ))}
        </Stack>
      ),
    },
    {
      id: 'acciones',
      encabezado: 'Acciones',
      alinear: 'right',
      render: (v) => (
        <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'flex-end', flexWrap: 'wrap', rowGap: 0.5 }}>
          {sePuedeEditar(v.estado) && (
            <Button component={Link} to={`/empresa/vacantes/${v.id}/editar`} size="small">
              Editar
            </Button>
          )}
          {accionesVacante(v.estado).map((accion) => (
            <Button
              key={accion.destino}
              size="small"
              color={accion.definitiva ? 'error' : 'primary'}
              disabled={cambiar.isPending}
              onClick={() => ejecutar(v, accion)}
            >
              {accion.etiqueta}
            </Button>
          ))}
          {v.totalPostulaciones > 0 && (
            <Button component={Link} to={`/empresa/vacantes/${v.id}/postulantes`} size="small" variant="outlined">
              Postulantes
            </Button>
          )}
        </Stack>
      ),
    },
  ]

  return (
    <>
      <EncabezadoPagina
        titulo="Vacantes"
        subtitulo="Publique, pause o cierre sus vacantes. Solo se editan en Borrador o Pausada; las vencidas aparecen como Cerradas."
        acciones={
          <Button component={Link} to="/empresa/vacantes/nueva" variant="contained">
            Nueva vacante
          </Button>
        }
      />
      <Tabs
        value={estado}
        onChange={(_, valor: EstadoVacante | 'todas') => {
          setEstado(valor)
          setPagina(1)
        }}
        variant="scrollable"
        sx={{ mb: 2 }}
      >
        <Tab value="todas" label="Todas" />
        {ESTADOS_VACANTE.map((e) => (
          <Tab key={e} value={e} label={e === 'Publicada' ? 'Publicadas' : e === 'Pausada' ? 'Pausadas' : e === 'Cerrada' ? 'Cerradas' : 'Borradores'} />
        ))}
      </Tabs>

      <TablaDatos
        etiqueta="Vacantes de la empresa"
        columnas={columnas}
        filas={lista.data?.items}
        idFila={(v) => v.id}
        cargando={lista.isPending}
        error={lista.isError ? extraerError(lista.error).mensaje : null}
        onReintentar={() => void lista.refetch()}
        vacio={{
          titulo: estado === 'todas' ? 'Todavía no hay vacantes' : 'No hay vacantes en este estado',
          descripcion: estado === 'todas' ? 'Cree la primera con "Nueva vacante".' : undefined,
        }}
      />
      <Paginacion pagina={lista.data?.pagina ?? 1} totalPaginas={lista.data?.totalPaginas ?? 1} onCambiar={setPagina} />

      <ConfirmDialog
        abierto={pendiente !== null}
        titulo="Cerrar vacante"
        mensaje={
          <>
            <strong>{pendiente?.vacante.titulo}</strong> dejará de recibir postulaciones y no se podrá volver a publicar.
          </>
        }
        textoConfirmar="Cerrar vacante"
        peligro
        cargando={cambiar.isPending}
        onConfirmar={() => pendiente && cambiar.mutate(pendiente)}
        onCancelar={() => setPendiente(null)}
      />
    </>
  )
}
