// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MiPracticaDto } from '@/shared/api/types'
import { renderEnRuta } from '@/test/render'
import { practicasApi as api } from '../api'
import { MiPracticaPage } from './MiPracticaPage'

vi.mock('../api', () => ({ practicasApi: { mias: vi.fn(), evaluarEmpresa: vi.fn() } }))

afterEach(cleanup)
beforeEach(() => vi.clearAllMocks())

const practica = (cambios: Partial<MiPracticaDto> = {}): MiPracticaDto => ({
  id: 'pr1',
  empresa: { id: 'e1', nombre: 'Soluciones Digitales HN' },
  vacante: 'Practicante de soporte técnico',
  fechaInicio: '2026-06-01',
  fechaFin: '2026-10-19',
  horasCompletadas: 480,
  estado: 'Finalizada',
  miEvaluacion: null,
  evaluacionRecibida: { calificacion: 5, comentario: 'Muy proactiva.' },
  puedeEvaluar: true,
  ...cambios,
})

describe('MiPracticaPage (HU-09)', () => {
  it('sin práctica invita a ver vacantes', async () => {
    vi.mocked(api.mias).mockResolvedValue([])
    renderEnRuta(<MiPracticaPage />)
    expect(await screen.findByText('Todavía no tiene una práctica')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ver vacantes' })).toBeTruthy()
  })

  it('en curso explica que podrá evaluar al cierre', async () => {
    vi.mocked(api.mias).mockResolvedValue([
      practica({ estado: 'EnCurso', fechaFin: null, horasCompletadas: null, evaluacionRecibida: null, puedeEvaluar: false }),
    ])
    renderEnRuta(<MiPracticaPage />)
    expect(await screen.findByText('Cuando la empresa cierre su práctica podrá evaluarla aquí.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Evaluar a la empresa' })).toBeNull()
  })

  it('finalizada: muestra lo que recibió y envía su evaluación recortada', async () => {
    vi.mocked(api.mias).mockResolvedValue([practica()])
    vi.mocked(api.evaluarEmpresa).mockResolvedValue(practica({ miEvaluacion: { calificacion: 4, comentario: 'Buen equipo.' }, puedeEvaluar: false }))
    renderEnRuta(<MiPracticaPage />)

    expect(await screen.findByText('Muy proactiva.')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Evaluar a la empresa' }))
    const dialogo = await screen.findByRole('dialog')
    const enviar = within(dialogo).getByRole('button', { name: 'Enviar evaluación' }) as HTMLButtonElement
    expect(enviar.disabled).toBe(true)

    // fireEvent: el puntero de userEvent pasa por el cálculo de posición de MUI Rating, que en jsdom da NaN.
    fireEvent.click(within(dialogo).getByLabelText('4 Stars'))
    await userEvent.type(within(dialogo).getByLabelText('Comentario (opcional)'), '  Buen equipo.  ')
    await waitFor(() => expect(enviar.disabled).toBe(false))
    await userEvent.click(enviar)

    await waitFor(() => expect(api.evaluarEmpresa).toHaveBeenCalledWith('pr1', { calificacion: 4, comentario: 'Buen equipo.' }))
  })
})
