import { z } from 'zod'

const MENSAJE_SIGLAS = 'Las siglas deben tener entre 2 y 15 letras o números.'
const MENSAJE_DOMINIO = 'Ingrese un dominio de correo válido, sin @.'
const DOMINIO_VALIDO = /^(?=.{1,100}$)(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/

export const esquemaUniversidad = z.object({
  nombre: z.string().trim().min(1, 'Indique el nombre de la universidad.').max(150, 'El nombre no puede superar 150 caracteres.'),
  siglas: z.string().trim().min(1, MENSAJE_SIGLAS).regex(/^[A-Za-z0-9]{2,15}$/, MENSAJE_SIGLAS),
  dominioCorreo: z
    .string()
    .trim()
    .min(1, MENSAJE_DOMINIO)
    .max(100, MENSAJE_DOMINIO)
    .regex(DOMINIO_VALIDO, MENSAJE_DOMINIO),
})

export type UniversidadFormulario = z.infer<typeof esquemaUniversidad>
