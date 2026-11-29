import type { RouteObject } from 'react-router-dom'
import { RutaPorRol } from '@/shared/auth/RutaPorRol'
import { HabilitacionesEmpresasPage } from './pages/HabilitacionesEmpresasPage'
import { VerificacionEstudiantesPage } from './pages/VerificacionEstudiantesPage'

/** Dentro de Layout y de RutaProtegida. HU-C01 agrega aquí /coordinacion/habilitaciones. */
export const rutasPrivadas: RouteObject[] = [
  {
    element: <RutaPorRol roles={['Coordinador']} />,
    children: [
      { path: '/coordinacion/estudiantes', element: <VerificacionEstudiantesPage /> },
      { path: '/coordinacion/habilitaciones', element: <HabilitacionesEmpresasPage /> },
    ],
  },
]
