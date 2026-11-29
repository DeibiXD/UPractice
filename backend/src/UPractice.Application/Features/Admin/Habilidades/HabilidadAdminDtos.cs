namespace UPractice.Application.Features.Admin.Habilidades;

public sealed record CrearHabilidadRequestDto(string Nombre);

public sealed record ActualizarHabilidadRequestDto(string Nombre);

public sealed record HabilidadAdminDto(Guid Id, string Nombre);
