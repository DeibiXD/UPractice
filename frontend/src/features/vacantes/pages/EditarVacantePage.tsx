import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { extraerError } from '@/shared/api/errores'
import { Cargando } from '@/shared/components/Cargando'
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina'
import { EstadoError } from '@/shared/components/EstadoError'
import { useNotificar } from '@/shared/notificaciones/useNotificar'
import { vacantesApi } from '../api'
import { VacanteForm } from '../components/VacanteForm'
import { sePuedeEditar } from '../lib/acciones'
import { aFormulario, aRequest } from '../schemas/vacante.schema'

/** HU-E04: editar una vacante en Borrador o Pausada. */
export function EditarVacantePage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const notificar = useNotificar()
  const consulta = useQuery({ queryKey: ['vacantes-empresa', 'detalle', id], queryFn: () => vacantesApi.obtener(id) })

  if (consulta.isPending) return <Cargando />
  if (consulta.isError) return <EstadoError mensaje={extraerError(consulta.error).mensaje} onReintentar={() => void consulta.refetch()} />

  const vacante = consulta.data
  return (
    <>
      <Button component={Link} to="/empresa/vacantes" size="small" sx={{ mb: 1 }}>
        ← Vacantes
      </Button>
      <EncabezadoPagina titulo="Editar vacante" subtitulo={vacante.titulo} />
      {sePuedeEditar(vacante.estado) ? (
        <VacanteForm
          modo="editar"
          valoresIniciales={aFormulario(vacante)}
          carrerasActuales={vacante.carreras}
          onCancelar={() => void navigate('/empresa/vacantes')}
          onGuardar={async (datos) => {
            await vacantesApi.actualizar(vacante.id, aRequest(datos))
            await queryClient.invalidateQueries({ queryKey: ['vacantes-empresa'] })
            notificar.exito('Cambios guardados.')
            void navigate('/empresa/vacantes')
          }}
        />
      ) : (
        <Alert severity="info">
          Solo se pueden editar vacantes en Borrador o Pausada. Pause la vacante para cambiarla.
        </Alert>
      )}
    </>
  )
}
