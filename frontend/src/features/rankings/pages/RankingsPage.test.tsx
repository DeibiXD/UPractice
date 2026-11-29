// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ReputacionEmpresa } from '@/shared/components/Calificacion'
import { formatearPromedio, textoEvaluaciones } from '@/shared/lib/formatos'
import { renderEnRuta } from '@/test/render'
import { rankingsApi as api } from '../api'
import { RankingsPage } from './RankingsPage'

vi.mock('../api', () => ({ rankingsApi: { empresas: vi.fn(), universidades: vi.fn() } }))

afterEach(cleanup)
beforeEach(() => vi.clearAllMocks())

describe('RankingsPage', () => {
  it('muestra el ranking de empresas y, al cambiar de pestaña, el de universidades', async () => {
    vi.mocked(api.empresas).mockResolvedValue([
      { posicion: 1, id: 'e1', nombre: 'Soluciones Digitales HN', sector: 'Tecnología', promedio: 4.5, totalEvaluaciones: 2 },
      { posicion: 2, id: 'e2', nombre: 'Finanzas Centroamérica', sector: 'Servicios financieros', promedio: 3.5, totalEvaluaciones: 1 },
    ])
    vi.mocked(api.universidades).mockResolvedValue([
      { posicion: 1, id: 'u1', nombre: 'Universidad Nacional Autónoma de Honduras', siglas: 'UNAH', promedio: 4, totalEvaluaciones: 3 },
    ])
    renderEnRuta(<RankingsPage />)

    const primera = (await screen.findByText('Soluciones Digitales HN')).closest('tr') as HTMLElement
    expect(within(primera).getByText('1')).toBeTruthy()
    expect(within(primera).getByText('4.5')).toBeTruthy()
    expect(within(primera).getByText('(2 evaluaciones)')).toBeTruthy()
    const segunda = screen.getByText('Finanzas Centroamérica').closest('tr') as HTMLElement
    expect(within(segunda).getByText('(1 evaluación)')).toBeTruthy()
    expect(api.universidades).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('tab', { name: 'Universidades' }))
    const unah = (await screen.findByText('UNAH')).closest('tr') as HTMLElement
    expect(within(unah).getByText('4.0')).toBeTruthy()
  })

  it('sin evaluaciones explica cuándo aparecen las empresas', async () => {
    vi.mocked(api.empresas).mockResolvedValue([])
    renderEnRuta(<RankingsPage />)
    expect(await screen.findByText('Todavía no hay empresas evaluadas')).toBeTruthy()
  })
})

describe('Calificación y reputación', () => {
  it('formatea el promedio y la cantidad', () => {
    expect(formatearPromedio(4)).toBe('4.0')
    expect(formatearPromedio(3.46)).toBe('3.5')
    expect(textoEvaluaciones(1)).toBe('1 evaluación')
    expect(textoEvaluaciones(5)).toBe('5 evaluaciones')
  })

  it('sin evaluaciones no muestra estrellas en cero', () => {
    render(<ReputacionEmpresa reputacion={{ promedio: null, totalEvaluaciones: 0 }} />)
    expect(screen.getByText('Sin evaluaciones de practicantes todavía')).toBeTruthy()
    expect(screen.queryByRole('img')).toBeNull()
  })
})
