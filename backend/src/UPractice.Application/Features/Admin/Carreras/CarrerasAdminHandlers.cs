using Microsoft.EntityFrameworkCore;
using UPractice.Application.Abstracciones;
using UPractice.Domain.Entidades;
using UPractice.Domain.Excepciones;

namespace UPractice.Application.Features.Admin.Carreras;

public sealed class CrearCarreraAdminHandler(IAppDbContext db)
{
    public async Task<CarreraAdminDto> EjecutarAsync(
        Guid facultadId, CrearCarreraRequestDto request, CancellationToken ct)
    {
        if (!await db.Facultades.AnyAsync(f => f.Id == facultadId, ct))
            throw new NoEncontradoException("La facultad no existe.");

        var nombre = NormalizadorNombreAdmin.Normalizar(request.Nombre);
        await ValidarUnicidadAsync(db, facultadId, nombre, null, ct);

        var carrera = new Carrera { FacultadId = facultadId, Nombre = nombre };
        db.Carreras.Add(carrera);
        await db.SaveChangesAsync(ct);
        return new CarreraAdminDto(carrera.Id, carrera.Nombre, carrera.Activa);
    }

    internal static async Task ValidarUnicidadAsync(
        IAppDbContext db, Guid facultadId, string nombre, Guid? exceptoId, CancellationToken ct)
    {
        var nombres = await db.Carreras.AsNoTracking()
            .Where(c => c.FacultadId == facultadId && (!exceptoId.HasValue || c.Id != exceptoId.Value))
            .Select(c => c.Nombre)
            .ToListAsync(ct);

        if (nombres.Any(existente => NormalizadorNombreAdmin.Equivalentes(existente, nombre)))
            throw new ConflictoException(CodigosError.CarreraNombreEnUso,
                "Ya existe una carrera con ese nombre en la facultad.");
    }
}

public sealed class ActualizarCarreraAdminHandler(IAppDbContext db)
{
    public async Task<CarreraAdminDto> EjecutarAsync(
        Guid id, ActualizarCarreraRequestDto request, CancellationToken ct)
    {
        var carrera = await db.Carreras.SingleOrDefaultAsync(c => c.Id == id, ct)
            ?? throw new NoEncontradoException("La carrera no existe.");

        var nombre = NormalizadorNombreAdmin.Normalizar(request.Nombre);
        await CrearCarreraAdminHandler.ValidarUnicidadAsync(db, carrera.FacultadId, nombre, id, ct);
        carrera.Nombre = nombre;
        await db.SaveChangesAsync(ct);
        return new CarreraAdminDto(carrera.Id, carrera.Nombre, carrera.Activa);
    }
}

public sealed class CambiarEstadoCarreraAdminHandler(IAppDbContext db)
{
    public async Task<CarreraAdminDto> EjecutarAsync(
        Guid id, CambiarEstadoCarreraRequestDto request, CancellationToken ct)
    {
        var carrera = await db.Carreras.SingleOrDefaultAsync(c => c.Id == id, ct)
            ?? throw new NoEncontradoException("La carrera no existe.");

        carrera.Activa = request.Activa!.Value;
        await db.SaveChangesAsync(ct);
        return new CarreraAdminDto(carrera.Id, carrera.Nombre, carrera.Activa);
    }
}
