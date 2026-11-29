import { z } from 'zod'
import {
  esquemaCorreo,
  esquemaPasswordNueva,
  MENSAJE_CONFIRMAR,
  MENSAJE_NOMBRE_OBLIGATORIO,
  MENSAJE_NOMBRE_OPCIONAL,
} from '@/shared/lib/validaciones'

const SOLO_LETRAS = /^[\p{L}][\p{L} '-]*$/u
const SOLO_LETRAS_OVACIO = /^(\s*|[\p{L}][\p{L} '-]*)$/u
const MENSAJE_RTN = 'El RTN debe contener exactamente 14 dígitos numéricos.'
const MENSAJE_URL = 'Ingrese una URL válida.'

const esquemaNombreObligatorio = z
  .string()
  .min(2, MENSAJE_NOMBRE_OBLIGATORIO)
  .max(50, MENSAJE_NOMBRE_OBLIGATORIO)
  .regex(SOLO_LETRAS, MENSAJE_NOMBRE_OBLIGATORIO)

const esquemaNombreOpcional = z
  .string()
  .max(50, MENSAJE_NOMBRE_OPCIONAL)
  .regex(SOLO_LETRAS_OVACIO, MENSAJE_NOMBRE_OPCIONAL)

function esUrlWebValida(valor: string): boolean {
  if (valor.trim() === '') return true
  try {
    const url = new URL(valor)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export const esquemaRegistroEmpresa = z
  .object({
    nombreComercial: z.string().min(1, 'Ingrese el nombre comercial.').max(150, 'Máximo 150 caracteres.'),
    razonSocial: z.string().min(1, 'Ingrese la razón social.').max(150, 'Máximo 150 caracteres.'),
    rtn: z.string().regex(/^[0-9]{14}$/, MENSAJE_RTN),
    sector: z.string().min(1, 'Ingrese el sector.').max(80, 'Máximo 80 caracteres.'),
    sitioWeb: z.string().max(200, MENSAJE_URL).refine(esUrlWebValida, MENSAJE_URL),
    universidadesIds: z
      .array(z.string().uuid('Seleccione universidades válidas.'))
      .min(1, 'Seleccione al menos una universidad.')
      .refine((ids) => ids.every((id) => id !== '00000000-0000-0000-0000-000000000000'), {
        message: 'Seleccione universidades válidas.',
      })
      .refine((ids) => new Set(ids).size === ids.length, { message: 'No repita universidades.' }),
    admin: z
      .object({
        nombre1: esquemaNombreObligatorio,
        nombre2: esquemaNombreOpcional,
        apellido1: esquemaNombreObligatorio,
        apellido2: esquemaNombreOpcional,
        correo: esquemaCorreo,
        password: esquemaPasswordNueva,
        confirmarPassword: z.string(),
      })
      .refine((datos) => datos.password === datos.confirmarPassword, {
        message: MENSAJE_CONFIRMAR,
        path: ['confirmarPassword'],
      }),
  })

export type RegistroEmpresaFormulario = z.infer<typeof esquemaRegistroEmpresa>
