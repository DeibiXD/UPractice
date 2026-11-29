import type { ItemMenu } from '@/shared/navegacion/menu'

export const menu: ItemMenu[] = [
  {
    etiqueta: 'Rankings',
    ruta: '/rankings',
    roles: ['Estudiante', 'AdminEmpresa', 'Reclutador', 'Coordinador', 'SuperAdmin'],
    descripcion: 'Empresas y universidades mejor evaluadas al terminar las prácticas.',
    orden: 90,
  },
]
