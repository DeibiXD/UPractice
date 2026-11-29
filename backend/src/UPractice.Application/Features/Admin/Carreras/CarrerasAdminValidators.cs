using FluentValidation;

namespace UPractice.Application.Features.Admin.Carreras;

public sealed class CrearCarreraAdminValidator : AbstractValidator<CrearCarreraRequestDto>
{
    public CrearCarreraAdminValidator() =>
        RuleFor(x => x.Nombre)
            .Must(nombre => nombre is not null && NormalizadorNombreAdmin.Normalizar(nombre).Length is > 0 and <= 150)
            .WithMessage("El nombre de la carrera es obligatorio y no debe exceder 150 caracteres.");
}

public sealed class ActualizarCarreraAdminValidator : AbstractValidator<ActualizarCarreraRequestDto>
{
    public ActualizarCarreraAdminValidator() =>
        RuleFor(x => x.Nombre)
            .Must(nombre => nombre is not null && NormalizadorNombreAdmin.Normalizar(nombre).Length is > 0 and <= 150)
            .WithMessage("El nombre de la carrera es obligatorio y no debe exceder 150 caracteres.");
}

public sealed class CambiarEstadoCarreraAdminValidator : AbstractValidator<CambiarEstadoCarreraRequestDto>
{
    public CambiarEstadoCarreraAdminValidator() =>
        RuleFor(x => x.Activa)
            .NotNull()
            .WithMessage("Indique si la carrera estará activa.");
}
