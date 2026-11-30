import { http } from '@/shared/api/http'
import type {
  EstadoPractica,
  EvaluarRequest,
  FinalizarPracticaRequest,
  Guid,
  MiPracticaDto,
  PracticaEmpresaDto,
  RegistrarContratacionRequest,
} from '@/shared/api/types'

/** Rutas de las prácticas de la empresa (HU-07, HU-E08, HU-E09). Una práctica de otra empresa responde 404. */
export const practicasApi = {
  listar: async (estado?: EstadoPractica) =>
    (await http.get<PracticaEmpresaDto[]>('/empresa/practicas', { params: estado ? { estado } : undefined })).data,

  finalizar: async (id: Guid, datos: FinalizarPracticaRequest) =>
    (await http.post<PracticaEmpresaDto>(`/empresa/practicas/${id}/finalizar`, datos)).data,

  evaluar: async (id: Guid, datos: EvaluarRequest) =>
    (await http.post<PracticaEmpresaDto>(`/empresa/practicas/${id}/evaluacion`, datos)).data,

  registrarContratacion: async (id: Guid, datos: RegistrarContratacionRequest) =>
    (await http.post<PracticaEmpresaDto>(`/empresa/practicas/${id}/contratacion`, datos)).data,

  // ----- Estudiante (HU-09) -----
  /** Su práctica: como máximo una, porque solo puede aceptar una oferta. */
  mias: async () => (await http.get<MiPracticaDto[]>('/estudiantes/me/practicas')).data,

  evaluarEmpresa: async (id: Guid, datos: EvaluarRequest) =>
    (await http.post<MiPracticaDto>(`/estudiantes/me/practicas/${id}/evaluacion`, datos)).data,
}
