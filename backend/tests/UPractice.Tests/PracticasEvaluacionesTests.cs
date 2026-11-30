using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using UPractice.Application.Abstracciones;
using UPractice.Domain.Enums;
using UPractice.Tests.Infraestructura;

namespace UPractice.Tests;

/// <summary>
/// HU-07 (cierre), HU-E08 y HU-09 (evaluación mutua), HU-10 (reputación) y los rankings de empresas y universidades.
/// Las prácticas de demostración están apagadas en las pruebas (Seed:DemoPracticas = false): cada prueba crea la suya
/// aceptando una oferta, y EscenarioPostulaciones la borra al terminar.
/// </summary>
[Collection(ColeccionApi.Nombre)]
public sealed class PracticasEvaluacionesTests(ApiFixture api)
{
    private const string RutaEmpresa = "/api/v1/empresa/practicas";
    private const string RutaEstudiante = "/api/v1/estudiantes/me/practicas";

    [Fact]
    public async Task Ciclo_completo_aceptar_cerrar_evaluar_y_rankings()
    {
        await using var e = new EscenarioPostulaciones(api);
        var (estudiante, digital, practicaId) = await PracticaEnCursoAsync(e);
        var hoy = api.Servicio<IFechaHonduras>().Hoy();

        // Al aceptar la oferta nace la práctica, en curso desde hoy.
        var mia = Assert.Single((await Json(await estudiante.GetAsync(RutaEstudiante))).EnumerateArray());
        Assert.Equal(practicaId, mia.GetProperty("id").GetGuid());
        Assert.Equal("EnCurso", mia.GetProperty("estado").GetString());
        Assert.Equal(hoy.ToString("yyyy-MM-dd"), mia.GetProperty("fechaInicio").GetString());
        Assert.False(mia.GetProperty("puedeEvaluar").GetBoolean());

        var deEmpresa = (await Json(await digital.GetAsync(RutaEmpresa))).EnumerateArray().Single(p => p.GetProperty("id").GetGuid() == practicaId);
        Assert.Equal("Prueba Postulante", deEmpresa.GetProperty("estudiante").GetString());
        Assert.Equal("UNAH", deEmpresa.GetProperty("universidad").GetString());
        Assert.True(deEmpresa.GetProperty("puedeFinalizar").GetBoolean());

        // Nadie evalúa una práctica en curso.
        await RespuestasApi.ProblemaAsync(await Evaluar(digital, $"{RutaEmpresa}/{practicaId}", 4), HttpStatusCode.UnprocessableEntity, "PRACTICA_NO_FINALIZADA");
        await RespuestasApi.ProblemaAsync(await Evaluar(estudiante, $"{RutaEstudiante}/{practicaId}", 5), HttpStatusCode.UnprocessableEntity, "PRACTICA_NO_FINALIZADA");

        // HU-07: la empresa la cierra una sola vez.
        var cerrada = await digital.PostAsJsonAsync($"{RutaEmpresa}/{practicaId}/finalizar", new { fechaFin = hoy, horasCompletadas = 480 });
        Assert.Equal(HttpStatusCode.OK, cerrada.StatusCode);
        var cerradaJson = await Json(cerrada);
        Assert.Equal("Finalizada", cerradaJson.GetProperty("estado").GetString());
        Assert.Equal(480, cerradaJson.GetProperty("horasCompletadas").GetInt32());
        Assert.True(cerradaJson.GetProperty("puedeEvaluar").GetBoolean());
        await RespuestasApi.ProblemaAsync(
            await digital.PostAsJsonAsync($"{RutaEmpresa}/{practicaId}/finalizar", new { fechaFin = hoy, horasCompletadas = 480 }),
            HttpStatusCode.UnprocessableEntity, "TRANSICION_INVALIDA");

        // HU-E08: la empresa evalúa al practicante una sola vez.
        var evaluada = await Json(await Evaluar(digital, $"{RutaEmpresa}/{practicaId}", 4, "  Buen trabajo en equipo.  "));
        Assert.Equal(4, evaluada.GetProperty("evaluacionPracticante").GetProperty("calificacion").GetInt32());
        Assert.Equal("Buen trabajo en equipo.", evaluada.GetProperty("evaluacionPracticante").GetProperty("comentario").GetString());
        Assert.False(evaluada.GetProperty("puedeEvaluar").GetBoolean());
        await RespuestasApi.ProblemaAsync(await Evaluar(digital, $"{RutaEmpresa}/{practicaId}", 2), HttpStatusCode.Conflict, "EVALUACION_DUPLICADA");

        // HU-09: el estudiante ve lo que recibió y evalúa a la empresa (comentario vacío = sin comentario).
        mia = Assert.Single((await Json(await estudiante.GetAsync(RutaEstudiante))).EnumerateArray());
        Assert.Equal(4, mia.GetProperty("evaluacionRecibida").GetProperty("calificacion").GetInt32());
        Assert.True(mia.GetProperty("puedeEvaluar").GetBoolean());
        var mias = await Json(await Evaluar(estudiante, $"{RutaEstudiante}/{practicaId}", 5, "   "));
        Assert.Equal(5, mias.GetProperty("miEvaluacion").GetProperty("calificacion").GetInt32());
        Assert.Equal(JsonValueKind.Null, mias.GetProperty("miEvaluacion").GetProperty("comentario").ValueKind);
        await RespuestasApi.ProblemaAsync(await Evaluar(estudiante, $"{RutaEstudiante}/{practicaId}", 1), HttpStatusCode.Conflict, "EVALUACION_DUPLICADA");

        // La empresa no ve la evaluación que recibió ni quién la hizo (D-11).
        deEmpresa = (await Json(await digital.GetAsync(RutaEmpresa))).EnumerateArray().Single(p => p.GetProperty("id").GetGuid() == practicaId);
        Assert.False(deEmpresa.TryGetProperty("miEvaluacion", out _));
        Assert.False(deEmpresa.TryGetProperty("evaluacionEmpresa", out _));

        // Rankings: con una sola práctica evaluada, cada lista tiene una fila.
        using var coordinador = await Cliente(Datos.CoordinadorUnitec);
        var empresa = Assert.Single((await Json(await coordinador.GetAsync("/api/v1/rankings/empresas"))).EnumerateArray());
        Assert.Equal("Soluciones Digitales HN", empresa.GetProperty("nombre").GetString());
        Assert.Equal(1, empresa.GetProperty("posicion").GetInt32());
        Assert.Equal(5m, empresa.GetProperty("promedio").GetDecimal());
        Assert.Equal(1, empresa.GetProperty("totalEvaluaciones").GetInt32());

        var universidad = Assert.Single((await Json(await digital.GetAsync("/api/v1/rankings/universidades"))).EnumerateArray());
        Assert.Equal("UNAH", universidad.GetProperty("siglas").GetString());
        Assert.Equal(4m, universidad.GetProperty("promedio").GetDecimal());

        // HU-10: la reputación aparece en el detalle de cualquier vacante de la empresa.
        using var ana = await Cliente(Datos.EstudianteUnah);
        var vacante = (await Datos.VacantesAsync(api)).First(v => v.Empresa.NombreComercial == "Soluciones Digitales HN" && v.Estado == EstadoVacante.Publicada);
        var reputacion = (await Json(await ana.GetAsync($"/api/v1/vacantes/{vacante.Id}"))).GetProperty("reputacionEmpresa");
        Assert.Equal(5m, reputacion.GetProperty("promedio").GetDecimal());
        Assert.Equal(1, reputacion.GetProperty("totalEvaluaciones").GetInt32());

        var otra = (await Datos.VacantesAsync(api)).First(v => v.Empresa.NombreComercial == "Finanzas Centroamérica" && v.Estado == EstadoVacante.Publicada);
        var sinEvaluaciones = (await Json(await ana.GetAsync($"/api/v1/vacantes/{otra.Id}"))).GetProperty("reputacionEmpresa");
        Assert.Equal(JsonValueKind.Null, sinEvaluaciones.GetProperty("promedio").ValueKind);
        Assert.Equal(0, sinEvaluaciones.GetProperty("totalEvaluaciones").GetInt32());
    }

