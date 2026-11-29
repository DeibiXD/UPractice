import type { ItemMenu } from '@/shared/navegacion/menu'

export const menu: ItemMenu[] = [
  {
    etiqueta: 'Habilitaciones',
    ruta: '/empresa/habilitaciones',
    roles: ['AdminEmpresa'],
    descripcion: 'Consulte y solicite habilitaciones ante universidades.',
    orden: 10,
  },
]
