using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UPractice.Application.Features.Admin.Habilidades;

namespace UPractice.Api.Controllers;

/// <summary>Administración del catálogo estandarizado de habilidades.</summary>
[ApiController]
[Route("api/v1/admin/habilidades")]
[Authorize(Roles = "SuperAdmin")]
[Produces("application/json")]
public sealed class AdminHabilidadesController : ControllerBase
{
    /// <summary>Crea una habilidad del catálogo.</summary>
    [HttpPost]
    [EndpointSummary("Crea una habilidad")]
    [ProducesResponseType<HabilidadAdminDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<HabilidadAdminDto>> Crear(
        CrearHabilidadRequestDto request,
        [FromServices] CrearHabilidadAdminHandler handler,
        CancellationToken ct)
    {
        var respuesta = await handler.EjecutarAsync(request, ct);
        return Created("/api/v1/admin/habilidades", respuesta);
    }

    /// <summary>Actualiza el nombre de una habilidad existente.</summary>
    [HttpPut("{id:guid}")]
    [EndpointSummary("Actualiza una habilidad")]
    [ProducesResponseType<HabilidadAdminDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public Task<HabilidadAdminDto> Actualizar(
        Guid id,
        ActualizarHabilidadRequestDto request,
        [FromServices] ActualizarHabilidadAdminHandler handler,
        CancellationToken ct) => handler.EjecutarAsync(id, request, ct);
}
