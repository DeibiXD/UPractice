// @vitest-environment jsdom
import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { UsuarioEmpresaDto } from '@/shared/api/types'
import { renderEnRuta } from '@/test/render'
import { empresaApi as api } from '../api'
import { UsuariosEmpresaPage } from './UsuariosEmpresaPage'

vi.mock('../api', () => ({
  empresaApi: { usuarios: vi.fn(), crearUsuario: vi.fn(), cambiarEstadoUsuario: vi.fn() },
}))
// La sesión es la del administrador "yo": no puede desactivarse a sí mismo.
vi.mock('@/shared/auth/useAuth', () => ({ useAuth: () => ({ usuario: { id: 'yo', rol: 'AdminEmpresa' } }) }))

afterEach(cleanup)
beforeEach(() => vi.clearAllMocks())

const usuario = (cambios: Partial<UsuarioEmpresaDto> = {}): UsuarioEmpresaDto => ({
  id: 'r1',
  nombreCompleto: 'Andrea Zelaya',
  correo: 'rrhh@empresa.hn',
  rol: 'Reclutador',
  activo: true,
  ...cambios,
})

const fila = async (texto: string) => (await screen.findByText(texto)).closest('tr') as HTMLElement

describe('UsuariosEmpresaPage (HU-E02)', () => {
  it('lista el equipo y no deja que el administrador se desactive a sí mismo', async () => {
    vi.mocked(api.usuarios).mockResolvedValue([
      usuario({ id: 'yo', nombreCompleto: 'Luis Castro', correo: 'admin@empresa.hn', rol: 'AdminEmpresa' }),
      usuario(),
      usuario({ id: 'r2', nombreCompleto: 'Karla Reyes', correo: 'karla@empresa.hn', activo: false }),
    ])
    renderEnRuta(<UsuariosEmpresaPage />)

    const propia = await fila('Luis Castro (usted)')
    expect(within(propia).getByText('Administrador')).toBeTruthy()
    expect((within(propia).getByRole('button', { name: 'Desactivar' }) as HTMLButtonElement).disabled).toBe(true)

    const inactiva = await fila('Karla Reyes')
    expect(within(inactiva).getByText('Inactivo')).toBeTruthy()
    expect(within(inactiva).getByRole('button', { name: 'Reactivar' })).toBeTruthy()
  })

  it('desactivar pide confirmación y envía el nuevo estado', async () => {
    vi.mocked(api.usuarios).mockResolvedValue([usuario()])
    vi.mocked(api.cambiarEstadoUsuario).mockResolvedValue()
    renderEnRuta(<UsuariosEmpresaPage />)

    await userEvent.click(within(await fila('Andrea Zelaya')).getByRole('button', { name: 'Desactivar' }))
    const dialogo = await screen.findByRole('dialog')
    expect(within(dialogo).getByText(/no podrá iniciar sesión/)).toBeTruthy()
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Desactivar' }))

    await waitFor(() => expect(api.cambiarEstadoUsuario).toHaveBeenCalledWith('r1', false))
  })

  it('crear un reclutador muestra la contraseña temporal una sola vez', async () => {
    vi.mocked(api.usuarios).mockResolvedValue([])
    vi.mocked(api.crearUsuario).mockResolvedValue({ usuarioId: 'n1', correo: 'nuevo@empresa.hn', passwordTemporal: 'Temporal-123!abc' })
    renderEnRuta(<UsuariosEmpresaPage />)

    await screen.findByText('Todavía no hay usuarios')
    await userEvent.click(screen.getByRole('button', { name: 'Nuevo usuario' }))
    const dialogo = await screen.findByRole('dialog')
    const crear = within(dialogo).getByRole('button', { name: 'Crear usuario' }) as HTMLButtonElement
    expect(crear.disabled).toBe(true)

    await userEvent.type(within(dialogo).getByLabelText('Primer nombre'), 'Mario')
    await userEvent.type(within(dialogo).getByLabelText('Primer apellido'), 'Paz')
    await userEvent.type(within(dialogo).getByLabelText('Correo'), 'nuevo@empresa.hn')
    await waitFor(() => expect(crear.disabled).toBe(false))
    await userEvent.click(crear)

    await waitFor(() =>
      expect(api.crearUsuario).toHaveBeenCalledWith({
        nombre1: 'Mario', nombre2: null, apellido1: 'Paz', apellido2: null, correo: 'nuevo@empresa.hn', rol: 'Reclutador',
      }),
    )
    expect(await screen.findByText('Temporal-123!abc')).toBeTruthy()
  })
})
