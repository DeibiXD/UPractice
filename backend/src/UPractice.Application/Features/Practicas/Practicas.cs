using FluentValidation;
using FluentValidation.Results;
using Microsoft.EntityFrameworkCore;
using UPractice.Application.Abstracciones;
using UPractice.Application.Features.Auth;
using UPractice.Domain.Entidades;
using UPractice.Domain.Enums;
using UPractice.Domain.Excepciones;

namespace UPractice.Application.Features.Practicas;

// =====================================================================================================================
// Cierre de la práctica (HU-07, alcance reducido), evaluación mutua (HU-09 y HU-E08) y contratación (HU-E09).
// La práctica nace al aceptar la oferta (ResponderOfertaHandler). La empresa la cierra con fecha y horas, y después
// cada parte evalúa a la otra una sola vez (1 a 5 y un comentario). Ninguna consulta filtra por EmpresaId ni por
// estudiante: los filtros globales de Practica y de las evaluaciones ya aíslan los datos.
// =====================================================================================================================

/// <summary>Una evaluación: calificación de 1 a 5 y comentario opcional.</summary>
public sealed record EvaluacionDto(short Calificacion, string? Comentario);

/// <summary>Práctica vista por la empresa. No incluye la evaluación que hizo el estudiante: su autor no se muestra a la empresa (D-11).</summary>
public sealed record PracticaEmpresaDto(
    Guid Id,
    Guid PostulacionId,
    string Estudiante,
    string Universidad,
    string Vacante,
    DateOnly FechaInicio,
    DateOnly? FechaFin,
    int? HorasCompletadas,
    EstadoPractica Estado,
    EvaluacionDto? EvaluacionPracticante,
    bool? FueContratado,
    bool PuedeFinalizar,
    bool PuedeEvaluar,
    bool PuedeRegistrarContratacion);

/// <summary>Práctica vista por el estudiante: su evaluación a la empresa y la que recibió de ella.</summary>
public sealed record MiPracticaDto(
    Guid Id,
    Referencia Empresa,
    string Vacante,
    DateOnly FechaInicio,
    DateOnly? FechaFin,
    int? HorasCompletadas,
    EstadoPractica Estado,
    EvaluacionDto? MiEvaluacion,
    EvaluacionDto? EvaluacionRecibida,
    bool PuedeEvaluar);

public sealed record FinalizarPracticaRequest(DateOnly? FechaFin, int? HorasCompletadas);

public sealed record EvaluarRequest(short? Calificacion, string? Comentario);

/// <summary>Nullable a propósito: un cuerpo vacío no debe interpretarse como "no contratado".</summary>
public sealed record RegistrarContratacionRequest(bool? FueContratado);

public static class MensajesPracticas
{
    public const string FechaFin = "Indique la fecha de cierre.";
    public const string FinAntesDeInicio = "La fecha de cierre no puede ser anterior al inicio de la práctica.";
    public const string FinFutura = "La fecha de cierre no puede ser posterior a hoy.";
    public const string Horas = "Indique las horas completadas (1 a 2000).";
    public const string Calificacion = "Califique de 1 a 5.";
    public const string Comentario = "Máximo 1000 caracteres.";
    public const string Contratacion = "Indique si contrató al practicante.";
    public const int HorasMaximas = 2000;
    public const int ComentarioMaximo = 1000;
}

public sealed class FinalizarPracticaValidator : AbstractValidator<FinalizarPracticaRequest>
{
    public FinalizarPracticaValidator()
    {
        RuleFor(x => x.FechaFin).NotNull().WithMessage(MensajesPracticas.FechaFin);
        RuleFor(x => x.HorasCompletadas).NotNull().WithMessage(MensajesPracticas.Horas)
            .InclusiveBetween(1, MensajesPracticas.HorasMaximas).WithMessage(MensajesPracticas.Horas);
    }
}

public sealed class EvaluarValidator : AbstractValidator<EvaluarRequest>
{
    public EvaluarValidator()
    {
        RuleFor(x => x.Calificacion).NotNull().WithMessage(MensajesPracticas.Calificacion)
            .InclusiveBetween((short)1, (short)5).WithMessage(MensajesPracticas.Calificacion);
        RuleFor(x => (x.Comentario ?? "").Trim()).MaximumLength(MensajesPracticas.ComentarioMaximo)
            .WithMessage(MensajesPracticas.Comentario).OverridePropertyName("comentario");
    }
}

public sealed class RegistrarContratacionValidator : AbstractValidator<RegistrarContratacionRequest>
{
    public RegistrarContratacionValidator()
    {
        RuleFor(x => x.FueContratado).NotNull().WithMessage(MensajesPracticas.Contratacion);
    }
}

