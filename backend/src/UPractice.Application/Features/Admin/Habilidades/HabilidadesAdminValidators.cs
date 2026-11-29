using FluentValidation;

namespace UPractice.Application.Features.Admin.Habilidades;

public sealed class CrearHabilidadAdminValidator : AbstractValidator<CrearHabilidadRequestDto>
{
    public CrearHabilidadAdminValidator() =>
        RuleFor(x => x.Nombre)
            .Must(nombre => nombre is not null && NormalizadorNombreAdmin.Normalizar(nombre).Length is > 0 and <= 150)
            .WithMessage("El nombre de la habilidad es obligatorio y no debe exceder 150 caracteres.");
}

public sealed class ActualizarHabilidadAdminValidator : AbstractValidator<ActualizarHabilidadRequestDto>
{
    public ActualizarHabilidadAdminValidator() =>
        RuleFor(x => x.Nombre)
            .Must(nombre => nombre is not null && NormalizadorNombreAdmin.Normalizar(nombre).Length is > 0 and <= 150)
            .WithMessage("El nombre de la habilidad es obligatorio y no debe exceder 150 caracteres.");
}
