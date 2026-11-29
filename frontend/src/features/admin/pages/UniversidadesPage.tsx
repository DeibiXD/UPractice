import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { extraerError } from '@/shared/api/errores'
import type { UniversidadAdminDto } from '@/shared/api/types'
import { ChipEstado } from '@/shared/components/ChipEstado'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina'
import { TablaDatos, type ColumnaTabla } from '@/shared/components/TablaDatos'
import { useNotificar } from '@/shared/notificaciones/useNotificar'
import { universidadesAdminApi } from '../api/universidadesApi'
import { UniversidadDialog } from '../components/UniversidadDialog'

export function UniversidadesPage() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const notificar = useNotificar()
  const [editando, setEditando] = useState<UniversidadAdminDto | null>(null)
  const [dialogAbierto, setDialogAbierto] = useState(false)
  const [cambiandoEstado, setCambiandoEstado] = useState<UniversidadAdminDto | null>(null)

  const lista = useQuery({
    queryKey: ['admin', 'universidades'],
    queryFn: universidadesAdminApi.listar,
  })

  const cambiarEstado = useMutation({
    mutationFn: (universidad: UniversidadAdminDto) =>
      universidadesAdminApi.cambiarEstado(universidad.id, !universidad.activa),
    onSuccess: async (_, universidad) => {
      setCambiandoEstado(null)
      await queryClient.invalidateQueries({ queryKey: ['admin', 'universidades'] })
      notificar.exito(`${universidad.nombre} ${universidad.activa ? 'desactivada' : 'activada'}.`)
    },
    onError: (causa: unknown) => notificar.error(extraerError(causa).mensaje),
  })

  const columnas: ColumnaTabla<UniversidadAdminDto>[] = [
    { id: 'nombre', encabezado: 'Nombre', render: (universidad) => universidad.nombre },
    { id: 'siglas', encabezado: 'Siglas', render: (universidad) => universidad.siglas },
    { id: 'dominio', encabezado: 'Dominio de correo', render: (universidad) => universidad.dominioCorreo },
    {
      id: 'estado',
      encabezado: 'Estado',
      render: (universidad) => <ChipEstado estado={universidad.activa ? 'Activa' : 'Inactiva'} />,
    },
    {
      id: 'acciones',
      encabezado: 'Acciones',
      alinear: 'right',
      render: (universidad) => (
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
          <Button
            size="small"
            onClick={() => navigate(`/admin/universidades/${universidad.id}/facultades`)}
          >
            Facultades y carreras
          </Button>
          <Button
            size="small"
            onClick={() => {
              setEditando(universidad)
              setDialogAbierto(true)
            }}
          >
            Editar
          </Button>
          <Button
            size="small"
            color={universidad.activa ? 'error' : 'primary'}
            onClick={() => setCambiandoEstado(universidad)}
          >
            {universidad.activa ? 'Desactivar' : 'Activar'}
          </Button>
        </Stack>
      ),
    },
  ]

  const cerrarDialog = () => {
    setDialogAbierto(false)
    setEditando(null)
  }

  return (
    <>
      <EncabezadoPagina
        titulo="Universidades"
        subtitulo="Administre las instituciones registradas y su disponibilidad para estudiantes y empresas."
        acciones={
          <Button
            variant="contained"
            onClick={() => {
              setEditando(null)
              setDialogAbierto(true)
            }}
          >
            Nueva universidad
          </Button>
        }
      />
      <TablaDatos
        etiqueta="Universidades"
        columnas={columnas}
        filas={lista.data}
        idFila={(universidad) => universidad.id}
        cargando={lista.isPending}
        error={lista.isError ? extraerError(lista.error).mensaje : null}
        onReintentar={() => void lista.refetch()}
        vacio={{ titulo: 'No hay universidades registradas', descripcion: 'Cree la primera universidad para comenzar.' }}
      />

      <UniversidadDialog abierto={dialogAbierto} universidad={editando} onCerrar={cerrarDialog} />
      <ConfirmDialog
        abierto={cambiandoEstado !== null}
        titulo={cambiandoEstado?.activa ? 'Desactivar universidad' : 'Activar universidad'}
        mensaje={
          cambiandoEstado?.activa ? (
            <>
              Desactivar <strong>{cambiandoEstado.nombre}</strong> impedirá nuevos registros de estudiantes y ocultará la
              institución para las empresas. Podrá volver a activarla después.
            </>
          ) : (
            <>
              Al activar <strong>{cambiandoEstado?.nombre}</strong>, los estudiantes podrán registrarse con su dominio y la
              institución volverá a estar visible para las empresas.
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
