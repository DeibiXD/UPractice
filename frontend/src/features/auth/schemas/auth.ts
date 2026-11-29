import { z } from 'zod'
import {
  esquemaCorreo,
  esquemaPasswordNueva,
  MENSAJE_CONFIRMAR,
  MENSAJE_NOMBRE_OBLIGATORIO,
  MENSAJE_NOMBRE_OPCIONAL,
} from '@/shared/lib/validaciones'

// Mismos textos que backend/.../Features/Auth/Validadores.cs

export const esquemaLogin = z.object({
  correo: esquemaCorreo,
  password: z.string().min(1, 'Ingrese su contraseña.'),
})
export type LoginFormulario = z.infer<typeof esquemaLogin>

const SOLO_LETRAS = /^[\p{L}][\p{L} '-]*$/u
const SOLO_LETRAS_OVACIO = /^(\s*|[\p{L}][\p{L} '-]*)$/u

export const esquemaRegistroEstudiante = z
  .object({
    nombre1: z
      .string()
      .min(2, MENSAJE_NOMBRE_OBLIGATORIO)
      .max(50, MENSAJE_NOMBRE_OBLIGATORIO)
      .regex(SOLO_LETRAS, MENSAJE_NOMBRE_OBLIGATORIO),
    nombre2: z.string().max(50, MENSAJE_NOMBRE_OPCIONAL).regex(SOLO_LETRAS_OVACIO, MENSAJE_NOMBRE_OPCIONAL),
    apellido1: z
      .string()
      .min(2, MENSAJE_NOMBRE_OBLIGATORIO)
      .max(50, MENSAJE_NOMBRE_OBLIGATORIO)
      .regex(SOLO_LETRAS, MENSAJE_NOMBRE_OBLIGATORIO),
    apellido2: z.string().max(50, MENSAJE_NOMBRE_OPCIONAL).regex(SOLO_LETRAS_OVACIO, MENSAJE_NOMBRE_OPCIONAL),
    correo: esquemaCorreo,
    password: esquemaPasswordNueva,
    confirmarPassword: z.string(),
  })
  .refine((datos) => datos.password === datos.confirmarPassword, {
    message: MENSAJE_CONFIRMAR,
    path: ['confirmarPassword'],
  })
export type RegistroEstudianteFormulario = z.infer<typeof esquemaRegistroEstudiante>

export const esquemaCambiarPassword = z
  .object({
    passwordActual: z.string().min(1, 'Ingrese su contraseña actual.'),
    passwordNuevo: esquemaPasswordNueva,
    confirmarPassword: z.string(),
  })
  .refine((datos) => datos.passwordNuevo === datos.confirmarPassword, {
    message: MENSAJE_CONFIRMAR,
    path: ['confirmarPassword'],
  })
export type CambiarPasswordFormulario = z.infer<typeof esquemaCambiarPassword>
