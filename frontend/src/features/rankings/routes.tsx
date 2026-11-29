import type { RouteObject } from 'react-router-dom'
import { RankingsPage } from './pages/RankingsPage'

/** Dentro de Layout y de RutaProtegida: cualquier usuario con sesión ve los rankings. */
export const rutasPrivadas: RouteObject[] = [{ path: '/rankings', element: <RankingsPage /> }]
