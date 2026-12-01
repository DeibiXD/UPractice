import type { RouteObject } from 'react-router-dom'
import { RutaPorRol } from '@/shared/auth/RutaPorRol'
import { MiPracticaPage } from './pages/MiPracticaPage'
import { PracticasEmpresaPage } from './pages/PracticasEmpresaPage'

/** Dentro de Layout y de RutaProtegida: la empresa (HU-07, HU-E08, HU-E09) y el estudiante (HU-09). */
export const rutasPrivadas: RouteObject[] = [
  {
    element: <RutaPorRol roles={['AdminEmpresa', 'Reclutador']} />,
    children: [{ path: '/empresa/practicas', element: <PracticasEmpresaPage /> }],
  },
  {
    element: <RutaPorRol roles={['Estudiante']} />,
    children: [{ path: '/estudiante/practica', element: <MiPracticaPage /> }],
  },
]
