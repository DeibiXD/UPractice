import type { ItemMenu } from '@/shared/navegacion/menu'

export const menu: ItemMenu[] = [
  {
    etiqueta: 'Solicitudes de habilitación',
    ruta: '/coordinacion/habilitaciones',
    roles: ['Coordinador'],
    descripcion: 'Aprueba o rechaza las solicitudes de habilitación de las empresas.',
    orden: 15,
  },
  {
    etiqueta: 'Verificar estudiantes',
    ruta: '/coordinacion/estudiantes',
    roles: ['Coordinador'],
    descripcion: 'Verifique o rechace los datos académicos de sus estudiantes.',
    orden: 20,
  },
]
