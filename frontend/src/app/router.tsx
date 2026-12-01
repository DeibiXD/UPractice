import { createBrowserRouter } from 'react-router-dom'
import {
  rutasAutenticadas as rutasAuthAutenticadas,
  rutasPublicas as rutasAuthPublicas,
} from '@/features/auth'
import { rutasPrivadas as rutasCoordinacion } from '@/features/coordinacion'
import { rutasPrivadas as rutasCurriculums } from '@/features/curriculums'
import { rutasPrivadas as rutasAdmin } from '@/features/admin'
import { rutasPrivadas as rutasEmpresa } from '@/features/empresa'
import { rutasPrivadas as rutasInicio } from '@/features/inicio'
import { rutasPrivadas as rutasPerfil } from '@/features/perfil'
import { rutasPrivadas as rutasPostulaciones } from '@/features/postulaciones'
import { rutasPrivadas as rutasPracticas } from '@/features/practicas'
import { rutasPrivadas as rutasVacantes } from '@/features/vacantes'
import { rutasPrivadas as rutasRankings } from '@/features/rankings'
import { menu } from '@/app/menu'
import { RutaProtegida } from '@/shared/auth/RutaProtegida'
import { Layout } from '@/shared/components/Layout'
import { PaginaNoEncontrada } from '@/shared/components/PaginaNoEncontrada'

/**
 * El router solo COMPONE: cada feature exporta sus rutas desde su index.ts
 * (con su propio <RutaPorRol> cuando aplique). Para agregar una feature:
 *   1. importe sus rutas arriba, y
 *   2. agréguelas con spread donde dice "FEATURES".
 */
export const router = createBrowserRouter([
  // Públicas (sin sesión)
  ...rutasAuthPublicas,

  {
    // Todo lo de abajo exige sesión (y redirige a /cambiar-password si la contraseña es temporal)
    element: <RutaProtegida />,
    children: [
      // Autenticadas sin barra superior
      ...rutasAuthAutenticadas,

      {
        element: <Layout menu={menu} />,
        children: [
          ...rutasInicio,
          ...rutasPerfil,
          ...rutasCurriculums,
          ...rutasCoordinacion,
          ...rutasAdmin,
          ...rutasPostulaciones,
          ...rutasPracticas,
          ...rutasVacantes,
          ...rutasRankings,
          ...rutasEmpresa,
          // FEATURES: ...rutasVacantes, ...rutasEmpresa, ...rutasCoordinacion, ...
        ],
      },
    ],
  },

  { path: '*', element: <PaginaNoEncontrada /> },
])
