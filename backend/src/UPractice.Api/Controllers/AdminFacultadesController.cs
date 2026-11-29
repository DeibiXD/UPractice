using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UPractice.Application.Features.Admin.Carreras;
using UPractice.Application.Features.Admin.Facultades;

namespace UPractice.Api.Controllers;

/// <summary>Administración de facultades y carreras bajo las universidades.</summary>
[ApiController]
[Route("api/v1/admin")]
[Authorize(Roles = "SuperAdmin")]
[Produces("application/json")]
public sealed class AdminFacultadesController : ControllerBase
{
    /// <summary>Lista facultades y todas sus carreras, activas e inactivas, para una universidad.</summary>
    [HttpGet("universidades/{id:guid}/facultades")]
    [EndpointSummary("Lista facultades y carreras de una universidad")]
    [ProducesResponseType<IReadOnlyList<FacultadAdminDto>>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<IReadOnlyList<FacultadAdminDto>> Listar(
        Guid id, [FromServices] ListarFacultadesAdminHandler handler, CancellationToken ct) =>
        handler.EjecutarAsync(id, ct);

    /// <summary>Crea una facultad en la universidad indicada.</summary>
    [HttpPost("universidades/{id:guid}/facultades")]
    [EndpointSummary("Crea una facultad")]
    [ProducesResponseType<FacultadAdminDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<FacultadAdminDto>> Crear(
        Guid id,
        CrearFacultadRequestDto request,
        [FromServices] CrearFacultadAdminHandler handler,
        CancellationToken ct)
    {
        var respuesta = await handler.EjecutarAsync(id, request, ct);
        return Created($"/api/v1/admin/universidades/{id}/facultades", respuesta);
    }

    /// <summary>Actualiza el nombre de una facultad sin alterar sus carreras.</summary>
    [HttpPut("facultades/{id:guid}")]
    [EndpointSummary("Actualiza una facultad")]
    [ProducesResponseType<FacultadAdminDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public Task<FacultadAdminDto> Actualizar(
        Guid id,
        ActualizarFacultadRequestDto request,
        [FromServices] ActualizarFacultadAdminHandler handler,
        CancellationToken ct) => handler.EjecutarAsync(id, request, ct);

    /// <summary>Crea una carrera bajo la facultad indicada.</summary>
    [HttpPost("facultades/{id:guid}/carreras")]
    [EndpointSummary("Crea una carrera")]
    [ProducesResponseType<CarreraAdminDto>(StatusCodes.Status201Created)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public async Task<ActionResult<CarreraAdminDto>> CrearCarrera(
        Guid id,
        CrearCarreraRequestDto request,
        [FromServices] CrearCarreraAdminHandler handler,
        CancellationToken ct)
    {
        var respuesta = await handler.EjecutarAsync(id, request, ct);
        return Created($"/api/v1/admin/facultades/{id}/carreras", respuesta);
    }

    /// <summary>Actualiza el nombre de una carrera.</summary>
    [HttpPut("carreras/{id:guid}")]
    [EndpointSummary("Actualiza una carrera")]
    [ProducesResponseType<CarreraAdminDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status409Conflict)]
    public Task<CarreraAdminDto> ActualizarCarrera(
        Guid id,
        ActualizarCarreraRequestDto request,
        [FromServices] ActualizarCarreraAdminHandler handler,
        CancellationToken ct) => handler.EjecutarAsync(id, request, ct);

    /// <summary>Activa o desactiva una carrera sin eliminarla ni modificar referencias existentes.</summary>
    [HttpPatch("carreras/{id:guid}/estado")]
    [EndpointSummary("Cambia el estado de una carrera")]
    [ProducesResponseType<CarreraAdminDto>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public Task<CarreraAdminDto> CambiarEstado(
        Guid id,
        CambiarEstadoCarreraRequestDto request,
        [FromServices] CambiarEstadoCarreraAdminHandler handler,
        CancellationToken ct) => handler.EjecutarAsync(id, request, ct);
}
