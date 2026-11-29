import { z } from 'zod'

export const esquemaSolicitarHabilitacion = z.object({
  universidadId: z
    .string()
    .uuid('Seleccione una universidad válida.')
    .refine((id) => id !== '00000000-0000-0000-0000-000000000000', 'Seleccione una universidad válida.'),
})

export type SolicitarHabilitacionFormulario = z.infer<typeof esquemaSolicitarHabilitacion>
