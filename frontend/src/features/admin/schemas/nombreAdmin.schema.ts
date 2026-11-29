import { z } from 'zod'

const nombresEntidad = {
  facultad: 'facultad',
  carrera: 'carrera',
  habilidad: 'habilidad',
} as const

export function crearEsquemaNombreAdmin(entidad: keyof typeof nombresEntidad) {
  const mensaje = `El nombre de la ${nombresEntidad[entidad]} es obligatorio y no debe exceder 150 caracteres.`
  return z.object({
    nombre: z
      .string()
      .transform((nombre) => nombre.split(/\s+/).filter(Boolean).join(' '))
      .pipe(z.string().min(1, mensaje).max(150, mensaje)),
  })
}

export type NombreAdminFormulario = z.infer<ReturnType<typeof crearEsquemaNombreAdmin>>
