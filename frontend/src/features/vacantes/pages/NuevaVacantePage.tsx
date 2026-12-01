import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina'
import { useNotificar } from '@/shared/notificaciones/useNotificar'
import { vacantesApi } from '../api'
import { VacanteForm } from '../components/VacanteForm'
import { VACANTE_VACIA, aRequest } from '../schemas/vacante.schema'

/** HU-E03: crear una vacante como borrador o publicarla de una vez. */
export function NuevaVacantePage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const notificar = useNotificar()

  return (
    <>
      <EncabezadoPagina titulo="Nueva vacante" subtitulo="Indique las carreras y los requisitos para recibir postulantes adecuados." />
      <VacanteForm
        modo="crear"
        valoresIniciales={VACANTE_VACIA}
        onCancelar={() => void navigate('/empresa/vacantes')}
        onGuardar={async (datos, publicar) => {
          const vacante = await vacantesApi.crear({ ...aRequest(datos), publicar })
          await queryClient.invalidateQueries({ queryKey: ['vacantes-empresa'] })
          notificar.exito(publicar ? `"${vacante.titulo}" publicada.` : `"${vacante.titulo}" guardada como borrador.`)
          void navigate('/empresa/vacantes')
        }}
      />
    </>
  )
}
