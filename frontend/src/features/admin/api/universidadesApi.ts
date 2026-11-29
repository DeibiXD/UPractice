import { http } from '@/shared/api/http'
import type { GuardarUniversidadRequest, UniversidadAdminDto } from '@/shared/api/types'

const RUTA = '/admin/universidades'

export const universidadesAdminApi = {
  listar: async () => (await http.get<UniversidadAdminDto[]>(RUTA)).data,
  crear: async (datos: GuardarUniversidadRequest) =>
    (await http.post<UniversidadAdminDto>(RUTA, datos)).data,
  actualizar: async (id: string, datos: GuardarUniversidadRequest) =>
    (await http.put<UniversidadAdminDto>(`${RUTA}/${id}`, datos)).data,
  cambiarEstado: async (id: string, activa: boolean) =>
    (await http.patch<UniversidadAdminDto>(`${RUTA}/${id}/estado`, { activa })).data,
}
