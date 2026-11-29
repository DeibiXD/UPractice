import { http } from '@/shared/api/http'
import type { RankingEmpresaDto, RankingUniversidadDto } from '@/shared/api/types'

export const rankingsApi = {
  empresas: async () => (await http.get<RankingEmpresaDto[]>('/rankings/empresas')).data,
  universidades: async () => (await http.get<RankingUniversidadDto[]>('/rankings/universidades')).data,
}
