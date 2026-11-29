import type { RouteObject } from 'react-router-dom'
import { RutaPorRol } from '@/shared/auth/RutaPorRol'
import { HabilitacionesPage } from './pages/HabilitacionesPage'
import { UsuariosEmpresaPage } from './pages/UsuariosEmpresaPage'

export const rutasPrivadas: RouteObject[] = [
  {
    element: <RutaPorRol roles={['AdminEmpresa']} />,
    children: [
      { path: '/empresa/habilitaciones', element: <HabilitacionesPage /> },
      { path: '/empresa/usuarios', element: <UsuariosEmpresaPage /> },
    ],
  },
]
