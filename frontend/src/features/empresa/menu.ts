import type { ItemMenu } from '@/shared/navegacion/menu'

export const menu: ItemMenu[] = [
  {
    etiqueta: 'Habilitaciones',
    ruta: '/empresa/habilitaciones',
    roles: ['AdminEmpresa'],
    descripcion: 'Consulte y solicite habilitaciones ante universidades.',
    orden: 10,
  },
  {
    etiqueta: 'Usuarios',
    ruta: '/empresa/usuarios',
    roles: ['AdminEmpresa'],
    descripcion: 'Cree y desactive las cuentas de sus reclutadores.',
    orden: 40,
  },
]
