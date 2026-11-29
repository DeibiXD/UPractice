using Microsoft.EntityFrameworkCore;
using UPractice.Application.Abstracciones;

namespace UPractice.Application.Features.Reputacion;

// =====================================================================================================================
// Reputación de empresas (HU-10) y rankings de empresas y universidades.
//
// Estas consultas usan IgnoreQueryFilters() a propósito: el promedio de una empresa reúne evaluaciones de estudiantes
// de todas las universidades, y ningún filtro por tenant las deja ver juntas. Por eso solo devuelven AGREGADOS
// (promedio y cantidad): nunca filas, comentarios ni autores (D-11). Es la única excepción a la regla de los filtros,
// junto con el login, el seed y las comprobaciones de unicidad.
// =====================================================================================================================

/// <summary>Promedio (1 a 5, con un decimal) y cantidad de evaluaciones. Sin evaluaciones, el promedio es null.</summary>
public sealed record ReputacionDto(decimal? Promedio, int TotalEvaluaciones);

/// <summary>Empresa del ranking, según cómo la evaluaron los estudiantes que hicieron su práctica en ella.</summary>
public sealed record RankingEmpresaDto(int Posicion, Guid Id, string Nombre, string Sector, decimal Promedio, int TotalEvaluaciones);

/// <summary>Universidad del ranking, según cómo evaluaron las empresas a sus estudiantes practicantes.</summary>
public sealed record RankingUniversidadDto(int Posicion, Guid Id, string Nombre, string Siglas, decimal Promedio, int TotalEvaluaciones);

public static class ConsultasReputacion
{
    public static decimal Redondear(double promedio) => Math.Round((decimal)promedio, 1, MidpointRounding.AwayFromZero);

    /// <summary>Reputación de una empresa (se muestra en el detalle de la vacante, HU-10).</summary>
    public static async Task<ReputacionDto> DeEmpresaAsync(IAppDbContext db, Guid empresaId, CancellationToken ct)
    {
        var datos = await db.EvaluacionesEmpresa.IgnoreQueryFilters()
            .Where(e => e.EmpresaId == empresaId)
            .GroupBy(e => e.EmpresaId)
            .Select(g => new { Promedio = g.Average(e => (double)e.Calificacion), Total = g.Count() })
            .FirstOrDefaultAsync(ct);
        return datos is null ? new ReputacionDto(null, 0) : new ReputacionDto(Redondear(datos.Promedio), datos.Total);
    }
}

/// <summary>GET /rankings/empresas: empresas activas con al menos una evaluación, de mejor a peor promedio.</summary>
public sealed class RankingEmpresasHandler(IAppDbContext db)
{
    public async Task<List<RankingEmpresaDto>> EjecutarAsync(CancellationToken ct)
    {
        var promedios = await db.EvaluacionesEmpresa.IgnoreQueryFilters()
            .GroupBy(e => e.EmpresaId)
            .Select(g => new { EmpresaId = g.Key, Promedio = g.Average(e => (double)e.Calificacion), Total = g.Count() })
            .ToListAsync(ct);
        var ids = promedios.Select(p => p.EmpresaId).ToArray();
        var empresas = await db.Empresas.AsNoTracking()
            .Where(e => e.Activa && ids.Contains(e.Id))
            .ToDictionaryAsync(e => e.Id, e => new { e.NombreComercial, e.Sector }, ct);

        return promedios
            .Where(p => empresas.ContainsKey(p.EmpresaId))
            .Select(p => new { p.EmpresaId, Promedio = ConsultasReputacion.Redondear(p.Promedio), p.Total, Empresa = empresas[p.EmpresaId] })
            .OrderByDescending(p => p.Promedio).ThenByDescending(p => p.Total).ThenBy(p => p.Empresa.NombreComercial)
            .Select((p, i) => new RankingEmpresaDto(i + 1, p.EmpresaId, p.Empresa.NombreComercial, p.Empresa.Sector, p.Promedio, p.Total))
            .ToList();
    }
}

/// <summary>GET /rankings/universidades: universidades activas, según el promedio que recibieron sus practicantes.</summary>
public sealed class RankingUniversidadesHandler(IAppDbContext db)
{
    public async Task<List<RankingUniversidadDto>> EjecutarAsync(CancellationToken ct)
    {
        var promedios = await db.EvaluacionesPracticante.IgnoreQueryFilters()
            .GroupBy(e => e.Practica.Postulacion.Estudiante.UniversidadId)
            .Select(g => new { UniversidadId = g.Key, Promedio = g.Average(e => (double)e.Calificacion), Total = g.Count() })
            .ToListAsync(ct);
        var universidades = await db.Universidades.AsNoTracking()
            .Where(u => u.Activa)
            .ToDictionaryAsync(u => u.Id, u => new { u.Nombre, u.Siglas }, ct);

        return promedios
            .Where(p => p.UniversidadId is not null && universidades.ContainsKey(p.UniversidadId.Value))
            .Select(p => new
            {
                Id = p.UniversidadId!.Value, Promedio = ConsultasReputacion.Redondear(p.Promedio), p.Total,
                Universidad = universidades[p.UniversidadId!.Value],
            })
            .OrderByDescending(p => p.Promedio).ThenByDescending(p => p.Total).ThenBy(p => p.Universidad.Siglas)
            .Select((p, i) => new RankingUniversidadDto(i + 1, p.Id, p.Universidad.Nombre, p.Universidad.Siglas, p.Promedio, p.Total))
            .ToList();
    }
}
