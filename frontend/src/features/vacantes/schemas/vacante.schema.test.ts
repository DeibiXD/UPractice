import { describe, expect, it } from 'vitest'
import { hoyHonduras } from '@/shared/lib/fechas'
import { accionesVacante, sePuedeEditar } from '../lib/acciones'
import { MENSAJES_VACANTE, VACANTE_VACIA, aRequest, esquemaVacante, type VacanteFormulario } from './vacante.schema'

const manana = () => {
  const [a, m, d] = hoyHonduras().split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, d + 1)).toISOString().slice(0, 10)
}

const valida = (): VacanteFormulario => ({
  ...VACANTE_VACIA,
  titulo: '  Practicante de soporte  ',
  descripcion: 'Atención de incidencias, documentación y mantenimiento de equipos.',
  ubicacion: 'Tegucigalpa',
  modalidad: 'Presencial',
  cupos: '2',
  indiceMinimo: '75.5',
  fechaCierre: manana(),
  carrerasIds: ['c1'],
  habilidades: [{ habilidadId: 'h1', esRequerida: true }],
})

const mensajes = (datos: VacanteFormulario) => {
  const r = esquemaVacante.safeParse(datos)
  return r.success ? {} : r.error.flatten().fieldErrors
}

describe('esquemaVacante (HU-E03)', () => {
  it('acepta una vacante válida y la convierte al contrato', () => {
    expect(esquemaVacante.safeParse(valida()).success).toBe(true)
    expect(aRequest(valida())).toEqual({
      titulo: 'Practicante de soporte',
      descripcion: 'Atención de incidencias, documentación y mantenimiento de equipos.',
      ubicacion: 'Tegucigalpa',
      modalidad: 'Presencial',
      cupos: 2,
      remunerada: true,
      indiceMinimo: 75.5,
      fechaCierre: manana(),
      carrerasIds: ['c1'],
      habilidades: [{ habilidadId: 'h1', esRequerida: true }],
    })
    expect(aRequest({ ...valida(), indiceMinimo: '  ' }).indiceMinimo).toBeNull()
  })

  it('usa los mismos mensajes que el backend', () => {
    const errores = mensajes({
      ...VACANTE_VACIA,
      titulo: 'Hola',
      descripcion: 'corta',
      ubicacion: 'X',
      cupos: '51',
      indiceMinimo: '100.5',
      fechaCierre: hoyHonduras(),
    })
    expect(errores.titulo).toEqual([MENSAJES_VACANTE.titulo])
    expect(errores.descripcion).toEqual([MENSAJES_VACANTE.descripcion])
    expect(errores.ubicacion).toEqual([MENSAJES_VACANTE.ubicacion])
    expect(errores.modalidad).toEqual([MENSAJES_VACANTE.modalidad])
    expect(errores.cupos).toEqual([MENSAJES_VACANTE.cupos])
    expect(errores.indiceMinimo).toEqual([MENSAJES_VACANTE.indiceMinimo])
    expect(errores.fechaCierre).toEqual([MENSAJES_VACANTE.fechaCierre])
    expect(errores.carrerasIds).toEqual([MENSAJES_VACANTE.carreras])
  })

  it('los cupos son enteros y el índice admite hasta dos decimales', () => {
    expect(mensajes({ ...valida(), cupos: '1.5' }).cupos).toEqual([MENSAJES_VACANTE.cupos])
    expect(mensajes({ ...valida(), indiceMinimo: '80.125' }).indiceMinimo).toEqual([MENSAJES_VACANTE.indiceMinimo])
    expect(esquemaVacante.safeParse({ ...valida(), indiceMinimo: '0' }).success).toBe(true)
  })
})

describe('acciones de la vacante (HU-E04, §3.6)', () => {
  it('sigue la máquina de estados del backend', () => {
    expect(accionesVacante('Borrador').map((a) => a.etiqueta)).toEqual(['Publicar'])
    expect(accionesVacante('Publicada').map((a) => a.etiqueta)).toEqual(['Pausar', 'Cerrar'])
    expect(accionesVacante('Pausada').map((a) => a.etiqueta)).toEqual(['Reanudar', 'Cerrar'])
    expect(accionesVacante('Cerrada')).toEqual([])
    expect(accionesVacante('Pausada').find((a) => a.etiqueta === 'Reanudar')?.destino).toBe('Publicada')
  })

  it('solo se edita en Borrador o Pausada', () => {
    expect(['Borrador', 'Publicada', 'Pausada', 'Cerrada'].filter((e) => sePuedeEditar(e as never))).toEqual(['Borrador', 'Pausada'])
  })
})
