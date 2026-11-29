import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { extraerError } from '@/shared/api/errores'
import type { CarreraAdminDto, FacultadAdminDto } from '@/shared/api/types'
import { ChipEstado } from '@/shared/components/ChipEstado'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina'
import { TablaDatos, type ColumnaTabla } from '@/shared/components/TablaDatos'
import { useNotificar } from '@/shared/notificaciones/useNotificar'
import { universidadesAdminApi } from '../api/universidadesApi'
import { catalogosAdminApi } from '../api/catalogosAdminApi'
import { GuardarNombreDialog } from '../components/GuardarNombreDialog'

type Edicion =
  | { tipo: 'facultad'; facultad: FacultadAdminDto | null }
  | { tipo: 'carrera'; facultad: FacultadAdminDto; carrera: CarreraAdminDto | null }

export function FacultadesPage() {
  const { id: universidadId } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const notificar = useNotificar()
  const [edicion, setEdicion] = useState<Edicion | null>(null)
  const [cambiandoEstado, setCambiandoEstado] = useState<CarreraAdminDto | null>(null)
  const universidadQuery = useQuery({
    queryKey: ['admin', 'universidades'],
    queryFn: universidadesAdminApi.listar,
  })
  const facultadesQuery = useQuery({
    queryKey: ['admin', 'universidades', universidadId, 'facultades'],
    queryFn: () => catalogosAdminApi.facultades(universidadId ?? ''),
    enabled: Boolean(universidadId),
  })
  const universidad = universidadQuery.data?.find((item) => item.id === universidadId)
  const facultades = facultadesQuery.data ?? []

  const refrescarFacultades = async () => {
    await queryClient.invalidateQueries({ queryKey: ['admin', 'universidades', universidadId, 'facultades'] })
  }
  const refrescarCarreras = async () => {
    await Promise.all([
      refrescarFacultades(),
      queryClient.invalidateQueries({ queryKey: ['catalogos', 'carreras', universidadId] }),
    ])
  }

  const guardarFacultad = useMutation({
    mutationFn: ({ nombre, facultad }: { nombre: string; facultad: FacultadAdminDto | null }) =>
      facultad
        ? catalogosAdminApi.actualizarFacultad(facultad.id, { nombre })
        : catalogosAdminApi.crearFacultad(universidadId ?? '', { nombre }),
    onSuccess: refrescarFacultades,
  })
  const guardarCarrera = useMutation({
    mutationFn: ({ nombre, facultad, carrera }: { nombre: string; facultad: FacultadAdminDto; carrera: CarreraAdminDto | null }) =>
      carrera
        ? catalogosAdminApi.actualizarCarrera(carrera.id, { nombre })
        : catalogosAdminApi.crearCarrera(facultad.id, { nombre }),
    onSuccess: refrescarCarreras,
  })
  const cambiarEstado = useMutation({
    mutationFn: (carrera: CarreraAdminDto) =>
      catalogosAdminApi.cambiarEstadoCarrera(carrera.id, !carrera.activa),
    onSuccess: async (_, carrera) => {
      setCambiandoEstado(null)
      await refrescarCarreras()
      notificar.exito(`${carrera.nombre} ${carrera.activa ? 'desactivada' : 'activada'}.`)
    },
    onError: (causa: unknown) => notificar.error(extraerError(causa).mensaje),
  })

  const columnas: ColumnaTabla<FacultadAdminDto>[] = useMemo(() => [
    {
      id: 'facultad',
      encabezado: 'Facultad',
      render: (facultad) => (
        <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{facultad.nombre}</Typography>
          <Button size="small" onClick={() => setEdicion({ tipo: 'facultad', facultad })}>Editar facultad</Button>
        </Stack>
      ),
    },
    {
      id: 'carreras',
      encabezado: 'Carreras',
      render: (facultad) => (
        <Stack spacing={1.5}>
          {facultad.carreras.map((carrera) => (
            <Stack
              key={carrera.id}
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1}
              sx={{ alignItems: { sm: 'center' } }}
            >
              <Typography variant="body2" sx={{ minWidth: 150 }}>{carrera.nombre}</Typography>
              <ChipEstado estado={carrera.activa ? 'Activa' : 'Inactiva'} />
              <Button
                size="small"
                onClick={() => setEdicion({ tipo: 'carrera', facultad, carrera })}
              >
                Editar
              </Button>
              <Button
                size="small"
                color={carrera.activa ? 'error' : 'primary'}
                onClick={() => setCambiandoEstado(carrera)}
              >
                {carrera.activa ? 'Desactivar' : 'Activar'}
              </Button>
            </Stack>
          ))}
          {facultad.carreras.length === 0 && (
            <Typography variant="body2" color="text.secondary">No hay carreras en esta facultad.</Typography>
          )}
          <Button
            size="small"
            sx={{ alignSelf: 'flex-start' }}
            onClick={() => setEdicion({ tipo: 'carrera', facultad, carrera: null })}
          >
            Nueva carrera
          </Button>
        </Stack>
      ),
    },
  ], [])

  const nombreActual = edicion?.tipo === 'facultad'
    ? edicion.facultad?.nombre ?? ''
    : edicion?.carrera?.nombre ?? ''
  const nombresOcupados = edicion?.tipo === 'facultad'
    ? facultades.filter((facultad) => facultad.id !== edicion.facultad?.id).map((facultad) => facultad.nombre)
    : edicion?.tipo === 'carrera'
      ? edicion.facultad.carreras
        .filter((carrera) => carrera.id !== edicion.carrera?.id)
        .map((carrera) => carrera.nombre)
      : []

  const entidad = edicion?.tipo ?? 'facultad'
  return (
    <>
      <EncabezadoPagina
        titulo="Facultades y carreras"
        subtitulo={universidad ? `Administre la oferta académica de ${universidad.nombre}.` : 'Administre las facultades y carreras de la universidad.'}
        acciones={
          <Stack direction="row" spacing={1}>
            <Button onClick={() => navigate('/admin/universidades')}>Volver a universidades</Button>
            <Button variant="contained" onClick={() => setEdicion({ tipo: 'facultad', facultad: null })}>
              Nueva facultad
            </Button>
          </Stack>
        }
      />
      <TablaDatos
        etiqueta="Facultades y carreras"
        columnas={columnas}
        filas={facultades}
        idFila={(facultad) => facultad.id}
        cargando={facultadesQuery.isPending}
        error={facultadesQuery.isError ? extraerError(facultadesQuery.error).mensaje : null}
        onReintentar={() => void facultadesQuery.refetch()}
        vacio={{ titulo: 'No hay facultades registradas', descripcion: 'Cree la primera facultad para esta universidad.' }}
      />
      <GuardarNombreDialog
        abierto={edicion !== null}
        entidad={entidad}
        nombreInicial={nombreActual}
        nombresOcupados={nombresOcupados}
        onCerrar={() => setEdicion(null)}
        onGuardar={(nombre) => {
          if (edicion?.tipo === 'facultad') {
            return guardarFacultad.mutateAsync({ nombre, facultad: edicion.facultad }).then(() => undefined)
          }
          if (edicion?.tipo === 'carrera') {
            return guardarCarrera.mutateAsync({
              nombre,
              facultad: edicion.facultad,
              carrera: edicion.carrera,
            }).then(() => undefined)
          }
          return Promise.resolve()
        }}
      />
      <ConfirmDialog
        abierto={cambiandoEstado !== null}
        titulo={cambiandoEstado?.activa ? 'Desactivar carrera' : 'Activar carrera'}
        mensaje={
          cambiandoEstado?.activa ? (
            <>
              Al desactivar <strong>{cambiandoEstado.nombre}</strong>, dejará de aparecer en registros y vacantes nuevas.
              Los registros históricos no se verán afectados.
            </>
          ) : (
            <>
              Al activar <strong>{cambiandoEstado?.nombre}</strong>, volverá a estar disponible en registros y vacantes nuevas.
            </>
          )
        }
        textoConfirmar={cambiandoEstado?.activa ? 'Desactivar' : 'Activar'}
        peligro={Boolean(cambiandoEstado?.activa)}
        cargando={cambiarEstado.isPending}
        onConfirmar={() => cambiandoEstado && cambiarEstado.mutate(cambiandoEstado)}
        onCancelar={() => setCambiandoEstado(null)}
      />
    </>
  )
}
