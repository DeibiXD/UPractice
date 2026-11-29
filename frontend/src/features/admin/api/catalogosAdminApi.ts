import { http } from '@/shared/api/http'
import type {
  CarreraAdminDto,
  FacultadAdminDto,
  GuardarNombreRequest,
  HabilidadDto,
} from '@/shared/api/types'

const RUTA_FACULTADES = '/admin'
const RUTA_HABILIDADES = '/admin/habilidades'

export const catalogosAdminApi = {
  facultades: async (universidadId: string) =>
    (await http.get<FacultadAdminDto[]>(
      `${RUTA_FACULTADES}/universidades/${universidadId}/facultades`,
    )).data,
  crearFacultad: async (universidadId: string, datos: GuardarNombreRequest) =>
    (await http.post<FacultadAdminDto>(
      `${RUTA_FACULTADES}/universidades/${universidadId}/facultades`,
      datos,
    )).data,
  actualizarFacultad: async (id: string, datos: GuardarNombreRequest) =>
    (await http.put<FacultadAdminDto>(`${RUTA_FACULTADES}/facultades/${id}`, datos)).data,
  crearCarrera: async (facultadId: string, datos: GuardarNombreRequest) =>
    (await http.post<CarreraAdminDto>(
      `${RUTA_FACULTADES}/facultades/${facultadId}/carreras`,
      datos,
    )).data,
  actualizarCarrera: async (id: string, datos: GuardarNombreRequest) =>
    (await http.put<CarreraAdminDto>(`${RUTA_FACULTADES}/carreras/${id}`, datos)).data,
  cambiarEstadoCarrera: async (id: string, activa: boolean) =>
    (await http.patch<CarreraAdminDto>(`${RUTA_FACULTADES}/carreras/${id}/estado`, { activa })).data,
  habilidades: async () => (await http.get<HabilidadDto[]>('/catalogos/habilidades')).data,
  crearHabilidad: async (datos: GuardarNombreRequest) =>
    (await http.post<HabilidadDto>(RUTA_HABILIDADES, datos)).data,
  actualizarHabilidad: async (id: string, datos: GuardarNombreRequest) =>
    (await http.put<HabilidadDto>(`${RUTA_HABILIDADES}/${id}`, datos)).data,
}
