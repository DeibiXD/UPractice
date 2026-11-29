using FluentValidation;

namespace UPractice.Application.Features.Admin.Facultades;

public sealed class CrearFacultadAdminValidator : AbstractValidator<CrearFacultadRequestDto>
{
    public CrearFacultadAdminValidator() => ReglasNombre();

    private void ReglasNombre() =>
        RuleFor(x => x.Nombre)
            .Must(nombre => nombre is not null && NormalizadorNombreAdmin.Normalizar(nombre).Length is > 0 and <= 150)
            .WithMessage("El nombre de la facultad es obligatorio y no debe exceder 150 caracteres.");
}

public sealed class ActualizarFacultadAdminValidator : AbstractValidator<ActualizarFacultadRequestDto>
{
    public ActualizarFacultadAdminValidator() =>
        RuleFor(x => x.Nombre)
            .Must(nombre => nombre is not null && NormalizadorNombreAdmin.Normalizar(nombre).Length is > 0 and <= 150)
            .WithMessage("El nombre de la facultad es obligatorio y no debe exceder 150 caracteres.");
}
