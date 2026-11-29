import { describe, expect, it } from 'vitest'
import { MENSAJE_NOMBRE_OBLIGATORIO } from '@/shared/lib/validaciones'
import { MENSAJE_ROL, esquemaCrearUsuarioEmpresa } from './usuario.schema'

const valido = {
  nombre1: ' Andrea ',
  nombre2: '',
  apellido1: 'Zelaya',
  apellido2: '',
  correo: '  RRHH@Empresa.hn ',
  rol: 'Reclutador' as const,
}

describe('esquemaCrearUsuarioEmpresa (HU-E02)', () => {
  it('acepta datos válidos y recorta los espacios exteriores', () => {
    const resultado = esquemaCrearUsuarioEmpresa.parse(valido)
    expect(resultado.nombre1).toBe('Andrea')
    expect(resultado.correo).toBe('RRHH@Empresa.hn')
    expect(resultado.nombre2).toBe('')
  })

  it('usa los mismos mensajes que el backend', () => {
    const resultado = esquemaCrearUsuarioEmpresa.safeParse({ ...valido, nombre1: 'A', rol: 'Estudiante' })
    expect(resultado.success).toBe(false)
    const errores = resultado.error!.flatten().fieldErrors
    expect(errores.nombre1).toEqual([MENSAJE_NOMBRE_OBLIGATORIO])
    expect(errores.rol).toEqual([MENSAJE_ROL])
  })

  it('el administrador de la empresa también es un rol permitido', () => {
    expect(esquemaCrearUsuarioEmpresa.safeParse({ ...valido, rol: 'AdminEmpresa' }).success).toBe(true)
  })
})
