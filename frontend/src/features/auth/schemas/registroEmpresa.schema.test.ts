import { describe, expect, it } from 'vitest'
import { esquemaRegistroEmpresa } from './registroEmpresa.schema'

const registroValido = {
  nombreComercial: 'Empresa Ejemplo',
  razonSocial: 'Empresa Ejemplo S.A.',
  rtn: '08011999123456',
  sector: 'Tecnología',
  sitioWeb: 'https://ejemplo.com',
  universidadesIds: ['6ee703d7-12d1-457f-860c-24c1da2f2ca0'],
  admin: {
    nombre1: 'Ana',
    nombre2: '',
    apellido1: 'López',
    apellido2: '',
    correo: 'ana@ejemplo.com',
    password: 'ClaveSegura1',
    confirmarPassword: 'ClaveSegura1',
  },
}

describe('esquemaRegistroEmpresa', () => {
  it('acepta los datos completos de empresa, administrador y universidad', () => {
    expect(esquemaRegistroEmpresa.safeParse(registroValido).success).toBe(true)
  })

  it('exige un RTN de exactamente 14 dígitos numéricos', () => {
    for (const rtn of ['0801199912345', '080119991234567', '0801199912345A']) {
      expect(esquemaRegistroEmpresa.safeParse({ ...registroValido, rtn }).success).toBe(false)
    }
  })

  it('exige al menos una universidad y no permite universidades repetidas', () => {
    expect(
      esquemaRegistroEmpresa.safeParse({ ...registroValido, universidadesIds: [] }).success,
    ).toBe(false)
    expect(
      esquemaRegistroEmpresa.safeParse({
        ...registroValido,
        universidadesIds: [...registroValido.universidadesIds, ...registroValido.universidadesIds],
      }).success,
    ).toBe(false)
  })

  it('solo acepta URLs web HTTP o HTTPS cuando se proporciona el sitio', () => {
    expect(esquemaRegistroEmpresa.safeParse({ ...registroValido, sitioWeb: '' }).success).toBe(true)
    expect(esquemaRegistroEmpresa.safeParse({ ...registroValido, sitioWeb: 'ftp://ejemplo.com' }).success).toBe(
      false,
    )
  })
})
