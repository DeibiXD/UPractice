import { http } from '@/shared/api/http'
import type {
  EstadoVerificacion,
  EstudianteVerificacionDto,
  Guid,
  EstadoHabilitacion,
  HabilitacionCoordinacionDto,
  PaginaResultado,
  ResolverHabilitacionRequest,
  ResolverVerificacionRequest,
} from '@/shared/api/types'

export interface FiltroVerificacion {
  estadoVerificacion?: EstadoVerificacion
  pagina: number
  tamanoPagina: number
}

/** HU-C02 (S5.5). Solo estudiantes de la universidad del coordinador. */
export const verificacionApi = {
  listar: async (filtro: FiltroVerificacion) =>
    (await http.get<PaginaResultado<EstudianteVerificacionDto>>('/coordinacion/estudiantes', { params: filtro })).data,
  resolver: async (usuarioId: Guid, datos: ResolverVerificacionRequest) => {
    await http.patch(`/coordinacion/estudiantes/${usuarioId}/verificacion`, datos)
  },
}

export interface FiltroHabilitaciones {
  estado?: EstadoHabilitacion
}

/** HU-C01: solicitudes de habilitación dirigidas a la universidad del coordinador. */
export const habilitacionesApi = {
  listar: async (filtro: FiltroHabilitaciones) =>
    (
      await http.get<HabilitacionCoordinacionDto[]>('/coordinacion/habilitaciones', {
        params: filtro.estado ? filtro : undefined,
      })
    ).data,
  resolver: async (id: Guid, datos: ResolverHabilitacionRequest) =>
    http.patch(`/coordinacion/habilitaciones/${id}`, datos),
}
