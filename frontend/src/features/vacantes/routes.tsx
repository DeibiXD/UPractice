import type { RouteObject } from 'react-router-dom'
import { RutaPorRol } from '@/shared/auth/RutaPorRol'
import { EditarVacantePage } from './pages/EditarVacantePage'
import { NuevaVacantePage } from './pages/NuevaVacantePage'
import { VacantesEmpresaPage } from './pages/VacantesEmpresaPage'

/** HU-E03 y HU-E04. Dentro de Layout y de RutaProtegida; administrador y reclutadores de la empresa. */
export const rutasPrivadas: RouteObject[] = [
  {
    element: <RutaPorRol roles={['AdminEmpresa', 'Reclutador']} />,
    children: [
      { path: '/empresa/vacantes', element: <VacantesEmpresaPage /> },
      { path: '/empresa/vacantes/nueva', element: <NuevaVacantePage /> },
      { path: '/empresa/vacantes/:id/editar', element: <EditarVacantePage /> },
    ],
  },
]