    [Fact]
    public async Task Validaciones_del_cierre_y_de_la_evaluacion()
    {
        await using var e = new EscenarioPostulaciones(api);
        var (_, digital, practicaId) = await PracticaEnCursoAsync(e);
        var hoy = api.Servicio<IFechaHonduras>().Hoy();
        var finalizar = $"{RutaEmpresa}/{practicaId}/finalizar";

        var vacio = (await RespuestasApi.ProblemaAsync(await digital.PostAsJsonAsync(finalizar, new { }), HttpStatusCode.BadRequest)).GetProperty("errors");
        Assert.Equal("Indique la fecha de cierre.", vacio.GetProperty("fechaFin")[0].GetString());
        Assert.Equal("Indique las horas completadas (1 a 2000).", vacio.GetProperty("horasCompletadas")[0].GetString());
        Assert.Equal("Indique las horas completadas (1 a 2000).",
            await RespuestasApi.ErrorCampoAsync(await digital.PostAsJsonAsync(finalizar, new { fechaFin = hoy, horasCompletadas = 2001 }), "horasCompletadas"));
        Assert.Equal("La fecha de cierre no puede ser anterior al inicio de la práctica.",
            await RespuestasApi.ErrorCampoAsync(await digital.PostAsJsonAsync(finalizar, new { fechaFin = hoy.AddDays(-1), horasCompletadas = 10 }), "fechaFin"));
        Assert.Equal("La fecha de cierre no puede ser posterior a hoy.",
            await RespuestasApi.ErrorCampoAsync(await digital.PostAsJsonAsync(finalizar, new { fechaFin = hoy.AddDays(1), horasCompletadas = 10 }), "fechaFin"));

        Assert.Equal(HttpStatusCode.OK, (await digital.PostAsJsonAsync(finalizar, new { fechaFin = hoy, horasCompletadas = 10 })).StatusCode);
        var evaluar = $"{RutaEmpresa}/{practicaId}/evaluacion";
        var errores = (await RespuestasApi.ProblemaAsync(
            await digital.PostAsJsonAsync(evaluar, new { calificacion = 6, comentario = new string('x', 1001) }), HttpStatusCode.BadRequest)).GetProperty("errors");
        Assert.Equal("Califique de 1 a 5.", errores.GetProperty("calificacion")[0].GetString());
        Assert.Equal("Máximo 1000 caracteres.", errores.GetProperty("comentario")[0].GetString());
        Assert.Equal("Califique de 1 a 5.", await RespuestasApi.ErrorCampoAsync(await digital.PostAsJsonAsync(evaluar, new { }), "calificacion"));
    }

