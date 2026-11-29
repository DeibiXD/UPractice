import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { extraerError } from '@/shared/api/errores'
import type { HabilidadDto } from '@/shared/api/types'
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina'
import { TablaDatos, type ColumnaTabla } from '@/shared/components/TablaDatos'
import { catalogosAdminApi } from '../api/catalogosAdminApi'
import { GuardarNombreDialog } from '../components/GuardarNombreDialog'

export function HabilidadesPage() {
  const queryClient = useQueryClient()
  const [busqueda, setBusqueda] = useState('')
  const [editando, setEditando] = useState<HabilidadDto | null>(null)
  const [dialogAbierto, setDialogAbierto] = useState(false)
  const lista = useQuery({
    queryKey: ['catalogos', 'habilidades'],
    queryFn: catalogosAdminApi.habilidades,
  })
  const guardar = useMutation({
    mutationFn: ({ nombre, habilidad }: { nombre: string; habilidad: HabilidadDto | null }) =>
      habilidad
        ? catalogosAdminApi.actualizarHabilidad(habilidad.id, { nombre })
        : catalogosAdminApi.crearHabilidad({ nombre }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['catalogos', 'habilidades'] }),
        queryClient.invalidateQueries({ queryKey: ['admin', 'habilidades'] }),
      ])
    },
  })

  const habilidadesFiltradas = useMemo(() => {
    const texto = busqueda.trim().toLowerCase()
    return (lista.data ?? []).filter((habilidad) => habilidad.nombre.toLowerCase().includes(texto))
  }, [busqueda, lista.data])
  const columnas: ColumnaTabla<HabilidadDto>[] = [
    { id: 'nombre', encabezado: 'Habilidad', render: (habilidad) => habilidad.nombre },
    {
      id: 'acciones',
      encabezado: 'Acciones',
      alinear: 'right',
      render: (habilidad) => (
        <Button
          size="small"
          onClick={() => {
            setEditando(habilidad)
            setDialogAbierto(true)
          }}
        >
          Editar
        </Button>
      ),
    },
  ]

  return (
    <>
      <EncabezadoPagina
        titulo="Habilidades"
        subtitulo="Administre el catálogo compartido de habilidades disponible en los perfiles y las vacantes."
        acciones={
          <Button
            variant="contained"
            onClick={() => {
              setEditando(null)
              setDialogAbierto(true)
            }}
          >
            Nueva habilidad
          </Button>
        }
      />
      <Stack sx={{ mb: 2 }}>
        <TextField
          size="small"
          label="Buscar habilidad"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
          sx={{ maxWidth: 420 }}
          slotProps={{ htmlInput: { maxLength: 150 } }}
        />
      </Stack>
      <TablaDatos
        etiqueta="Habilidades"
        columnas={columnas}
        filas={habilidadesFiltradas}
        idFila={(habilidad) => habilidad.id}
        cargando={lista.isPending}
        error={lista.isError ? extraerError(lista.error).mensaje : null}
        onReintentar={() => void lista.refetch()}
        vacio={{ titulo: 'No hay habilidades que coincidan', descripcion: 'Ajuste la búsqueda o cree una habilidad.' }}
      />
      <GuardarNombreDialog
        abierto={dialogAbierto}
        entidad="habilidad"
        nombreInicial={editando?.nombre ?? ''}
        nombresOcupados={(lista.data ?? [])
          .filter((habilidad) => habilidad.id !== editando?.id)
          .map((habilidad) => habilidad.nombre)}
        onCerrar={() => {
          setDialogAbierto(false)
          setEditando(null)
        }}
        onGuardar={(nombre) => guardar.mutateAsync({ nombre, habilidad: editando }).then(() => undefined)}
      />
    </>
  )
}
