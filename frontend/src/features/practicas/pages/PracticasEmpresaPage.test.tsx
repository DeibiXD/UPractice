// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { errorHttp } from '@/test/errores'
import { practicaEmpresa } from '@/test/fixtures'
import { renderEnRuta } from '@/test/render'
import { practicasApi as api } from '../api'
import { PracticasEmpresaPage } from './PracticasEmpresaPage'

vi.mock('../api', () => ({
  practicasApi: { listar: vi.fn(), finalizar: vi.fn(), evaluar: vi.fn(), registrarContratacion: vi.fn() },
}))

afterEach(cleanup)
beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(api.listar).mockResolvedValue([
    practicaEmpresa(),
    practicaEmpresa({
      id: 'pr2',
      estudiante: 'Diego Ramos',
      estado: 'Finalizada',
      fechaFin: '2026-11-20',
      horasCompletadas: 480,
      puedeFinalizar: false,
      puedeEvaluar: true,
      puedeRegistrarContratacion: true,
    }),
    practicaEmpresa({
      id: 'pr3',
      estudiante: 'Sofía Hernández',
      estado: 'Finalizada',
      fechaFin: '2026-11-18',
      horasCompletadas: 300,
      evaluacionPracticante: { calificacion: 5, comentario: null },
      fueContratado: true,
      puedeFinalizar: false,
      puedeRegistrarContratacion: true,
    }),
  ])
})

const montar = () => renderEnRuta(<PracticasEmpresaPage />)
const fila = async (nombre: string) => (await screen.findByText(nombre)).closest('tr') as HTMLElement
const dialogo = () => screen.getByRole('dialog')
// fireEvent y no userEvent: el puntero de userEvent pasa por el cálculo de posición de MUI Rating, que en jsdom (sin layout) da NaN.
const estrellas = (n: number) => fireEvent.click(within(dialogo()).getByLabelText(`${n} Stars`))

