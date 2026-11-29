using UPractice.Application.Features.Admin.Carreras;

namespace UPractice.Application.Features.Admin.Facultades;

public sealed record CrearFacultadRequestDto(string Nombre);

public sealed record ActualizarFacultadRequestDto(string Nombre);

public sealed record FacultadAdminDto(
    Guid Id,
    string Nombre,
    IReadOnlyList<CarreraAdminDto> Carreras);
