import type { RouteObject } from 'react-router-dom'
import { RutaPorRol } from '@/shared/auth/RutaPorRol'
import { CoordinadoresPage } from './pages/CoordinadoresPage'
import { EmpresasPage } from './pages/EmpresasPage'
import { FacultadesPage } from './pages/FacultadesPage'
import { HabilidadesPage } from './pages/HabilidadesPage'
import { UniversidadesPage } from './pages/UniversidadesPage'

/** Dentro de Layout y de RutaProtegida. */
export const rutasPrivadas: RouteObject[] = [
  {
    element: <RutaPorRol roles={['SuperAdmin']} />,
    children: [
      { path: '/admin/universidades', element: <UniversidadesPage /> },
      { path: '/admin/universidades/:id/facultades', element: <FacultadesPage /> },
      { path: '/admin/habilidades', element: <HabilidadesPage /> },
      { path: '/admin/coordinadores', element: <CoordinadoresPage /> },
      { path: '/admin/empresas', element: <EmpresasPage /> },
    ],
  },
]
