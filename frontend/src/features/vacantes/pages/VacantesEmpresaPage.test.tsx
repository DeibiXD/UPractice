// @vitest-environment jsdom
import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { PaginaResultado, VacanteEmpresaDto } from '@/shared/api/types'
import { vacanteEmpresa } from '@/test/fixtures'
import { renderEnRuta } from '@/test/render'
import { vacantesApi as api } from '../api'
import { VacantesEmpresaPage } from './VacantesEmpresaPage'

vi.mock('../api', () => ({ vacantesApi: { listar: vi.fn(), cambiarEstado: vi.fn() } }))

afterEach(cleanup)
beforeEach(() => vi.clearAllMocks())

const pagina = (items: VacanteEmpresaDto[]): PaginaResultado<VacanteEmpresaDto> => ({
  items,
  pagina: 1,
  tamanoPagina: 10,
  totalRegistros: items.length,
  totalPaginas: 1,
})

const montar = () =>
  renderEnRuta(<VacantesEmpresaPage />, {
    patron: '/empresa/vacantes',
    ubicacion: '/empresa/vacantes',
    destinos: [
      { path: '/empresa/vacantes/nueva', texto: 'NUEVA VACANTE' },
      { path: '/empresa/vacantes/:id/editar', texto: 'EDITAR VACANTE' },
    ],
  })

const fila = async (titulo: string) => (await screen.findByText(titulo)).closest('tr') as HTMLElement

describe('VacantesEmpresaPage (HU-E04)', () => {
  it('cada estado ofrece solo sus acciones y el conteo de postulaciones', async () => {
    vi.mocked(api.listar).mockResolvedValue(
      pagina([
        vacanteEmpresa({ id: 'b', titulo: 'Borrador de soporte', estado: 'Borrador', totalPostulaciones: 0, postulacionesPorEstado: {} }),
        vacanteEmpresa({ id: 'p', titulo: 'Desarrollador Web', estado: 'Publicada' }),
        vacanteEmpresa({ id: 'z', titulo: 'Analista pausada', estado: 'Pausada', totalPostulaciones: 0, postulacionesPorEstado: {} }),
        vacanteEmpresa({ id: 'c', titulo: 'Vencida', estado: 'Cerrada', totalPostulaciones: 0, postulacionesPorEstado: {} }),
      ]),
    )
    montar()

    const botones = (f: HTMLElement) => [...f.querySelectorAll('button, a')].map((b) => b.textContent)
    expect(botones(await fila('Borrador de soporte'))).toEqual(['Editar', 'Publicar'])
    const publicada = await fila('Desarrollador Web')
    expect(botones(publicada)).toEqual(['Pausar', 'Cerrar', 'Postulantes'])
    expect(within(publicada).getByText('Enviadas: 2')).toBeTruthy()
    expect(botones(await fila('Analista pausada'))).toEqual(['Editar', 'Reanudar', 'Cerrar'])
    expect(botones(await fila('Vencida'))).toEqual([])
  })

  it('publicar se aplica directo y cerrar pide confirmación', async () => {
    vi.mocked(api.listar).mockResolvedValue(
      pagina([
        vacanteEmpresa({ id: 'b', titulo: 'Borrador de soporte', estado: 'Borrador' }),
        vacanteEmpresa({ id: 'p', titulo: 'Desarrollador Web', estado: 'Publicada' }),
      ]),
    )
    vi.mocked(api.cambiarEstado).mockResolvedValue()
    montar()

    await userEvent.click(within(await fila('Borrador de soporte')).getByRole('button', { name: 'Publicar' }))
    await waitFor(() => expect(api.cambiarEstado).toHaveBeenCalledWith('b', { nuevoEstado: 'Publicada' }))

    await userEvent.click(within(await fila('Desarrollador Web')).getByRole('button', { name: 'Cerrar' }))
    const dialogo = await screen.findByRole('dialog')
    expect(within(dialogo).getByText(/no se podrá volver a publicar/)).toBeTruthy()
    expect(api.cambiarEstado).toHaveBeenCalledTimes(1)
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Cerrar vacante' }))
    await waitFor(() => expect(api.cambiarEstado).toHaveBeenLastCalledWith('p', { nuevoEstado: 'Cerrada' }))
  })

  it('las pestañas filtran por estado y vuelven a la página 1', async () => {
    vi.mocked(api.listar).mockResolvedValue(pagina([]))
    montar()
    await screen.findByText('Todavía no hay vacantes')
    expect(api.listar).toHaveBeenLastCalledWith(undefined, 1)

    await userEvent.click(screen.getByRole('tab', { name: 'Pausadas' }))
    await waitFor(() => expect(api.listar).toHaveBeenLastCalledWith('Pausada', 1))
    expect(await screen.findByText('No hay vacantes en este estado')).toBeTruthy()
  })

  it('"Nueva vacante" abre el formulario', async () => {
    vi.mocked(api.listar).mockResolvedValue(pagina([]))
    montar()
    await userEvent.click(await screen.findByRole('link', { name: 'Nueva vacante' }))
    expect(await screen.findByText('NUEVA VACANTE')).toBeTruthy()
  })
})
