import { z } from 'zod'
import { esquemaCorreoRecortado, esquemaNombreObligatorio, esquemaNombreOpcional } from '@/shared/lib/validaciones'

// Mismo texto que CrearUsuarioEmpresaValidator (backend) y docs/mensajes-validacion.md.
export const MENSAJE_ROL = 'Seleccione un rol permitido.'

/** HU-E02: simétrico con CrearUsuarioEmpresaValidator. La contraseña temporal la genera el servidor. */
export const esquemaCrearUsuarioEmpresa = z.object({
  nombre1: esquemaNombreObligatorio,
  nombre2: esquemaNombreOpcional,
  apellido1: esquemaNombreObligatorio,
  apellido2: esquemaNombreOpcional,
  correo: esquemaCorreoRecortado,
  rol: z.enum(['Reclutador', 'AdminEmpresa'], { error: MENSAJE_ROL }),
})
export type CrearUsuarioEmpresaFormulario = z.infer<typeof esquemaCrearUsuarioEmpresa>
