// @vitest-environment jsdom
import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { hoyHonduras } from '@/shared/lib/fechas'
import { errorHttp } from '@/test/errores'
import { vacanteEmpresa } from '@/test/fixtures'
import { renderEnRuta } from '@/test/render'
import { vacantesApi as api } from '../api'
import { NuevaVacantePage } from './NuevaVacantePage'

vi.mock('../api', () => ({
  vacantesApi: { habilitaciones: vi.fn(), carreras: vi.fn(), habilidades: vi.fn(), crear: vi.fn() },
}))

afterEach(cleanup)
beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(api.habilidades).mockResolvedValue([{ id: 'h1', nombre: 'SQL' }])
  vi.mocked(api.carreras).mockResolvedValue([
    { id: 'c1', nombre: 'Ingeniería en Sistemas', facultad: 'Ingeniería', universidadId: 'u1' },
    { id: 'c9', nombre: 'Medicina', facultad: 'Salud', universidadId: 'u9' },
  ])
})

const habilitacion = (universidadId: string, nombre: string, estado: 'Aprobada' | 'Pendiente') => ({
  id: `h-${universidadId}`,
  universidad: { id: universidadId, nombre },
  estado,
  motivoRechazo: null,
  fechaSolicitud: '2026-11-01T00:00:00Z',
  fechaResolucion: null,
})

const manana = () => {
  const [a, m, d] = hoyHonduras().split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, d + 1)).toISOString().slice(0, 10)
}

const montar = () =>
  renderEnRuta(<NuevaVacantePage />, {
    patron: '/empresa/vacantes/nueva',
    ubicacion: '/empresa/vacantes/nueva',
    destinos: [{ path: '/empresa/vacantes', texto: 'PANEL DE VACANTES' }],
  })

// Estas pruebas llenan el formulario completo campo por campo; con toda la suite en paralelo pueden pasar de los 5 s por defecto.
describe('NuevaVacantePage (HU-E03)', { timeout: 15_000 }, () => {
  it('solo ofrece carreras de universidades aprobadas y guarda como borrador', async () => {
    vi.mocked(api.habilitaciones).mockResolvedValue([
      habilitacion('u1', 'UNAH', 'Aprobada'),
      habilitacion('u9', 'Pendiente U', 'Pendiente'),
    ])
    vi.mocked(api.crear).mockResolvedValue(vacanteEmpresa({ titulo: 'Practicante de soporte' }))
    montar()

    await userEvent.type(await screen.findByLabelText('Título'), 'Practicante de soporte')
    await userEvent.type(screen.getByLabelText('Descripción'), 'Atención de incidencias y documentación de la mesa de ayuda.')
    await userEvent.type(screen.getByLabelText('Ubicación'), 'Tegucigalpa')
    await userEvent.click(screen.getByLabelText('Modalidad'))
    await userEvent.click(await screen.findByRole('option', { name: 'Presencial' }))
    await userEvent.type(screen.getByLabelText('Fecha de cierre'), manana())

    await userEvent.click(screen.getByLabelText('Carreras'))
    expect(screen.queryByRole('option', { name: /Medicina/ })).toBeNull()
    await userEvent.click(await screen.findByRole('option', { name: /Ingeniería en Sistemas/ }))

    const borrador = screen.getByRole('button', { name: 'Guardar borrador' }) as HTMLButtonElement
    await waitFor(() => expect(borrador.disabled).toBe(false))
    await userEvent.click(borrador)

    await waitFor(() =>
      expect(api.crear).toHaveBeenCalledWith(
        expect.objectContaining({
          titulo: 'Practicante de soporte',
          modalidad: 'Presencial',
          cupos: 1,
          indiceMinimo: null,
          fechaCierre: manana(),
          carrerasIds: ['c1'],
          habilidades: [],
          publicar: false,
        }),
      ),
    )
    expect(await screen.findByText('PANEL DE VACANTES')).toBeTruthy()
  })

  it('sin habilitaciones aprobadas avisa y no deja publicar', async () => {
    vi.mocked(api.habilitaciones).mockResolvedValue([habilitacion('u1', 'UNAH', 'Pendiente')])
    montar()
    expect(await screen.findByText(/todavía no tiene habilitaciones aprobadas/)).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Publicar' }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('el error del servidor se muestra en su campo', async () => {
    vi.mocked(api.habilitaciones).mockResolvedValue([habilitacion('u1', 'UNAH', 'Aprobada')])
    vi.mocked(api.crear).mockRejectedValue(
      errorHttp(400, { status: 400, title: 'Datos inválidos', errors: { titulo: ['El título debe tener entre 5 y 120 caracteres.'] } }),
    )
    montar()

    await userEvent.type(await screen.findByLabelText('Título'), 'Practicante de soporte')
    await userEvent.type(screen.getByLabelText('Descripción'), 'Atención de incidencias y documentación de la mesa de ayuda.')
    await userEvent.type(screen.getByLabelText('Ubicación'), 'Tegucigalpa')
    await userEvent.click(screen.getByLabelText('Modalidad'))
    await userEvent.click(await screen.findByRole('option', { name: 'Remota' }))
    await userEvent.type(screen.getByLabelText('Fecha de cierre'), manana())
    await userEvent.click(screen.getByLabelText('Carreras'))
    await userEvent.click(await screen.findByRole('option', { name: /Ingeniería en Sistemas/ }))
    const publicar = screen.getByRole('button', { name: 'Publicar' }) as HTMLButtonElement
    await waitFor(() => expect(publicar.disabled).toBe(false))
    await userEvent.click(publicar)

    await waitFor(() => expect(api.crear).toHaveBeenCalledWith(expect.objectContaining({ publicar: true })))
    const titulo = screen.getByLabelText('Título').closest('.MuiFormControl-root') as HTMLElement
    expect(await within(titulo).findByText('El título debe tener entre 5 y 120 caracteres.')).toBeTruthy()
  })
})
