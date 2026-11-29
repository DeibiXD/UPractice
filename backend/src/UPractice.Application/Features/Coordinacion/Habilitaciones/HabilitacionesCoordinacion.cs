using FluentValidation;
using Microsoft.EntityFrameworkCore;
using UPractice.Application.Abstracciones;
using UPractice.Domain.Entidades;
using UPractice.Domain.Enums;
using UPractice.Domain.Excepciones;

namespace UPractice.Application.Features.Coordinacion.Habilitaciones;

public sealed record ListarHabilitacionesRequest(EstadoHabilitacion? Estado = EstadoHabilitacion.Pendiente);

public sealed record HabilitacionCoordinacionDto(
    Guid Id,
    EstadoHabilitacion Estado,
    DateTime FechaSolicitud,
    string? MotivoRechazo,
    DateTime? FechaResolucion,
    string? ResueltaPorNombre,
    Guid EmpresaId,
    string NombreComercial,
    string RazonSocial,
    string Rtn,
    string Sector,
    string? SitioWeb,
    bool Activa);

/// <summary>Decisión del coordinador sobre una solicitud Pendiente.</summary>
public sealed record ResolverHabilitacionRequest(EstadoHabilitacion? Estado, string? MotivoRechazo);

public static class MensajesHabilitacionesCoordinacion
{
    public const string EstadoFiltro = "Seleccione un estado de habilitación válido.";
    public const string EstadoObligatorio = "Indique si aprueba o rechaza la solicitud.";
    public const string EstadoResolucion = "La solicitud solo puede aprobarse o rechazarse.";
    public const string MotivoRechazo = "Indique el motivo del rechazo (10 a 500 caracteres).";
    public const string SoloPendientes = "Solo se pueden resolver solicitudes en estado Pendiente.";
}

public sealed class ListarHabilitacionesValidator : AbstractValidator<ListarHabilitacionesRequest>
{
    public ListarHabilitacionesValidator()
    {
        RuleFor(x => x.Estado).IsInEnum().WithMessage(MensajesHabilitacionesCoordinacion.EstadoFiltro)
            .When(x => x.Estado.HasValue);
    }
}

public sealed class ResolverHabilitacionValidator : AbstractValidator<ResolverHabilitacionRequest>
{
    public ResolverHabilitacionValidator()
    {
        RuleFor(x => x.Estado).NotNull().WithMessage(MensajesHabilitacionesCoordinacion.EstadoObligatorio);
        RuleFor(x => x.Estado).IsInEnum().WithMessage(MensajesHabilitacionesCoordinacion.EstadoResolucion)
            .When(x => x.Estado.HasValue);
        RuleFor(x => x.Estado)
            .Must(estado => estado is EstadoHabilitacion.Aprobada or EstadoHabilitacion.Rechazada)
            .WithMessage(MensajesHabilitacionesCoordinacion.EstadoResolucion)
            .When(x => x.Estado.HasValue);
        RuleFor(x => x.MotivoRechazo)
            .Must(motivo => motivo is { } texto && texto.Trim().Length is >= 10 and <= 500)
            .WithMessage(MensajesHabilitacionesCoordinacion.MotivoRechazo)
            .When(x => x.Estado == EstadoHabilitacion.Rechazada);
    }
}

/// <summary>GET /coordinacion/habilitaciones. El filtro global permite al coordinador consultar su universidad.</summary>
public sealed class ListarHabilitacionesHandler(IAppDbContext db, ICurrentUser actual)
{
    public async Task<IReadOnlyList<HabilitacionCoordinacionDto>> EjecutarAsync(
        ListarHabilitacionesRequest request, CancellationToken ct)
    {
        if (actual is not { Rol: Rol.Coordinador, UniversidadId: { } universidadId })
            throw new NoAutenticadoException("La sesión ya no es válida. Inicie sesión de nuevo.");

        var filas = await db.HabilitacionesEmpresa.AsNoTracking()
            .Where(h => h.UniversidadId == universidadId
                && h.Estado == (request.Estado ?? EstadoHabilitacion.Pendiente))
            .OrderByDescending(h => h.FechaSolicitud).ThenByDescending(h => h.Id)
            .Select(h => new
            {
                h.Id,
                h.Estado,
                h.FechaSolicitud,
                h.MotivoRechazo,
                h.FechaResolucion,
                ResueltaPorNombre1 = h.ResueltaPor == null ? null : h.ResueltaPor.Nombre1,
                ResueltaPorNombre2 = h.ResueltaPor == null ? null : h.ResueltaPor.Nombre2,
                ResueltaPorApellido1 = h.ResueltaPor == null ? null : h.ResueltaPor.Apellido1,
                ResueltaPorApellido2 = h.ResueltaPor == null ? null : h.ResueltaPor.Apellido2,
                h.EmpresaId,
                h.Empresa.NombreComercial,
                h.Empresa.RazonSocial,
                h.Empresa.Rtn,
                h.Empresa.Sector,
                h.Empresa.SitioWeb,
                h.Empresa.Activa,
            })
            .ToListAsync(ct);

        return filas.Select(h => new HabilitacionCoordinacionDto(
            h.Id,
            h.Estado,
            h.FechaSolicitud,
            h.MotivoRechazo,
            h.FechaResolucion,
            h.ResueltaPorNombre1 is null ? null : Usuario.ArmarNombreCompleto(
                h.ResueltaPorNombre1, h.ResueltaPorNombre2, h.ResueltaPorApellido1!, h.ResueltaPorApellido2),
            h.EmpresaId,
            h.NombreComercial,
            h.RazonSocial,
            h.Rtn,
            h.Sector,
            h.SitioWeb,
            h.Activa)).ToArray();
    }
}

/// <summary>PATCH /coordinacion/habilitaciones/{id}. Solo permite resolver solicitudes de la universidad autenticada.</summary>
public sealed class ResolverHabilitacionHandler(IAppDbContext db, ICurrentUser actual, IFechaHonduras fecha)
{
    public async Task EjecutarAsync(Guid id, ResolverHabilitacionRequest request, CancellationToken ct)
    {
        if (actual is not
            {
                Rol: Rol.Coordinador,
                UsuarioId: { } coordinadorId,
                UniversidadId: { } universidadId,
            })
            throw new NoAutenticadoException("La sesión ya no es válida. Inicie sesión de nuevo.");

        var habilitacion = await db.HabilitacionesEmpresa
            .SingleOrDefaultAsync(h => h.Id == id && h.UniversidadId == universidadId, ct)
            ?? throw new NoEncontradoException("La solicitud de habilitación no existe.");

        if (habilitacion.Estado != EstadoHabilitacion.Pendiente)
            throw new ReglaNegocioException(
                CodigosError.HabilitacionYaResuelta,
                MensajesHabilitacionesCoordinacion.SoloPendientes);

        habilitacion.Estado = request.Estado!.Value;
        habilitacion.MotivoRechazo = request.Estado == EstadoHabilitacion.Rechazada
            ? request.MotivoRechazo!.Trim()
            : null;
        habilitacion.ResueltaPorId = coordinadorId;
        habilitacion.FechaResolucion = fecha.UtcAhora();

        await db.SaveChangesAsync(ct);
    }
}