    [Fact]
    public async Task La_empresa_registra_si_contrato_al_practicante()
    {
        await using var e = new EscenarioPostulaciones(api);
        var (estudiante, digital, practicaId) = await PracticaEnCursoAsync(e);
        var hoy = api.Servicio<IFechaHonduras>().Hoy();
        var ruta = $"{RutaEmpresa}/{practicaId}/contratacion";

        // En curso: todavía no se puede, y la lista no trae respuesta ni permiso.
        await RespuestasApi.ProblemaAsync(await digital.PostAsJsonAsync(ruta, new { fueContratado = true }), HttpStatusCode.UnprocessableEntity, "PRACTICA_NO_FINALIZADA");
        var enCurso = (await Json(await digital.GetAsync(RutaEmpresa))).EnumerateArray().Single(p => p.GetProperty("id").GetGuid() == practicaId);
        Assert.Equal(JsonValueKind.Null, enCurso.GetProperty("fueContratado").ValueKind);
        Assert.False(enCurso.GetProperty("puedeRegistrarContratacion").GetBoolean());

        Assert.Equal(HttpStatusCode.OK, (await digital.PostAsJsonAsync($"{RutaEmpresa}/{practicaId}/finalizar", new { fechaFin = hoy, horasCompletadas = 300 })).StatusCode);

        // Un cuerpo vacío no cuenta como "no contratado".
        Assert.Equal("Indique si contrató al practicante.", await RespuestasApi.ErrorCampoAsync(await digital.PostAsJsonAsync(ruta, new { }), "fueContratado"));

        var contratado = await Json(await digital.PostAsJsonAsync(ruta, new { fueContratado = true }));
        Assert.True(contratado.GetProperty("fueContratado").GetBoolean());
        Assert.True(contratado.GetProperty("puedeRegistrarContratacion").GetBoolean());

        // Se puede corregir: vale la última respuesta.
        var corregido = await Json(await digital.PostAsJsonAsync(ruta, new { fueContratado = false }));
        Assert.False(corregido.GetProperty("fueContratado").GetBoolean());
        var listada = (await Json(await digital.GetAsync(RutaEmpresa))).EnumerateArray().Single(p => p.GetProperty("id").GetGuid() == practicaId);
        Assert.False(listada.GetProperty("fueContratado").GetBoolean());

        // Otra empresa: 404; el estudiante no usa esta ruta.
        using var finanzas = await Cliente(Datos.ReclutadorFinanzas);
        await RespuestasApi.ProblemaAsync(await finanzas.PostAsJsonAsync(ruta, new { fueContratado = true }), HttpStatusCode.NotFound);
        Assert.Equal(HttpStatusCode.Forbidden, (await estudiante.PostAsJsonAsync(ruta, new { fueContratado = true })).StatusCode);
    }

