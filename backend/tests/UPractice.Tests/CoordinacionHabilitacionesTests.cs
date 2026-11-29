using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using UPractice.Application.Abstracciones;
using UPractice.Application.Features.Coordinacion.Habilitaciones;
using UPractice.Domain.Entidades;
using UPractice.Domain.Enums;
using UPractice.Tests.Infraestructura;
using static UPractice.Tests.PerfilEstudianteTests;

namespace UPractice.Tests;

[Collection(ColeccionApi.Nombre)]
public sealed class CoordinacionHabilitacionesTests(ApiFixture api)
{
    private const string Ruta = "/api/v1/coordinacion/habilitaciones";

    [Fact]
    public async Task Lista_por_universidad_y_resuelve_solicitudes_con_auditoria()
    {
        var coordinador = await Datos.UsuarioAsync(api, Datos.CoordinadorUnah);
        var coordinadorAjeno = await Datos.UsuarioAsync(api, Datos.CoordinadorUnitec);
        var empresaRechazo = NuevaEmpresa();
        var empresaAprobacion = NuevaEmpresa();
        var empresaAjena = NuevaEmpresa();
        var pendienteRechazo = new HabilitacionEmpresa
        {
            Empresa = empresaRechazo,
            UniversidadId = coordinador.UniversidadId!.Value,
        };
        var pendienteAprobacion = new HabilitacionEmpresa
        {
            Empresa = empresaAprobacion,
            UniversidadId = coordinador.UniversidadId.Value,
        };
        var ajena = new HabilitacionEmpresa
        {
            Empresa = empresaAjena,
            UniversidadId = coordinadorAjeno.UniversidadId!.Value,
        };
        var estudiante = await Datos.UsuarioAsync(api, Datos.EstudianteUnah);
        var creador = await Datos.UsuarioAsync(api, Datos.ReclutadorDigital);
        var vacante = new Vacante
        {
            EmpresaId = empresaAprobacion.Id,
            CreadaPorId = creador.Id,
            Titulo = $"Vacante de prueba {Guid.NewGuid():N}",
            Descripcion = "Vacante publicada para verificar la visibilidad tras la aprobación.",
            Modalidad = Modalidad.Hibrida,
            Ubicacion = "Tegucigalpa",
            Cupos = 1,
            Remunerada = true,
            FechaCierre = api.Servicio<IFechaHonduras>().Hoy().AddDays(10),
            FechaPublicacion = DateTime.UtcNow,
            Estado = EstadoVacante.Publicada,
        };
        await using (var db = api.CrearContextoSinUsuario())
        {
            db.Empresas.AddRange(empresaRechazo, empresaAprobacion, empresaAjena);
            db.HabilitacionesEmpresa.AddRange(pendienteRechazo, pendienteAprobacion, ajena);
            var carreraId = await db.PerfilesEstudiante.IgnoreQueryFilters()
                .Where(p => p.UsuarioId == estudiante.Id).Select(p => p.CarreraId).SingleAsync();
            db.Vacantes.Add(vacante);
            db.VacanteCarreras.Add(new VacanteCarrera { VacanteId = vacante.Id, CarreraId = carreraId });
            await db.SaveChangesAsync();
        }

        try
        {
            using var cliente = await api.ClienteAutenticadoAsync(Datos.CoordinadorUnah, ApiFixture.PasswordDemo);
            using var estudianteCliente = await api.ClienteAutenticadoAsync(Datos.EstudianteUnah, ApiFixture.PasswordDemo);

            var lista = await cliente.GetFromJsonAsync<JsonElement>(Ruta);
            Assert.All(lista.EnumerateArray(),
                x => Assert.Equal("Pendiente", x.GetProperty("estado").GetString()));
            var fila = Assert.Single(lista.EnumerateArray(), x => x.GetProperty("id").GetGuid() == pendienteRechazo.Id);
            Assert.DoesNotContain(lista.EnumerateArray(), x => x.GetProperty("id").GetGuid() == ajena.Id);
            Assert.Equal(new[]
            {
                "id", "estado", "fechaSolicitud", "motivoRechazo", "fechaResolucion", "resueltaPorNombre",
                "empresaId", "nombreComercial", "razonSocial", "rtn", "sector", "sitioWeb", "activa",
            }.Order(), fila.EnumerateObject().Select(p => p.Name).Order());
            Assert.Equal(empresaRechazo.NombreComercial, fila.GetProperty("nombreComercial").GetString());
            Assert.Equal(empresaRechazo.RazonSocial, fila.GetProperty("razonSocial").GetString());
            Assert.Equal(empresaRechazo.Rtn, fila.GetProperty("rtn").GetString());
            Assert.Equal(empresaRechazo.Sector, fila.GetProperty("sector").GetString());
            Assert.Equal(empresaRechazo.SitioWeb, fila.GetProperty("sitioWeb").GetString());
            Assert.True(fila.GetProperty("activa").GetBoolean());
            Assert.Equal(JsonValueKind.Null, fila.GetProperty("resueltaPorNombre").ValueKind);
            Assert.DoesNotContain((await estudianteCliente.GetFromJsonAsync<JsonElement>("/api/v1/vacantes"))
                .GetProperty("items").EnumerateArray(), x => x.GetProperty("id").GetGuid() == vacante.Id);

            var rutaRechazo = $"{Ruta}/{pendienteRechazo.Id}";
            Assert.Equal(MensajesHabilitacionesCoordinacion.MotivoRechazo,
                await ErrorCampoAsync(await cliente.PatchAsJsonAsync(rutaRechazo,
                    new { estado = "Rechazada", motivoRechazo = "corto" }), "motivoRechazo"));
            Assert.Equal(MensajesHabilitacionesCoordinacion.MotivoRechazo,
                await ErrorCampoAsync(await cliente.PatchAsJsonAsync(rutaRechazo,
                    new { estado = "Rechazada" }), "motivoRechazo"));
            Assert.Equal(HttpStatusCode.NoContent,
                (await cliente.PatchAsJsonAsync(rutaRechazo, new
                {
                    estado = "Rechazada",
                    motivoRechazo = "  No se verificaron los documentos legales.  ",
                })).StatusCode);
            await ProblemaAsync(await cliente.PatchAsJsonAsync(rutaRechazo,
                new { estado = "Aprobada" }), HttpStatusCode.UnprocessableEntity, "HABILITACION_YA_RESUELTA");

            var rutaAprobacion = $"{Ruta}/{pendienteAprobacion.Id}";
            Assert.Equal(HttpStatusCode.NoContent,
                (await cliente.PatchAsJsonAsync(rutaAprobacion, new
                {
                    estado = "Aprobada",
                    motivoRechazo = "Este texto no debe persistirse.",
                })).StatusCode);
            await ProblemaAsync(await cliente.PatchAsJsonAsync($"{Ruta}/{ajena.Id}",
                new { estado = "Aprobada" }), HttpStatusCode.NotFound);
            await ProblemaAsync(await cliente.PatchAsJsonAsync($"{Ruta}/{Guid.NewGuid()}",
                new { estado = "Aprobada" }), HttpStatusCode.NotFound);

            await using var verificacion = api.CrearContextoSinUsuario();
            var resuelta = await verificacion.HabilitacionesEmpresa.IgnoreQueryFilters()
                .Where(h => h.Id == pendienteRechazo.Id || h.Id == pendienteAprobacion.Id)
                .ToDictionaryAsync(h => h.Id);
            Assert.Equal(EstadoHabilitacion.Rechazada, resuelta[pendienteRechazo.Id].Estado);
            Assert.Equal("No se verificaron los documentos legales.", resuelta[pendienteRechazo.Id].MotivoRechazo);
            Assert.Equal(EstadoHabilitacion.Aprobada, resuelta[pendienteAprobacion.Id].Estado);
            Assert.Null(resuelta[pendienteAprobacion.Id].MotivoRechazo);
            Assert.All(resuelta.Values, h =>
            {
                Assert.Equal(coordinador.Id, h.ResueltaPorId);
                Assert.NotNull(h.FechaResolucion);
            });

            var aprobadas = await cliente.GetFromJsonAsync<JsonElement>($"{Ruta}?estado=Aprobada");
            var aprobada = Assert.Single(aprobadas.EnumerateArray(),
                x => x.GetProperty("id").GetGuid() == pendienteAprobacion.Id);
            Assert.Equal(coordinador.NombreCompleto, aprobada.GetProperty("resueltaPorNombre").GetString());
            Assert.Contains((await estudianteCliente.GetFromJsonAsync<JsonElement>("/api/v1/vacantes"))
                .GetProperty("items").EnumerateArray(), x => x.GetProperty("id").GetGuid() == vacante.Id);
        }
        finally
        {
            await using var db = api.CrearContextoSinUsuario();
            await db.Vacantes.IgnoreQueryFilters().Where(v => v.Id == vacante.Id).ExecuteDeleteAsync();
            await db.HabilitacionesEmpresa.IgnoreQueryFilters()
                .Where(h => h.EmpresaId == empresaRechazo.Id
                    || h.EmpresaId == empresaAprobacion.Id || h.EmpresaId == empresaAjena.Id)
                .ExecuteDeleteAsync();
            await db.Empresas.Where(e => e.Id == empresaRechazo.Id
                || e.Id == empresaAprobacion.Id || e.Id == empresaAjena.Id).ExecuteDeleteAsync();
        }
    }

    [Fact]
    public async Task Un_estado_de_decision_omitido_devuelve_400()
    {
        using var cliente = await api.ClienteAutenticadoAsync(Datos.CoordinadorUnah, ApiFixture.PasswordDemo);

        Assert.Equal("Indique si aprueba o rechaza la solicitud.",
            await ErrorCampoAsync(await cliente.PatchAsJsonAsync($"{Ruta}/{Guid.NewGuid()}", new { }),
                "estado"));
    }

    private static Empresa NuevaEmpresa()
    {
        var sufijo = Guid.NewGuid().ToString("N");
        return new Empresa
        {
            NombreComercial = $"Empresa de prueba {sufijo}",
            RazonSocial = $"Empresa de prueba {sufijo} S.A.",
            Rtn = Random.Shared.NextInt64(10_000_000_000_000, 99_999_999_999_999).ToString(),
            Sector = "Tecnología",
            SitioWeb = "https://ejemplo.test",
        };
    }
}
