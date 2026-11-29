import type { ItemMenu } from '@/shared/navegacion/menu'

export const menu: ItemMenu[] = [
  {
    etiqueta: 'Universidades',
    ruta: '/admin/universidades',
    roles: ['SuperAdmin'],
    descripcion: 'Administre universidades, sus datos y su estado de actividad.',
    orden: 10,
  },
  {
    etiqueta: 'Habilidades',
    ruta: '/admin/habilidades',
    roles: ['SuperAdmin'],
    descripcion: 'Administre el catálogo compartido de habilidades.',
    orden: 15,
  },
  {
    etiqueta: 'Coordinadores',
    ruta: '/admin/coordinadores',
    roles: ['SuperAdmin'],
    descripcion: 'Cree, desactive y restablezca cuentas de coordinador.',
    orden: 20,
  },
  {
    etiqueta: 'Empresas',
    ruta: '/admin/empresas',
    roles: ['SuperAdmin'],
    descripcion: 'Supervise empresas y suspenda las que incumplan.',
    orden: 30,
  },
]
