import { http } from '@/shared/api/http'
import type {
  CrearUsuarioEmpresaRequest,
  CuentaCreadaDto,
  Guid,
  HabilitacionDto,
  SolicitarHabilitacionRequest,
  UniversidadDto,
  UsuarioEmpresaDto,
} from '@/shared/api/types'

export const empresaApi = {
  listarHabilitaciones: async () =>
    (await http.get<HabilitacionDto[]>('/empresa/habilitaciones')).data,

  universidadesActivas: async () =>
    (await http.get<UniversidadDto[]>('/catalogos/universidades')).data,

  solicitarHabilitacion: async (datos: SolicitarHabilitacionRequest) =>
    (await http.post<HabilitacionDto>('/empresa/habilitaciones', datos)).data,

  // ----- HU-E02: usuarios de la empresa (solo AdminEmpresa) -----
  usuarios: async () => (await http.get<UsuarioEmpresaDto[]>('/empresa/usuarios')).data,

  /** Devuelve la contraseña temporal, que solo se muestra una vez. */
  crearUsuario: async (datos: CrearUsuarioEmpresaRequest) =>
    (await http.post<CuentaCreadaDto>('/empresa/usuarios', datos)).data,

  cambiarEstadoUsuario: async (id: Guid, activo: boolean) => {
    await http.patch(`/empresa/usuarios/${id}/estado`, { activo })
  },
}
