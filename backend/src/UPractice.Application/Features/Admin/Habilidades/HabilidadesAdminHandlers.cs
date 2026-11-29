using Microsoft.EntityFrameworkCore;
using UPractice.Application.Abstracciones;
using UPractice.Domain.Entidades;
using UPractice.Domain.Excepciones;

namespace UPractice.Application.Features.Admin.Habilidades;

public sealed class CrearHabilidadAdminHandler(IAppDbContext db)
{
    public async Task<HabilidadAdminDto> EjecutarAsync(CrearHabilidadRequestDto request, CancellationToken ct)
    {
        var nombre = NormalizadorNombreAdmin.Normalizar(request.Nombre);
        await ValidarUnicidadAsync(db, nombre, null, ct);

        var habilidad = new Habilidad { Nombre = nombre };
        db.Habilidades.Add(habilidad);
        await db.SaveChangesAsync(ct);
        return new HabilidadAdminDto(habilidad.Id, habilidad.Nombre);
    }

    internal static async Task ValidarUnicidadAsync(
        IAppDbContext db, string nombre, Guid? exceptoId, CancellationToken ct)
    {
        var nombres = await db.Habilidades.AsNoTracking()
            .Where(h => !exceptoId.HasValue || h.Id != exceptoId.Value)
            .Select(h => h.Nombre)
            .ToListAsync(ct);

        if (nombres.Any(existente => NormalizadorNombreAdmin.Equivalentes(existente, nombre)))
            throw new ConflictoException(CodigosError.HabilidadNombreEnUso,
                "Ya existe una habilidad con ese nombre.");
    }
}

public sealed class ActualizarHabilidadAdminHandler(IAppDbContext db)
{
    public async Task<HabilidadAdminDto> EjecutarAsync(
        Guid id, ActualizarHabilidadRequestDto request, CancellationToken ct)
    {
        var habilidad = await db.Habilidades.SingleOrDefaultAsync(h => h.Id == id, ct)
            ?? throw new NoEncontradoException("La habilidad no existe.");

        var nombre = NormalizadorNombreAdmin.Normalizar(request.Nombre);
        await CrearHabilidadAdminHandler.ValidarUnicidadAsync(db, nombre, id, ct);
        habilidad.Nombre = nombre;
        await db.SaveChangesAsync(ct);
        return new HabilidadAdminDto(habilidad.Id, habilidad.Nombre);
    }
}
