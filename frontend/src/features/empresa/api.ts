import { http } from '@/shared/api/http'
import type {
  HabilitacionDto,
  SolicitarHabilitacionRequest,
  UniversidadDto,
} from '@/shared/api/types'

export const empresaApi = {
  listarHabilitaciones: async () =>
    (await http.get<HabilitacionDto[]>('/empresa/habilitaciones')).data,

  universidadesActivas: async () =>
    (await http.get<UniversidadDto[]>('/catalogos/universidades')).data,

  solicitarHabilitacion: async (datos: SolicitarHabilitacionRequest) =>
    (await http.post<HabilitacionDto>('/empresa/habilitaciones', datos)).data,
}