internal static class ConsultasPractica
{
    public static async Task<List<PracticaEmpresaDto>> DeEmpresaAsync(IQueryable<Practica> consulta, CancellationToken ct)
    {
        var filas = await consulta.AsNoTracking()
            .OrderBy(p => p.Estado).ThenByDescending(p => p.FechaInicio)
            .Select(p => new
            {
                p.Id, p.PostulacionId, p.FechaInicio, p.FechaFin, p.HorasCompletadas, p.Estado, p.FueContratado,
                p.Postulacion.Estudiante.Nombre1, p.Postulacion.Estudiante.Nombre2,
                p.Postulacion.Estudiante.Apellido1, p.Postulacion.Estudiante.Apellido2,
                Universidad = p.Postulacion.Estudiante.Universidad!.Siglas,
                Vacante = p.Postulacion.Vacante.Titulo,
                Calificacion = (short?)p.EvaluacionPracticante!.Calificacion,
                Comentario = p.EvaluacionPracticante!.Comentario,
            })
            .ToListAsync(ct);

        return filas.Select(f =>
        {
            var evaluacion = f.Calificacion is null ? null : new EvaluacionDto(f.Calificacion.Value, f.Comentario);
            return new PracticaEmpresaDto(
                f.Id, f.PostulacionId, Usuario.ArmarNombreCompleto(f.Nombre1, f.Nombre2, f.Apellido1, f.Apellido2),
                f.Universidad, f.Vacante, f.FechaInicio, f.FechaFin, f.HorasCompletadas, f.Estado, evaluacion, f.FueContratado,
                PuedeFinalizar: f.Estado == EstadoPractica.EnCurso,
                PuedeEvaluar: f.Estado == EstadoPractica.Finalizada && evaluacion is null,
                PuedeRegistrarContratacion: f.Estado == EstadoPractica.Finalizada);
        }).ToList();
    }

    public static async Task<List<MiPracticaDto>> DelEstudianteAsync(IQueryable<Practica> consulta, CancellationToken ct)
    {
        var filas = await consulta.AsNoTracking()
            .OrderByDescending(p => p.FechaInicio)
            .Select(p => new
            {
                p.Id, p.EmpresaId, Empresa = p.Postulacion.Empresa.NombreComercial, Vacante = p.Postulacion.Vacante.Titulo,
                p.FechaInicio, p.FechaFin, p.HorasCompletadas, p.Estado,
                MiCalificacion = (short?)p.EvaluacionEmpresa!.Calificacion, MiComentario = p.EvaluacionEmpresa!.Comentario,
                RecibidaCalificacion = (short?)p.EvaluacionPracticante!.Calificacion, RecibidaComentario = p.EvaluacionPracticante!.Comentario,
            })
            .ToListAsync(ct);

        return filas.Select(f =>
        {
            var mia = f.MiCalificacion is null ? null : new EvaluacionDto(f.MiCalificacion.Value, f.MiComentario);
            var recibida = f.RecibidaCalificacion is null ? null : new EvaluacionDto(f.RecibidaCalificacion.Value, f.RecibidaComentario);
            return new MiPracticaDto(
                f.Id, new Referencia(f.EmpresaId, f.Empresa), f.Vacante, f.FechaInicio, f.FechaFin, f.HorasCompletadas, f.Estado,
                mia, recibida, PuedeEvaluar: f.Estado == EstadoPractica.Finalizada && mia is null);
        }).ToList();
    }

    public static async Task<Practica> ExigirAsync(IAppDbContext db, Guid id, CancellationToken ct) =>
        await db.Practicas.FirstOrDefaultAsync(p => p.Id == id, ct)
        ?? throw new NoEncontradoException("La práctica no existe.");

    public static void ExigirFinalizada(Practica practica)
    {
        if (practica.Estado != EstadoPractica.Finalizada)
            throw new ReglaNegocioException(CodigosError.PracticaNoFinalizada, "Solo se puede evaluar una práctica finalizada.");
    }

    public static string? Comentario(string? texto) => string.IsNullOrWhiteSpace(texto) ? null : texto.Trim();

    /// <summary>El índice único por práctica resuelve la carrera entre dos peticiones simultáneas.</summary>
    public static async Task GuardarEvaluacionAsync(IAppDbContext db, CancellationToken ct)
    {
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            throw Duplicada();
        }
    }

    public static ConflictoException Duplicada() =>
        new(CodigosError.EvaluacionDuplicada, "Esta práctica ya fue evaluada.");
}

// ----- Empresa -----

/// <summary>GET /empresa/practicas: los practicantes de la empresa, primero los que están en curso.</summary>
public sealed class ListarPracticasEmpresaHandler(IAppDbContext db)
{
    public Task<List<PracticaEmpresaDto>> EjecutarAsync(EstadoPractica? estado, CancellationToken ct) =>
        ConsultasPractica.DeEmpresaAsync(estado is null ? db.Practicas : db.Practicas.Where(p => p.Estado == estado), ct);
}