    [Fact]
    public async Task Otra_empresa_otro_estudiante_y_otros_roles_no_acceden()
    {
        await using var e = new EscenarioPostulaciones(api);
        var (estudiante, _, practicaId) = await PracticaEnCursoAsync(e);
        var hoy = api.Servicio<IFechaHonduras>().Hoy();

        // Otra empresa: no la ve, no la cierra ni la evalúa (404, no 403).
        using var finanzas = await Cliente(Datos.ReclutadorFinanzas);
        Assert.DoesNotContain((await Json(await finanzas.GetAsync(RutaEmpresa))).EnumerateArray(), p => p.GetProperty("id").GetGuid() == practicaId);
        await RespuestasApi.ProblemaAsync(
            await finanzas.PostAsJsonAsync($"{RutaEmpresa}/{practicaId}/finalizar", new { fechaFin = hoy, horasCompletadas = 10 }), HttpStatusCode.NotFound);
        await RespuestasApi.ProblemaAsync(await Evaluar(finanzas, $"{RutaEmpresa}/{practicaId}", 1), HttpStatusCode.NotFound);

        // Otro estudiante: no la ve ni evalúa.
        using var ana = await Cliente(Datos.EstudianteUnah);
        Assert.Empty((await Json(await ana.GetAsync(RutaEstudiante))).EnumerateArray());
        await RespuestasApi.ProblemaAsync(await Evaluar(ana, $"{RutaEstudiante}/{practicaId}", 1), HttpStatusCode.NotFound);

        // Cada lado usa solo sus rutas; los rankings exigen sesión.
        Assert.Equal(HttpStatusCode.Forbidden, (await estudiante.GetAsync(RutaEmpresa)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await finanzas.GetAsync(RutaEstudiante)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await api.CreateClient().GetAsync("/api/v1/rankings/empresas")).StatusCode);
    }

    /// <summary>Un estudiante nuevo se postula a una vacante de Soluciones Digitales, recibe la oferta y la acepta.</summary>
    private async Task<(HttpClient Estudiante, HttpClient Digital, Guid PracticaId)> PracticaEnCursoAsync(EscenarioPostulaciones e)
    {
        var vacanteId = await e.CrearVacanteAsync();
        var est = await e.CrearEstudianteAsync();
        var estudiante = await Cliente(est.Correo);
        var digital = await Cliente(Datos.ReclutadorDigital);

        var creada = await estudiante.PostAsJsonAsync($"/api/v1/vacantes/{vacanteId}/postulaciones", new { curriculumId = est.CurriculumId });
        Assert.Equal(HttpStatusCode.Created, creada.StatusCode);
        var postulacionId = (await Json(creada)).GetProperty("id").GetGuid();
        foreach (var estado in new[] { "EnRevision", "Oferta" })
        {
            var cambio = await digital.SendAsync(new HttpRequestMessage(HttpMethod.Patch, $"/api/v1/empresa/postulaciones/{postulacionId}/estado")
            {
                Content = JsonContent.Create(new { nuevoEstado = estado }),
            });
            Assert.Equal(HttpStatusCode.OK, cambio.StatusCode);
        }
        var aceptada = await estudiante.PostAsJsonAsync($"/api/v1/estudiantes/me/postulaciones/{postulacionId}/respuesta-oferta", new { aceptar = true });
        Assert.Equal(HttpStatusCode.OK, aceptada.StatusCode);

        var practica = (await Json(await digital.GetAsync(RutaEmpresa))).EnumerateArray().Single(p => p.GetProperty("postulacionId").GetGuid() == postulacionId);
        return (estudiante, digital, practica.GetProperty("id").GetGuid());
    }

    private static Task<HttpResponseMessage> Evaluar(HttpClient cliente, string rutaPractica, int calificacion, string? comentario = null) =>
        cliente.PostAsJsonAsync($"{rutaPractica}/evaluacion", new { calificacion, comentario });

    private Task<HttpClient> Cliente(string correo) => api.ClienteAutenticadoAsync(correo, ApiFixture.PasswordDemo);

    private static async Task<JsonElement> Json(HttpResponseMessage respuesta)
    {
        Assert.True(respuesta.IsSuccessStatusCode, $"{(int)respuesta.StatusCode}: {await respuesta.Content.ReadAsStringAsync()}");
        return await respuesta.Content.ReadFromJsonAsync<JsonElement>();
    }
}
