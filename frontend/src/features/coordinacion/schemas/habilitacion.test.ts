import { describe, expect, it } from 'vitest'
import {
  esquemaRechazoHabilitacion,
  MENSAJE_MOTIVO_RECHAZO,
} from './habilitacion'

describe('esquemaRechazoHabilitacion', () => {
  it('acepta motivos de 10 a 500 caracteres y recorta espacios', () => {
    expect(
      esquemaRechazoHabilitacion.parse({
        motivoRechazo: '  Documentación incompleta  ',
      }).motivoRechazo,
    ).toBe('Documentación incompleta')
  })

  it.each(['', 'corta', '   nueve   ', 'x'.repeat(501)])(
    'rechaza "%s"',
    (motivoRechazo) => {
      const resultado = esquemaRechazoHabilitacion.safeParse({ motivoRechazo })
      expect(resultado.success).toBe(false)
      expect(resultado.error?.issues[0].message).toBe(MENSAJE_MOTIVO_RECHAZO)
    },
  )
})
