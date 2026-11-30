using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UPractice.Application.Features.Practicas;
using UPractice.Domain.Enums;

namespace UPractice.Api.Controllers;

/// <summary>Practicantes de la empresa: cierre de la práctica (HU-07) y evaluación del practicante (HU-E08).</summary>
[ApiController]
[Route("api/v1/empresa/practicas")]
[Authorize(Roles = "AdminEmpresa,Reclutador")]
[Produces("application/json")]
public sealed class EmpresaPracticasController : ControllerBase
{
    /// <summary>Prácticas de la empresa, primero las que están en curso.</summary>
    /// <param name="estado">Opcional: solo las prácticas en ese estado.</param>
    [HttpGet]
    [ProducesResponseType<List<PracticaEmpresaDto>>(StatusCodes.Status200OK)]
    public Task<List<PracticaEmpresaDto>> Listar(
        [FromQuery] EstadoPractica? estado, [FromServices] ListarPracticasEmpresaHandler handler, CancellationToken ct)
        => handler.EjecutarAsync(estado, ct);

    /// <summary>Cierra la práctica con la fecha de fin y las horas completadas.</summary>
    [HttpPost("{id:guid}/finalizar")]
    [ProducesResponseType<PracticaEmpresaDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public Task<PracticaEmpresaDto> Finalizar(
        Guid id, FinalizarPracticaRequest request, [FromServices] FinalizarPracticaHandler handler, CancellationToken ct)
        => handler.EjecutarAsync(id, request, ct);

    /// <summary>Evalúa al practicante (1 a 5 y comentario). Solo una vez y con la práctica finalizada.</summary>
    [HttpPost("{id:guid}/evaluacion")]
    [ProducesResponseType<PracticaEmpresaDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public Task<PracticaEmpresaDto> Evaluar(
        Guid id, EvaluarRequest request, [FromServices] EvaluarPracticanteHandler handler, CancellationToken ct)
        => handler.EjecutarAsync(id, request, ct);

    /// <summary>Indica si la empresa contrató al practicante (HU-E09). Solo con la práctica finalizada; se puede corregir.</summary>
    [HttpPost("{id:guid}/contratacion")]
    [ProducesResponseType<PracticaEmpresaDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public Task<PracticaEmpresaDto> RegistrarContratacion(
        Guid id, RegistrarContratacionRequest request, [FromServices] RegistrarContratacionHandler handler, CancellationToken ct)
        => handler.EjecutarAsync(id, request, ct);
}

/// <summary>Práctica del estudiante y su evaluación de la empresa (HU-09).</summary>
[ApiController]
[Route("api/v1/estudiantes/me/practicas")]
[Authorize(Roles = "Estudiante")]
[Produces("application/json")]
public sealed class MisPracticasController : ControllerBase
{
    /// <summary>Su práctica (como máximo una), con la evaluación que dio y la que recibió.</summary>
    [HttpGet]
    [ProducesResponseType<List<MiPracticaDto>>(StatusCodes.Status200OK)]
    public Task<List<MiPracticaDto>> Listar([FromServices] ListarMisPracticasHandler handler, CancellationToken ct)
        => handler.EjecutarAsync(ct);

    /// <summary>Evalúa a la empresa (1 a 5 y comentario). La empresa no sabe quién la evaluó.</summary>
    [HttpPost("{id:guid}/evaluacion")]
    [ProducesResponseType<MiPracticaDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity)]
    public Task<MiPracticaDto> Evaluar(
        Guid id, EvaluarRequest request, [FromServices] EvaluarEmpresaHandler handler, CancellationToken ct)
        => handler.EjecutarAsync(id, request, ct);
}
