import { http } from '@/shared/api/http'
import type {
  ActualizarVacanteRequest,
  CambiarEstadoVacanteRequest,
  CarreraDto,
  CrearVacanteRequest,
  EstadoVacante,
  Guid,
  HabilidadDto,
  HabilitacionDto,
  PaginaResultado,
  VacanteEmpresaDto,
} from '@/shared/api/types'

/** HU-E03 y HU-E04: vacantes de la empresa del token. Una vacante ajena responde 404. */
export const vacantesApi = {
  listar: async (estado: EstadoVacante | undefined, pagina: number, tamanoPagina = 10) =>
    (await http.get<PaginaResultado<VacanteEmpresaDto>>('/empresa/vacantes', { params: { estado, pagina, tamanoPagina } }))
      .data,

  obtener: async (id: Guid) => (await http.get<VacanteEmpresaDto>(`/empresa/vacantes/${id}`)).data,

  crear: async (datos: CrearVacanteRequest) => (await http.post<VacanteEmpresaDto>('/empresa/vacantes', datos)).data,

  actualizar: async (id: Guid, datos: ActualizarVacanteRequest) =>
    (await http.put<VacanteEmpresaDto>(`/empresa/vacantes/${id}`, datos)).data,

  /** Responde 204: la lista se vuelve a pedir para ver el estado nuevo. */
  cambiarEstado: async (id: Guid, datos: CambiarEstadoVacanteRequest) => {
    await http.patch(`/empresa/vacantes/${id}/estado`, datos)
  },

  // ----- Catálogos para el formulario -----
  /** Habilitaciones de la empresa: solo las Aprobadas permiten elegir carreras de esa universidad. */
  habilitaciones: async () => (await http.get<HabilitacionDto[]>('/empresa/habilitaciones')).data,

  /** Carreras activas de todas las universidades activas; el formulario deja solo las de universidades aprobadas. */
  carreras: async () => (await http.get<CarreraDto[]>('/catalogos/carreras')).data,

  habilidades: async () => (await http.get<HabilidadDto[]>('/catalogos/habilidades')).data,
}
