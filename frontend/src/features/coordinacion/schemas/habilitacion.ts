import { z } from 'zod'

export const MENSAJE_MOTIVO_RECHAZO =
  'Indique el motivo del rechazo (10 a 500 caracteres).'

export const esquemaRechazoHabilitacion = z.object({
  motivoRechazo: z
    .string()
    .trim()
    .min(10, MENSAJE_MOTIVO_RECHAZO)
    .max(500, MENSAJE_MOTIVO_RECHAZO),
})

export type RechazoHabilitacionFormulario = z.infer<typeof esquemaRechazoHabilitacion>
