using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using UPractice.Application.Features.Reputacion;

namespace UPractice.Api.Controllers;

/// <summary>Rankings de empresas y universidades. Los ve cualquier usuario con sesión; solo exponen promedios y cantidades.</summary>
[ApiController]
[Route("api/v1/rankings")]
[Authorize]
[Produces("application/json")]
public sealed class RankingsController : ControllerBase
{
    /// <summary>Empresas activas según el promedio que les dieron los estudiantes al terminar la práctica.</summary>
    [HttpGet("empresas")]
    [ProducesResponseType<List<RankingEmpresaDto>>(StatusCodes.Status200OK)]
    public Task<List<RankingEmpresaDto>> Empresas([FromServices] RankingEmpresasHandler handler, CancellationToken ct)
        => handler.EjecutarAsync(ct);

    /// <summary>Universidades activas según el promedio que recibieron sus practicantes de parte de las empresas.</summary>
    [HttpGet("universidades")]
    [ProducesResponseType<List<RankingUniversidadDto>>(StatusCodes.Status200OK)]
    public Task<List<RankingUniversidadDto>> Universidades([FromServices] RankingUniversidadesHandler handler, CancellationToken ct)
        => handler.EjecutarAsync(ct);
}