describe('PracticasEmpresaPage', () => {
  it('muestra a cada practicante con las acciones que le corresponden', async () => {
    montar()

    const enCurso = await fila('Ana López')
    expect(within(enCurso).getByText('En curso')).toBeTruthy()
    expect(within(enCurso).getByRole('button', { name: 'Finalizar' })).toBeTruthy()
    expect(within(enCurso).queryByRole('button', { name: 'Evaluar' })).toBeNull()
    expect(within(enCurso).queryByRole('button', { name: /contratación/ })).toBeNull()

    const sinEvaluar = await fila('Diego Ramos')
    expect(within(sinEvaluar).getByText('Pendiente')).toBeTruthy()
    expect(within(sinEvaluar).getByText('Sin registrar')).toBeTruthy()
    expect(within(sinEvaluar).getByText(/480 h/)).toBeTruthy()
    expect(within(sinEvaluar).getByRole('button', { name: 'Evaluar' })).toBeTruthy()
    expect(within(sinEvaluar).getByRole('button', { name: 'Registrar contratación' })).toBeTruthy()

    const completa = await fila('Sofía Hernández')
    expect(within(completa).getByLabelText('5 de 5')).toBeTruthy()
    expect(within(completa).getByText('Contratado')).toBeTruthy()
    expect(within(completa).queryByRole('button', { name: 'Evaluar' })).toBeNull()
    expect(within(completa).getByRole('button', { name: 'Corregir contratación' })).toBeTruthy()
  })

  it('filtra por estado', async () => {
    montar()
    await fila('Ana López')
    await userEvent.click(screen.getByRole('combobox', { name: 'Estado' }))
    await userEvent.click(screen.getByRole('option', { name: 'Finalizada' }))
    await waitFor(() => expect(api.listar).toHaveBeenLastCalledWith('Finalizada'))
  })

  it('sin practicantes explica cuándo aparecen', async () => {
    vi.mocked(api.listar).mockResolvedValue([])
    montar()
    expect(await screen.findByText('Todavía no tiene practicantes')).toBeTruthy()
  })

  it('finaliza una práctica: valida los campos y envía fecha y horas', async () => {
    vi.mocked(api.finalizar).mockResolvedValue(practicaEmpresa({ estado: 'Finalizada' }))
    montar()
    await userEvent.click(within(await fila('Ana López')).getByRole('button', { name: 'Finalizar' }))

    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Finalizar práctica' }))
    expect(await within(dialogo()).findByText('Indique la fecha de cierre.')).toBeTruthy()
    expect(within(dialogo()).getByText('Indique las horas completadas (1 a 2000).')).toBeTruthy()
    expect(api.finalizar).not.toHaveBeenCalled()

    fireEvent.change(within(dialogo()).getByLabelText('Fecha de cierre'), { target: { value: '2026-11-20' } })
    await userEvent.type(within(dialogo()).getByLabelText('Horas completadas'), '480')
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Finalizar práctica' }))

    await waitFor(() => expect(api.finalizar).toHaveBeenCalledWith('pr1', { fechaFin: '2026-11-20', horasCompletadas: 480 }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(await screen.findByText('Práctica finalizada.')).toBeTruthy()
  })

  it('muestra en el campo el error que devuelve el backend al finalizar', async () => {
    vi.mocked(api.finalizar).mockRejectedValue(
      errorHttp(400, { errors: { fechaFin: ['La fecha de cierre no puede ser anterior al inicio de la práctica.'] } }),
    )
    montar()
    await userEvent.click(within(await fila('Ana López')).getByRole('button', { name: 'Finalizar' }))
    fireEvent.change(within(dialogo()).getByLabelText('Fecha de cierre'), { target: { value: '2026-08-01' } })
    await userEvent.type(within(dialogo()).getByLabelText('Horas completadas'), '10')
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Finalizar práctica' }))

    expect(await within(dialogo()).findByText('La fecha de cierre no puede ser anterior al inicio de la práctica.')).toBeTruthy()
  })

  it('evalúa al practicante: exige las estrellas y envía el comentario sin espacios', async () => {
    vi.mocked(api.evaluar).mockResolvedValue(practicaEmpresa({ estado: 'Finalizada' }))
    montar()
    await userEvent.click(within(await fila('Diego Ramos')).getByRole('button', { name: 'Evaluar' }))

    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Guardar evaluación' }))
    expect(await within(dialogo()).findByText('Califique de 1 a 5.')).toBeTruthy()
    expect(api.evaluar).not.toHaveBeenCalled()

    estrellas(4)
    await userEvent.type(within(dialogo()).getByLabelText('Comentario (opcional)'), '  Muy responsable.  ')
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Guardar evaluación' }))

    await waitFor(() => expect(api.evaluar).toHaveBeenCalledWith('pr2', { calificacion: 4, comentario: 'Muy responsable.' }))
    expect(await screen.findByText('Evaluación registrada.')).toBeTruthy()
  })

  it('una evaluación duplicada se explica en el diálogo', async () => {
    vi.mocked(api.evaluar).mockRejectedValue(errorHttp(409, { code: 'EVALUACION_DUPLICADA', detail: 'Esta práctica ya fue evaluada.' }))
    montar()
    await userEvent.click(within(await fila('Diego Ramos')).getByRole('button', { name: 'Evaluar' }))
    estrellas(3)
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Guardar evaluación' }))

    expect(await within(dialogo()).findByText('Esta práctica ya fue evaluada.')).toBeTruthy()
    expect(within(dialogo()).queryByText('Califique de 1 a 5.')).toBeNull()
  })

  it('registra la contratación: hay que elegir sí o no', async () => {
    vi.mocked(api.registrarContratacion).mockResolvedValue(practicaEmpresa({ estado: 'Finalizada', fueContratado: true }))
    montar()
    await userEvent.click(within(await fila('Diego Ramos')).getByRole('button', { name: 'Registrar contratación' }))

    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Guardar' }))
    expect(await within(dialogo()).findByText('Indique si contrató al practicante.')).toBeTruthy()
    expect(api.registrarContratacion).not.toHaveBeenCalled()

    await userEvent.click(within(dialogo()).getByLabelText('Sí, lo contratamos'))
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(api.registrarContratacion).toHaveBeenCalledWith('pr2', { fueContratado: true }))
    expect(await screen.findByText('Contratación registrada.')).toBeTruthy()
  })

  it('al corregir la contratación el diálogo trae la respuesta anterior', async () => {
    vi.mocked(api.registrarContratacion).mockResolvedValue(practicaEmpresa({ estado: 'Finalizada', fueContratado: false }))
    montar()
    await userEvent.click(within(await fila('Sofía Hernández')).getByRole('button', { name: 'Corregir contratación' }))

    expect((within(dialogo()).getByLabelText('Sí, lo contratamos') as HTMLInputElement).checked).toBe(true)
    await userEvent.click(within(dialogo()).getByLabelText('No lo contratamos'))
    await userEvent.click(within(dialogo()).getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(api.registrarContratacion).toHaveBeenCalledWith('pr3', { fueContratado: false }))
  })
})
