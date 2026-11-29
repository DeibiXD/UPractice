import { describe, expect, it } from 'vitest'
import { crearEsquemaNombreAdmin } from './nombreAdmin.schema'

describe('esquemas de nombre administrativo', () => {
  it('normaliza espacios antes de validar y guardar el nombre', () => {
    expect(crearEsquemaNombreAdmin('facultad').parse({ nombre: '  Ciencias   Aplicadas ' }).nombre)
      .toBe('Ciencias Aplicadas')
  })

  it('acepta un nombre normalizado de hasta 150 caracteres', () => {
    expect(crearEsquemaNombreAdmin('carrera').parse({ nombre: 'x'.repeat(150) }).nombre).toHaveLength(150)
  })

  it.each(['', '   ', 'x'.repeat(151)])('rechaza el nombre "%s"', (nombre) => {
    expect(crearEsquemaNombreAdmin('habilidad').safeParse({ nombre }).success).toBe(false)
  })
})
