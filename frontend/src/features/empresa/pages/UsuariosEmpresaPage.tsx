import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { extraerError } from '@/shared/api/errores'
import type { CuentaCreadaDto, UsuarioEmpresaDto } from '@/shared/api/types'
import { useAuth } from '@/shared/auth/useAuth'
import { ConfirmDialog } from '@/shared/components/ConfirmDialog'
import { CuentaCreadaDialog } from '@/shared/components/CuentaCreadaDialog'
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina'
import { TablaDatos, type ColumnaTabla } from '@/shared/components/TablaDatos'
import { useNotificar } from '@/shared/notificaciones/useNotificar'
import { empresaApi } from '../api'
import { CrearUsuarioEmpresaDialog } from '../components/CrearUsuarioEmpresaDialog'

const CLAVE = ['empresa', 'usuarios']
const ETIQUETA_ROL = { AdminEmpresa: 'Administrador', Reclutador: 'Reclutador' } as const

/** HU-E02: el administrador de la empresa crea, desactiva y reactiva a su equipo. */
export function UsuariosEmpresaPage() {
  const { usuario } = useAuth()
  const queryClient = useQueryClient()
  const notificar = useNotificar()
  const [creando, setCreando] = useState(false)
  const [cuenta, setCuenta] = useState<CuentaCreadaDto | null>(null)
  const [objetivo, setObjetivo] = useState<UsuarioEmpresaDto | null>(null)

  const lista = useQuery({ queryKey: CLAVE, queryFn: empresaApi.usuarios })
  const cambiarEstado = useMutation({
    mutationFn: (u: UsuarioEmpresaDto) => empresaApi.cambiarEstadoUsuario(u.id, !u.activo),
    onSuccess: async (_, u) => {
      setObjetivo(null)
      await queryClient.invalidateQueries({ queryKey: CLAVE })
      notificar.exito(`${u.nombreCompleto} ${u.activo ? 'desactivado' : 'reactivado'}.`)
    },
    onError: (causa) => notificar.error(extraerError(causa).mensaje),
  })

  const columnas: ColumnaTabla<UsuarioEmpresaDto>[] = [
    {
      id: 'nombre',
      encabezado: 'Usuario',
      render: (u) => (
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {u.nombreCompleto}
            {u.id === usuario?.id && ' (usted)'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {u.correo}
          </Typography>
        </Box>
      ),
    },
    { id: 'rol', encabezado: 'Rol', render: (u) => ETIQUETA_ROL[u.rol] },
    {
      id: 'estado',
      encabezado: 'Estado',
      render: (u) => <Chip size="small" label={u.activo ? 'Activo' : 'Inactivo'} color={u.activo ? 'success' : 'default'} />,
    },
    {
      id: 'acciones',
      encabezado: 'Acciones',
      alinear: 'right',
      render: (u) => {
        const propio = u.id === usuario?.id
        const boton = (
          <Button
            size="small"
            color={u.activo ? 'error' : 'primary'}
            disabled={propio}
            onClick={() => setObjetivo(u)}
          >
            {u.activo ? 'Desactivar' : 'Reactivar'}
          </Button>
        )
        // El backend también lo impide (422); aquí se explica antes de intentarlo.
        return propio ? (
          <Tooltip title="No puede desactivar su propia cuenta.">
            <span>{boton}</span>
          </Tooltip>
        ) : (
          boton
        )
      },
    },
  ]

  return (
    <>
      <EncabezadoPagina
        titulo="Usuarios de la empresa"
        subtitulo="Los reclutadores publican vacantes y revisan postulantes. Cada cuenta nueva recibe una contraseña temporal."
        acciones={
          <Button variant="contained" onClick={() => setCreando(true)}>
            Nuevo usuario
          </Button>
        }
      />
      <TablaDatos
        etiqueta="Usuarios de la empresa"
        columnas={columnas}
        filas={lista.data}
        idFila={(u) => u.id}
        cargando={lista.isPending}
        error={lista.isError ? extraerError(lista.error).mensaje : null}
        onReintentar={() => void lista.refetch()}
        vacio={{ titulo: 'Todavía no hay usuarios', descripcion: 'Cree el primero con "Nuevo usuario".' }}
      />

      <CrearUsuarioEmpresaDialog
        abierto={creando}
        onCerrar={() => setCreando(false)}
        onCreado={async (datos) => {
          setCreando(false)
          await queryClient.invalidateQueries({ queryKey: CLAVE })
          setCuenta(datos)
        }}
      />
      <CuentaCreadaDialog cuenta={cuenta} titulo="Usuario creado" onCerrar={() => setCuenta(null)} />
      <ConfirmDialog
        abierto={objetivo !== null}
        titulo={objetivo?.activo ? 'Desactivar usuario' : 'Reactivar usuario'}
        mensaje={
          objetivo?.activo ? (
            <>
              <strong>{objetivo.nombreCompleto}</strong> no podrá iniciar sesión hasta que lo reactive.
            </>
          ) : (
            <>
              <strong>{objetivo?.nombreCompleto}</strong> podrá volver a iniciar sesión.
            </>
          )
        }
        textoConfirmar={objetivo?.activo ? 'Desactivar' : 'Reactivar'}
        peligro={Boolean(objetivo?.activo)}
        cargando={cambiarEstado.isPending}
        onConfirmar={() => objetivo && cambiarEstado.mutate(objetivo)}
        onCancelar={() => setObjetivo(null)}
      />
    </>
  )
}
