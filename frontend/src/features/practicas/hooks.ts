import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  EstadoPractica,
  EvaluarRequest,
  FinalizarPracticaRequest,
  Guid,
  RegistrarContratacionRequest,
} from '@/shared/api/types'
import { practicasApi as api } from './api'

export const usePracticasEmpresa = (estado?: EstadoPractica) =>
  useQuery({ queryKey: ['practicas', 'lista', estado ?? 'todas'], queryFn: () => api.listar(estado) })

/** Cada cambio devuelve la práctica actualizada; se recargan las listas para que todos los filtros queden al día. */
function useInvalidar() {
  const cliente = useQueryClient()
  return () => cliente.invalidateQueries({ queryKey: ['practicas'] })
}

export function useFinalizarPractica() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, datos }: { id: Guid; datos: FinalizarPracticaRequest }) => api.finalizar(id, datos),
    onSuccess: invalidar,
  })
}

export function useEvaluarPracticante() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, datos }: { id: Guid; datos: EvaluarRequest }) => api.evaluar(id, datos),
    onSuccess: invalidar,
  })
}

export function useRegistrarContratacion() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, datos }: { id: Guid; datos: RegistrarContratacionRequest }) =>
      api.registrarContratacion(id, datos),
    onSuccess: invalidar,
  })
}
