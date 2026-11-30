import type { ItemMenu } from '@/shared/navegacion/menu'

export const menu: ItemMenu[] = [
  {
    etiqueta: 'Prácticas',
    ruta: '/empresa/practicas',
    roles: ['AdminEmpresa', 'Reclutador'],
    descripcion: 'Cierre las prácticas, evalúe a sus practicantes e indique si los contrató.',
    orden: 40,
  },
]
