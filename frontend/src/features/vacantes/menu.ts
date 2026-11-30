import type { ItemMenu } from '@/shared/navegacion/menu'

export const menu: ItemMenu[] = [
  {
    etiqueta: 'Vacantes',
    ruta: '/empresa/vacantes',
    roles: ['AdminEmpresa', 'Reclutador'],
    descripcion: 'Cree, publique, pause y cierre sus vacantes.',
    orden: 5,
  },
]