/// <summary>POST /empresa/practicas/{id}/finalizar (HU-07): EnCurso → Finalizada con fecha de cierre y horas.</summary>
public sealed class FinalizarPracticaHandler(IAppDbContext db, IFechaHonduras fecha)
{
    public async Task<PracticaEmpresaDto> EjecutarAsync(Guid id, FinalizarPracticaRequest request, CancellationToken ct)
    {
        var practica = await ConsultasPractica.ExigirAsync(db, id, ct);
        if (practica.Estado != EstadoPractica.EnCurso)
            throw new ReglaNegocioException(CodigosError.TransicionInvalida, "La práctica ya fue cerrada.");

        var fin = request.FechaFin!.Value;
        if (fin < practica.FechaInicio)
            throw new ValidationException([new ValidationFailure("fechaFin", MensajesPracticas.FinAntesDeInicio)]);
        if (fin > fecha.Hoy())
            throw new ValidationException([new ValidationFailure("fechaFin", MensajesPracticas.FinFutura)]);

        practica.FechaFin = fin;
        practica.HorasCompletadas = request.HorasCompletadas;
        practica.Estado = EstadoPractica.Finalizada;
        await db.SaveChangesAsync(ct);

        return (await ConsultasPractica.DeEmpresaAsync(db.Practicas.Where(p => p.Id == id), ct)).Single();
    }
}

/// <summary>POST /empresa/practicas/{id}/evaluacion (HU-E08): la empresa evalúa al practicante, una sola vez.</summary>
public sealed class EvaluarPracticanteHandler(IAppDbContext db)
{
    public async Task<PracticaEmpresaDto> EjecutarAsync(Guid id, EvaluarRequest request, CancellationToken ct)
    {
        var practica = await ConsultasPractica.ExigirAsync(db, id, ct);
        ConsultasPractica.ExigirFinalizada(practica);
        if (await db.EvaluacionesPracticante.AnyAsync(e => e.PracticaId == id, ct))
            throw ConsultasPractica.Duplicada();

        db.EvaluacionesPracticante.Add(new EvaluacionPracticante
        {
            EmpresaId = practica.EmpresaId, PracticaId = practica.Id,
            Calificacion = request.Calificacion!.Value, Comentario = ConsultasPractica.Comentario(request.Comentario),
        });
        await ConsultasPractica.GuardarEvaluacionAsync(db, ct);

        return (await ConsultasPractica.DeEmpresaAsync(db.Practicas.Where(p => p.Id == id), ct)).Single();
    }
}

/// <summary>
/// POST /empresa/practicas/{id}/contratacion (HU-E09): la empresa indica si contrató al practicante al finalizar.
/// Solo con la práctica finalizada. Se puede corregir mientras tanto: cuenta la última respuesta, para medir la empleabilidad.
/// </summary>
public sealed class RegistrarContratacionHandler(IAppDbContext db)
{
    public async Task<PracticaEmpresaDto> EjecutarAsync(Guid id, RegistrarContratacionRequest request, CancellationToken ct)
    {
        var practica = await ConsultasPractica.ExigirAsync(db, id, ct);
        if (practica.Estado != EstadoPractica.Finalizada)
            throw new ReglaNegocioException(CodigosError.PracticaNoFinalizada, "Solo se puede registrar la contratación de una práctica finalizada.");

        practica.FueContratado = request.FueContratado!.Value;
        await db.SaveChangesAsync(ct);

        return (await ConsultasPractica.DeEmpresaAsync(db.Practicas.Where(p => p.Id == id), ct)).Single();
    }
}

// ----- Estudiante -----

/// <summary>GET /estudiantes/me/practicas: su práctica (como máximo una, porque solo puede aceptar una oferta).</summary>
public sealed class ListarMisPracticasHandler(IAppDbContext db)
{
    public Task<List<MiPracticaDto>> EjecutarAsync(CancellationToken ct) => ConsultasPractica.DelEstudianteAsync(db.Practicas, ct);
}

/// <summary>POST /estudiantes/me/practicas/{id}/evaluacion (HU-09): el estudiante evalúa a la empresa, una sola vez y sin que se sepa quién fue.</summary>
public sealed class EvaluarEmpresaHandler(IAppDbContext db)
{
    public async Task<MiPracticaDto> EjecutarAsync(Guid id, EvaluarRequest request, CancellationToken ct)
    {
        var practica = await ConsultasPractica.ExigirAsync(db, id, ct);
        ConsultasPractica.ExigirFinalizada(practica);
        if (await db.EvaluacionesEmpresa.AnyAsync(e => e.PracticaId == id, ct))
            throw ConsultasPractica.Duplicada();

        db.EvaluacionesEmpresa.Add(new EvaluacionEmpresa
        {
            EmpresaId = practica.EmpresaId, PracticaId = practica.Id,
            Calificacion = request.Calificacion!.Value, Comentario = ConsultasPractica.Comentario(request.Comentario),
        });
        await ConsultasPractica.GuardarEvaluacionAsync(db, ct);

        return (await ConsultasPractica.DelEstudianteAsync(db.Practicas.Where(p => p.Id == id), ct)).Single();
    }
}
