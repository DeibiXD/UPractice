using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using UPractice.Domain.Entidades;
using UPractice.Domain.Enums;

namespace UPractice.Infrastructure.Persistencia.Seed;

/// <summary>
/// Prácticas de un ciclo anterior (solo demostración): cuatro egresados con la práctica finalizada y evaluada por
/// ambas partes, y uno con la práctica en curso para mostrar el cierre y la evaluación en vivo.
/// Usa vacantes cerradas propias, así no ocupa cupos de las vacantes publicadas del seed principal.
/// Es idempotente y funciona también sobre una base que ya tenía el seed principal (producción).
///
/// Resultado esperado de los rankings:
///   Empresas:      Soluciones Digitales HN 4.5 (2) · Finanzas Centroamérica 3.5 (2)
///   Universidades: UNAH 4.5 (2) · UNITEC 4.0 (2)
/// </summary>
internal sealed partial class Seeder
{
    private const string MarcaPracticasDemo = "valeria.mejia@unah.hn";

    private async Task SembrarPracticasDemoAsync(CancellationToken ct)
    {
        if (await db.Usuarios.AnyAsync(u => u.Correo == MarcaPracticasDemo, ct)) return;

        var password = configuration["Seed:DemoPassword"];
        var digital = await db.Empresas.FirstOrDefaultAsync(e => e.Rtn == "08019020000011", ct);
        var finanzas = await db.Empresas.FirstOrDefaultAsync(e => e.Rtn == "05019020000022", ct);
        if (string.IsNullOrWhiteSpace(password) || digital is null || finanzas is null) return;

        var hash = hasher.Hashear(password);
        var ahora = DateTime.UtcNow;
        var hoy = DateOnly.FromDateTime(ahora.AddHours(-6));   // fecha de Honduras (UTC-6)

        var unah = await db.Universidades.SingleAsync(u => u.DominioCorreo == "unah.hn", ct);
        var unitec = await db.Universidades.SingleAsync(u => u.DominioCorreo == "unitec.edu", ct);
        var coordUnah = await db.Usuarios.SingleAsync(u => u.Correo == "coordinacion@unah.hn", ct);
        var coordUnitec = await db.Usuarios.SingleAsync(u => u.Correo == "coordinacion@unitec.edu", ct);
        var reclutaDigital = await db.Usuarios.SingleAsync(u => u.Correo == "rrhh@digitales.example.com", ct);
        var adminFinanzas = await db.Usuarios.SingleAsync(u => u.Correo == "admin@finanzas.example.com", ct);

        var sistemasUnah = await CarreraAsync(unah, "Ingeniería en Sistemas");
        var contaduriaUnah = await CarreraAsync(unah, "Contaduría Pública y Finanzas");
        var sistemasUnitec = await CarreraAsync(unitec, "Ingeniería en Sistemas Computacionales");
        var finanzasUnitec = await CarreraAsync(unitec, "Licenciatura en Finanzas");

        // ----- Vacantes del ciclo anterior (cerradas) -----
        var soporte = VacanteCerrada(digital, reclutaDigital, "Practicante de soporte técnico",
            "Atención de incidencias de usuarios, mantenimiento de equipos y documentación de la mesa de ayuda.",
            "Tegucigalpa", sistemasUnah, sistemasUnitec);
        var auditoria = VacanteCerrada(finanzas, adminFinanzas, "Practicante de auditoría interna",
            "Revisión de controles internos, muestreo de transacciones y apoyo en el informe de auditoría.",
            "San Pedro Sula", contaduriaUnah, finanzasUnitec);

        // ----- Egresados con práctica finalizada y evaluada por ambas partes -----
        Egresado("valeria.mejia@unah.hn", "Valeria", "Mejía", unah, sistemasUnah, "20181002345", 88.4m, coordUnah, soporte, reclutaDigital,
            (5, "Excelente acompañamiento del equipo y tareas reales desde la primera semana."),
            (5, "Muy proactiva; resolvió incidencias con autonomía."));
        Egresado("jose.flores@unah.hn", "José", "Flores", unah, contaduriaUnah, "20181003456", 81m, coordUnah, auditoria, adminFinanzas,
            (3, "Aprendí mucho, aunque faltó orientación al inicio."),
            (4, "Ordenado y puntual con los reportes."));
        Egresado("andrea.paz@unitec.edu", "Andrea", "Paz", unitec, sistemasUnitec, "11811045", 92.7m, coordUnitec, soporte, reclutaDigital,
            (4, "Buen ambiente de trabajo y horarios flexibles."),
            (5, "Excelente nivel técnico y comunicación."));
        Egresado("marco.reyes@unitec.edu", "Marco", "Reyes", unitec, finanzasUnitec, "11811078", 79.5m, coordUnitec, auditoria, adminFinanzas,
            (4, "Proyecto interesante y buen trato del supervisor."),
            (3, "Cumplió, pero debe mejorar la atención al detalle."));

        // ----- Practicante en curso: la empresa puede cerrarla y evaluarla durante la demostración -----
        Egresado("luis.ortiz@unah.hn", "Luis", "Ortiz", unah, sistemasUnah, "20191004567", 84m, coordUnah, soporte, reclutaDigital,
            evaluacionEmpresa: null, evaluacionPracticante: null, enCurso: true);

        await db.SaveChangesAsync(ct);
        logger.LogInformation("Prácticas y evaluaciones de demostración cargadas.");

        // ----- Helpers locales -----
        Task<Carrera> CarreraAsync(Universidad universidad, string nombre) =>
            db.Carreras.SingleAsync(c => c.Nombre == nombre && c.Facultad.UniversidadId == universidad.Id, ct);

        Vacante VacanteCerrada(Empresa empresa, Usuario autor, string titulo, string descripcion, string ubicacion, params Carrera[] carreras)
        {
            var vacante = new Vacante
            {
                EmpresaId = empresa.Id, CreadaPor = autor, Titulo = titulo, Descripcion = descripcion,
                Modalidad = Modalidad.Presencial, Ubicacion = ubicacion, Cupos = 3, Remunerada = true,
                Estado = EstadoVacante.Cerrada, FechaPublicacion = ahora.AddDays(-220), FechaCierre = hoy.AddDays(-190),
            };
            foreach (var carrera in carreras)
                vacante.Carreras.Add(new VacanteCarrera { Carrera = carrera });
            db.Vacantes.Add(vacante);
            return vacante;
        }

        void Egresado(string correo, string nombre, string apellido, Universidad universidad, Carrera carrera, string numeroCuenta,
            decimal indice, Usuario coordinador, Vacante vacante, Usuario reclutador,
            (short Calificacion, string Comentario)? evaluacionEmpresa, (short Calificacion, string Comentario)? evaluacionPracticante,
            bool enCurso = false)
        {
            var estudiante = new Usuario
            {
                Correo = correo, PasswordHash = hash, Nombre1 = nombre, Apellido1 = apellido, Rol = Rol.Estudiante, Universidad = universidad,
                Perfil = new PerfilEstudiante
                {
                    NumeroCuenta = numeroCuenta, Carrera = carrera, IndiceAcademico = indice, MostrarIndice = true,
                    EstadoVerificacion = EstadoVerificacion.Verificado, VerificadoPor = coordinador, FechaVerificacion = ahora.AddDays(-230),
                },
            };
            db.Usuarios.Add(estudiante);

            var cv = new Curriculum { Estudiante = estudiante, NombreVersion = "CV práctica", EsPrincipal = true };
            cv.ArchivoKey = $"curriculums/{estudiante.Id}/{cv.Id}.pdf";
            db.Curriculums.Add(cv);

            var postulacion = new Postulacion
            {
                EmpresaId = vacante.EmpresaId, Vacante = vacante, Estudiante = estudiante, Curriculum = cv,
                Estado = EstadoPostulacion.Aceptada, CumpleRequisitos = true, FechaPostulacion = ahora.AddDays(-215),
            };
            void Paso(EstadoPostulacion? anterior, EstadoPostulacion nuevo, Usuario autor, int diasAtras) =>
                postulacion.Historial.Add(new HistorialPostulacion
                {
                    EmpresaId = vacante.EmpresaId, EstadoAnterior = anterior, EstadoNuevo = nuevo, CambiadoPor = autor, Fecha = ahora.AddDays(-diasAtras),
                });
            Paso(null, EstadoPostulacion.Enviada, estudiante, 215);
            Paso(EstadoPostulacion.Enviada, EstadoPostulacion.EnRevision, reclutador, 212);
            Paso(EstadoPostulacion.EnRevision, EstadoPostulacion.Oferta, reclutador, 205);
            Paso(EstadoPostulacion.Oferta, EstadoPostulacion.Aceptada, estudiante, 203);
            db.Postulaciones.Add(postulacion);

            var practica = new Practica
            {
                EmpresaId = vacante.EmpresaId, Postulacion = postulacion,
                FechaInicio = enCurso ? hoy.AddDays(-60) : hoy.AddDays(-180),
                FechaFin = enCurso ? null : hoy.AddDays(-40),
                HorasCompletadas = enCurso ? null : 480,
                Estado = enCurso ? EstadoPractica.EnCurso : EstadoPractica.Finalizada,
            };
            db.Practicas.Add(practica);

            if (evaluacionEmpresa is { } paraEmpresa)
                db.EvaluacionesEmpresa.Add(new EvaluacionEmpresa
                {
                    EmpresaId = vacante.EmpresaId, Practica = practica, Calificacion = paraEmpresa.Calificacion, Comentario = paraEmpresa.Comentario,
                });
            if (evaluacionPracticante is { } paraPracticante)
                db.EvaluacionesPracticante.Add(new EvaluacionPracticante
                {
                    EmpresaId = vacante.EmpresaId, Practica = practica, Calificacion = paraPracticante.Calificacion, Comentario = paraPracticante.Comentario,
                });
        }
    }
}
