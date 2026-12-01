import type { ItemMenu } from '@/shared/navegacion/menu'

export const menu: ItemMenu[] = [
  {
    etiqueta: 'Prácticas',
    ruta: '/empresa/practicas',
    roles: ['AdminEmpresa', 'Reclutador'],
    descripcion: 'Cierre las prácticas, evalúe a sus practicantes e indique si los contrató.',
    orden: 40,
  },
  {
    etiqueta: 'Mi práctica',
    ruta: '/estudiante/practica',
    roles: ['Estudiante'],
    descripcion: 'Vea su práctica y evalúe a la empresa al terminar.',
    orden: 30,
  },
]
