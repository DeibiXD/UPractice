import { http } from '@/shared/api/http'
import type {
  CambiarPasswordRequest,
  LoginRequest,
  LoginResponse,
  RegistroEmpresaRequest,
  RegistroEstudianteRequest,
  UniversidadDto,
  UsuarioActualDto,
} from '@/shared/api/types'

export const authApi = {
  registrarEmpresa: async (datos: RegistroEmpresaRequest): Promise<LoginResponse> =>
    (await http.post<LoginResponse>('/auth/registro/empresa', datos)).data,

  registrarEstudiante: async (datos: RegistroEstudianteRequest): Promise<LoginResponse> =>
    (await http.post<LoginResponse>('/auth/registro/estudiante', datos)).data,

  login: async (datos: LoginRequest): Promise<LoginResponse> =>
    (await http.post<LoginResponse>('/auth/login', datos)).data,

  me: async (): Promise<UsuarioActualDto> => (await http.get<UsuarioActualDto>('/auth/me')).data,

  universidades: async (): Promise<UniversidadDto[]> =>
    (await http.get<UniversidadDto[]>('/catalogos/universidades')).data,

  /** Devuelve un token nuevo (sin la marca de contraseña temporal). */
  cambiarPassword: async (datos: CambiarPasswordRequest): Promise<LoginResponse> =>
    (await http.put<LoginResponse>('/auth/password', datos)).data,
}
