using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UPractice.Application.Features.Coordinacion.Habilitaciones;

namespace UPractice.Api.Controllers;

/// <summary>Resolución de solicitudes de habilitación dirigidas a la universidad del coordinador.</summary>
[ApiController]
[Route("api/v1/coordinacion/habilitaciones")]
[Authorize(Roles = "Coordinador")]
[Produces("application/json")]
public sealed class CoordinacionHabilitacionesController : ControllerBase
{
    /// <summary>Lista las solicitudes de habilitación de su universidad; por defecto, solo las Pendientes.</summary>
    [HttpGet]
    [ProducesResponseType<IReadOnlyList<HabilitacionCoordinacionDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden, "application/problem+json")]
    public Task<IReadOnlyList<HabilitacionCoordinacionDto>> Listar(
        [FromQuery] ListarHabilitacionesRequest request,
        [FromServices] ListarHabilitacionesHandler handler,
        CancellationToken ct) => handler.EjecutarAsync(request, ct);

    /// <summary>Aprueba o rechaza una solicitud Pendiente de su universidad.</summary>
    [HttpPatch("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound, "application/problem+json")]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status422UnprocessableEntity, "application/problem+json")]
    public async Task<IActionResult> Resolver(
        Guid id,
        ResolverHabilitacionRequest request,
        [FromServices] ResolverHabilitacionHandler handler,
        CancellationToken ct)
    {
        await handler.EjecutarAsync(id, request, ct);
        return NoContent();
    }
}
