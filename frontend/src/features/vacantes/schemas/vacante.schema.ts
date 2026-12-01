import { z } from 'zod'
import type { ActualizarVacanteRequest, Modalidad, VacanteEmpresaDto } from '@/shared/api/types'
import { hoyHonduras } from '@/shared/lib/fechas'

// Mismos textos que MensajesVacantes (backend) y docs/mensajes-validacion.md.
export const MENSAJES_VACANTE = {
  titulo: 'El título debe tener entre 5 y 120 caracteres.',
  descripcion: 'La descripción debe tener entre 30 y 4000 caracteres.',
  ubicacion: 'Debe tener entre 2 y 120 caracteres.',
  modalidad: 'Seleccione una modalidad.',
  cupos: 'Los cupos deben estar entre 1 y 50.',
  indiceMinimo: 'El índice mínimo debe estar entre 0 y 100.',
  fechaCierre: 'La fecha de cierre debe ser posterior a hoy.',
  carreras: 'Seleccione al menos una carrera.',
} as const

const MODALIDADES: Modalidad[] = ['Presencial', 'Remota', 'Hibrida']

const entreLongitudes = (min: number, max: number, mensaje: string) =>
  z.string().refine((valor) => valor.trim().length >= min && valor.trim().length <= max, mensaje)

/**
 * HU-E03: simétrico con DatosVacanteValidator. Los números llegan como texto desde los campos y se convierten
 * al enviar (ver aRequest). "Posterior a hoy" usa la fecha de Honduras, igual que IFechaHonduras.
 */
export const esquemaVacante = z.object({
  titulo: entreLongitudes(5, 120, MENSAJES_VACANTE.titulo),
  descripcion: entreLongitudes(30, 4000, MENSAJES_VACANTE.descripcion),
  ubicacion: entreLongitudes(2, 120, MENSAJES_VACANTE.ubicacion),
  modalidad: z.string().refine((valor) => (MODALIDADES as string[]).includes(valor), MENSAJES_VACANTE.modalidad),
  cupos: z.string().refine((valor) => /^\d+$/.test(valor.trim()) && Number(valor) >= 1 && Number(valor) <= 50, MENSAJES_VACANTE.cupos),
  remunerada: z.boolean(),
  indiceMinimo: z
    .string()
    .refine(
      (valor) => valor.trim() === '' || (/^\d{1,3}(\.\d{1,2})?$/.test(valor.trim()) && Number(valor) <= 100),
      MENSAJES_VACANTE.indiceMinimo,
    ),
  fechaCierre: z.string().refine((valor) => valor !== '' && valor > hoyHonduras(), MENSAJES_VACANTE.fechaCierre),
  carrerasIds: z.array(z.string()).min(1, MENSAJES_VACANTE.carreras),
  habilidades: z.array(z.object({ habilidadId: z.string(), esRequerida: z.boolean() })),
})
export type VacanteFormulario = z.infer<typeof esquemaVacante>

export const VACANTE_VACIA: VacanteFormulario = {
  titulo: '',
  descripcion: '',
  ubicacion: '',
  modalidad: '',
  cupos: '1',
  remunerada: true,
  indiceMinimo: '',
  fechaCierre: '',
  carrerasIds: [],
  habilidades: [],
}

/** Del formulario al contrato: textos recortados y números convertidos. */
export function aRequest(datos: VacanteFormulario): ActualizarVacanteRequest {
  return {
    titulo: datos.titulo.trim(),
    descripcion: datos.descripcion.trim(),
    ubicacion: datos.ubicacion.trim(),
    modalidad: datos.modalidad as Modalidad,
    cupos: Number(datos.cupos),
    remunerada: datos.remunerada,
    indiceMinimo: datos.indiceMinimo.trim() === '' ? null : Number(datos.indiceMinimo),
    fechaCierre: datos.fechaCierre,
    carrerasIds: datos.carrerasIds,
    habilidades: datos.habilidades,
  }
}

/** De la vacante guardada al formulario de edición. */
export function aFormulario(v: VacanteEmpresaDto): VacanteFormulario {
  return {
    titulo: v.titulo,
    descripcion: v.descripcion,
    ubicacion: v.ubicacion,
    modalidad: v.modalidad,
    cupos: String(v.cupos),
    remunerada: v.remunerada,
    indiceMinimo: v.indiceMinimo === null ? '' : String(v.indiceMinimo),
    fechaCierre: v.fechaCierre,
    carrerasIds: v.carreras.map((c) => c.id),
    habilidades: v.habilidades.map((h) => ({ habilidadId: h.id, esRequerida: h.esRequerida })),
  }
}
