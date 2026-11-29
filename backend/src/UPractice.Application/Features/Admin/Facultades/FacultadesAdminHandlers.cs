using Microsoft.EntityFrameworkCore;
using UPractice.Application.Abstracciones;
using UPractice.Application.Features.Admin.Carreras;
using UPractice.Domain.Entidades;
using UPractice.Domain.Excepciones;

namespace UPractice.Application.Features.Admin.Facultades;

public sealed class ListarFacultadesAdminHandler(IAppDbContext db)
{
    public async Task<IReadOnlyList<FacultadAdminDto>> EjecutarAsync(Guid universidadId, CancellationToken ct)
    {
        if (!await db.Universidades.AnyAsync(u => u.Id == universidadId, ct))
            throw new NoEncontradoException("La universidad no existe.");

        return await db.Facultades.AsNoTracking()
            .Where(f => f.UniversidadId == universidadId)
            .OrderBy(f => f.Nombre)
            .Select(f => new FacultadAdminDto(f.Id, f.Nombre,
                f.Carreras.OrderBy(c => c.Nombre)
                    .Select(c => new CarreraAdminDto(c.Id, c.Nombre, c.Activa)).ToArray()))
            .ToListAsync(ct);
    }
}

public sealed class CrearFacultadAdminHandler(IAppDbContext db)
{
    public async Task<FacultadAdminDto> EjecutarAsync(
        Guid universidadId, CrearFacultadRequestDto request, CancellationToken ct)
    {
        if (!await db.Universidades.AnyAsync(u => u.Id == universidadId, ct))
            throw new NoEncontradoException("La universidad no existe.");

        var nombre = NormalizadorNombreAdmin.Normalizar(request.Nombre);
        await ValidarUnicidadAsync(db, universidadId, nombre, null, ct);

        var facultad = new Facultad { UniversidadId = universidadId, Nombre = nombre };
        db.Facultades.Add(facultad);
        await db.SaveChangesAsync(ct);

        return new FacultadAdminDto(facultad.Id, facultad.Nombre, []);
    }

    internal static async Task ValidarUnicidadAsync(
        IAppDbContext db, Guid universidadId, string nombre, Guid? exceptoId, CancellationToken ct)
    {
        var nombres = await db.Facultades.AsNoTracking()
            .Where(f => f.UniversidadId == universidadId && (!exceptoId.HasValue || f.Id != exceptoId.Value))
            .Select(f => f.Nombre)
            .ToListAsync(ct);

        if (nombres.Any(existente => NormalizadorNombreAdmin.Equivalentes(existente, nombre)))
            throw new ConflictoException(CodigosError.FacultadNombreEnUso,
                "Ya existe una facultad con ese nombre en la universidad.");
    }
}

public sealed class ActualizarFacultadAdminHandler(IAppDbContext db)
{
    public async Task<FacultadAdminDto> EjecutarAsync(
        Guid id, ActualizarFacultadRequestDto request, CancellationToken ct)
    {
        var facultad = await db.Facultades.SingleOrDefaultAsync(f => f.Id == id, ct)
            ?? throw new NoEncontradoException("La facultad no existe.");

        var nombre = NormalizadorNombreAdmin.Normalizar(request.Nombre);
        await CrearFacultadAdminHandler.ValidarUnicidadAsync(db, facultad.UniversidadId, nombre, id, ct);
        facultad.Nombre = nombre;
        await db.SaveChangesAsync(ct);

        return await ObtenerAsync(db, id, ct);
    }

    private static async Task<FacultadAdminDto> ObtenerAsync(IAppDbContext db, Guid id, CancellationToken ct) =>
        await db.Facultades.AsNoTracking()
            .Where(f => f.Id == id)
            .Select(f => new FacultadAdminDto(f.Id, f.Nombre,
                f.Carreras.OrderBy(c => c.Nombre)
                    .Select(c => new CarreraAdminDto(c.Id, c.Nombre, c.Activa)).ToArray()))
            .SingleOrDefaultAsync(ct)
        ?? throw new NoEncontradoException("La facultad no existe.");
}
