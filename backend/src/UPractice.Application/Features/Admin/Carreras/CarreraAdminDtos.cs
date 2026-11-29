namespace UPractice.Application.Features.Admin.Carreras;

public sealed record CrearCarreraRequestDto(string Nombre);

public sealed record ActualizarCarreraRequestDto(string Nombre);

public sealed record CambiarEstadoCarreraRequestDto(bool? Activa);

public sealed record CarreraAdminDto(Guid Id, string Nombre, bool Activa);
