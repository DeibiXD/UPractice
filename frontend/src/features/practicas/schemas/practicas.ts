import { z } from 'zod'

// Mismos textos que docs/mensajes-validacion.md y los validadores de Application/Features/Practicas.

export const MENSAJE_FECHA_FIN = 'Indique la fecha de cierre.'
export const MENSAJE_HORAS = 'Indique las horas completadas (1 a 2000).'
export const MENSAJE_CALIFICACION = 'Califique de 1 a 5.'
export const MENSAJE_COMENTARIO = 'Máximo 1000 caracteres.'
export const MENSAJE_CONTRATACION = 'Indique si contrató al practicante.'

export const HORAS_MAXIMAS = 2000
export const COMENTARIO_MAXIMO = 1000

export const esquemaFinalizarPractica = z.object({
  fechaFin: z.string().min(1, MENSAJE_FECHA_FIN),
  horasCompletadas: z
    .string()
    .refine((valor) => /^\d+$/.test(valor.trim()) && Number(valor) >= 1 && Number(valor) <= HORAS_MAXIMAS, MENSAJE_HORAS),
})
export type FinalizarPracticaFormulario = z.infer<typeof esquemaFinalizarPractica>

export const esquemaEvaluar = z.object({
  calificacion: z
    .number()
    .nullable()
    .refine((valor) => valor !== null && Number.isInteger(valor) && valor >= 1 && valor <= 5, MENSAJE_CALIFICACION),
  // Igual que el backend: se cuenta sin los espacios exteriores (el comentario se envía recortado).
  comentario: z.string().refine((valor) => valor.trim().length <= COMENTARIO_MAXIMO, MENSAJE_COMENTARIO),
})
export type EvaluarFormulario = z.infer<typeof esquemaEvaluar>

export const esquemaContratacion = z.object({
  contratado: z.string().refine((valor) => ['si', 'no'].includes(valor), MENSAJE_CONTRATACION),
})
export type ContratacionFormulario = z.infer<typeof esquemaContratacion>
