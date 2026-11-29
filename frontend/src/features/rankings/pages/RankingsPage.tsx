import Box from '@mui/material/Box'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'
import Typography from '@mui/material/Typography'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { extraerError } from '@/shared/api/errores'
import type { RankingEmpresaDto, RankingUniversidadDto } from '@/shared/api/types'
import { Calificacion } from '@/shared/components/Calificacion'
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina'
import { TablaDatos, type ColumnaTabla } from '@/shared/components/TablaDatos'
import { rankingsApi } from '../api'

type Vista = 'empresas' | 'universidades'

const posicion = { id: 'posicion', encabezado: '#', render: (f: { posicion: number }) => f.posicion, alinear: 'center' as const }
const calificacion = {
  id: 'calificacion',
  encabezado: 'Calificación',
  render: (f: { promedio: number; totalEvaluaciones: number }) => (
    <Calificacion promedio={f.promedio} totalEvaluaciones={f.totalEvaluaciones} />
  ),
}

const columnasEmpresas: ColumnaTabla<RankingEmpresaDto>[] = [
  posicion,
  {
    id: 'empresa',
    encabezado: 'Empresa',
    render: (e) => (
      <Box>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>{e.nombre}</Typography>
        <Typography variant="body2" color="text.secondary">{e.sector}</Typography>
      </Box>
    ),
  },
  calificacion,
]

const columnasUniversidades: ColumnaTabla<RankingUniversidadDto>[] = [
  posicion,
  {
    id: 'universidad',
    encabezado: 'Universidad',
    render: (u) => (
      <Box>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>{u.siglas}</Typography>
        <Typography variant="body2" color="text.secondary">{u.nombre}</Typography>
      </Box>
    ),
  },
  calificacion,
]

/** Rankings de empresas (según sus practicantes) y de universidades (según las empresas). Visible para todos los roles. */
export function RankingsPage() {
  const [vista, setVista] = useState<Vista>('empresas')
  const empresas = useQuery({ queryKey: ['rankings', 'empresas'], queryFn: rankingsApi.empresas, enabled: vista === 'empresas' })
  const universidades = useQuery({
    queryKey: ['rankings', 'universidades'],
    queryFn: rankingsApi.universidades,
    enabled: vista === 'universidades',
  })

  return (
    <>
      <EncabezadoPagina
        titulo="Rankings"
        subtitulo="Calificaciones de 1 a 5 que se dan estudiantes y empresas al terminar cada práctica."
      />
      <Tabs value={vista} onChange={(_, valor: Vista) => setVista(valor)} sx={{ mb: 2 }}>
        <Tab value="empresas" label="Empresas" />
        <Tab value="universidades" label="Universidades" />
      </Tabs>

      {vista === 'empresas' ? (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Promedio de las evaluaciones que hicieron los estudiantes al terminar su práctica en cada empresa.
          </Typography>
          <TablaDatos
            etiqueta="Ranking de empresas"
            columnas={columnasEmpresas}
            filas={empresas.data}
            idFila={(e) => e.id}
            cargando={empresas.isPending}
            error={empresas.isError ? extraerError(empresas.error).mensaje : null}
            onReintentar={() => void empresas.refetch()}
            vacio={{ titulo: 'Todavía no hay empresas evaluadas', descripcion: 'Aparecen cuando un estudiante evalúa su práctica.' }}
          />
        </>
      ) : (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Promedio de las evaluaciones que dieron las empresas a los practicantes de cada universidad.
          </Typography>
          <TablaDatos
            etiqueta="Ranking de universidades"
            columnas={columnasUniversidades}
            filas={universidades.data}
            idFila={(u) => u.id}
            cargando={universidades.isPending}
            error={universidades.isError ? extraerError(universidades.error).mensaje : null}
            onReintentar={() => void universidades.refetch()}
            vacio={{
              titulo: 'Todavía no hay universidades evaluadas',
              descripcion: 'Aparecen cuando una empresa evalúa a un practicante.',
            }}
          />
        </>
      )}
    </>
  )
}
