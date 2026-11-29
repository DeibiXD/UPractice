namespace UPractice.Application.Features.Admin;

internal static class NormalizadorNombreAdmin
{
    public static string Normalizar(string nombre) =>
        string.Join(" ", nombre.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries));

    public static bool Equivalentes(string existente, string normalizado) =>
        string.Equals(Normalizar(existente), normalizado, StringComparison.OrdinalIgnoreCase);
}
