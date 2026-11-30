import { describe, expect, it } from 'vitest'
import {
  esquemaContratacion,
  esquemaEvaluar,
  esquemaFinalizarPractica,
  MENSAJE_CALIFICACION,
  MENSAJE_COMENTARIO,
  MENSAJE_CONTRATACION,
  MENSAJE_FECHA_FIN,
  MENSAJE_HORAS,
} from './practicas'

const mensajes = (resultado: { success: boolean; error?: { issues: { message: string }[] } }) =>
  resultado.error?.issues.map((i) => i.message) ?? []

describe('esquemas de prácticas', () => {
  it('cierre: pide fecha y horas enteras de 1 a 2000', () => {
    expect(esquemaFinalizarPractica.safeParse({ fechaFin: '2026-11-20', horasCompletadas: '480' }).success).toBe(true)
    expect(mensajes(esquemaFinalizarPractica.safeParse({ fechaFin: '', horasCompletadas: '' }))).toEqual([
      MENSAJE_FECHA_FIN,
      MENSAJE_HORAS,
    ])
    for (const horas of ['0', '2001', '12.5', '-3', 'abc']) {
      expect(esquemaFinalizarPractica.safeParse({ fechaFin: '2026-11-20', horasCompletadas: horas }).success).toBe(false)
    }
    expect(esquemaFinalizarPractica.safeParse({ fechaFin: '2026-11-20', horasCompletadas: '2000' }).success).toBe(true)
  })

  it('evaluación: calificación de 1 a 5 y comentario de hasta 1000 caracteres', () => {
    expect(esquemaEvaluar.safeParse({ calificacion: 5, comentario: '' }).success).toBe(true)
    expect(mensajes(esquemaEvaluar.safeParse({ calificacion: null, comentario: '' }))).toEqual([MENSAJE_CALIFICACION])
    expect(esquemaEvaluar.safeParse({ calificacion: 0, comentario: '' }).success).toBe(false)
    expect(esquemaEvaluar.safeParse({ calificacion: 6, comentario: '' }).success).toBe(false)
    expect(esquemaEvaluar.safeParse({ calificacion: 3, comentario: 'x'.repeat(1000) }).success).toBe(true)
    expect(mensajes(esquemaEvaluar.safeParse({ calificacion: 3, comentario: 'x'.repeat(1001) }))).toEqual([MENSAJE_COMENTARIO])
    // Como en el backend, los espacios exteriores no cuentan (el comentario se envía recortado).
    expect(esquemaEvaluar.safeParse({ calificacion: 3, comentario: '  ' + 'x'.repeat(1000) + '  ' }).success).toBe(true)
  })

  it('contratación: exige elegir sí o no', () => {
    expect(esquemaContratacion.safeParse({ contratado: 'si' }).success).toBe(true)
    expect(esquemaContratacion.safeParse({ contratado: 'no' }).success).toBe(true)
    expect(mensajes(esquemaContratacion.safeParse({ contratado: '' }))).toEqual([MENSAJE_CONTRATACION])
  })
})
