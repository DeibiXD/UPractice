import type { RouteObject } from 'react-router-dom'
import { RutaPorRol } from '@/shared/auth/RutaPorRol'
import { PracticasEmpresaPage } from './pages/PracticasEmpresaPage'

/** Dentro de Layout y de RutaProtegida; solo la empresa. */
export const rutasPrivadas: RouteObject[] = [
  {
    element: <RutaPorRol roles={['AdminEmpresa', 'Reclutador']} />,
    children: [{ path: '/empresa/practicas', element: <PracticasEmpresaPage /> }],
  },
]
