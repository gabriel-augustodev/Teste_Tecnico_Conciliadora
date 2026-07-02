
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Parking.Api.Data;
using Parking.Api.Models;
using Parking.Api.Services;
using System.Text;

namespace Parking.Api.Controllers
{
    [ApiController]
    [Route("api/import")]
    public class ImportController : ControllerBase
    {
        private readonly AppDbContext _db;
        private readonly PlacaService _placa;
        public ImportController(AppDbContext db, PlacaService placa) { _db = db; _placa = placa; }

        [HttpPost("csv")]
        public async Task<IActionResult> ImportCsv()
        {
            if (!Request.HasFormContentType || Request.Form.Files.Count == 0)
                return BadRequest("Envie um arquivo CSV no campo 'file'.");

            var file = Request.Form.Files[0];
            using var s = file.OpenReadStream();
            using var r = new StreamReader(s, Encoding.UTF8);

            int linha = 1; // Cabeçalho é a linha 1, dados começam na 2
            int processados = 0, inseridos = 0;
            var erros = new List<object>();
            string? header = await r.ReadLineAsync(); // consome cabeçalho

            using var transaction = await _db.Database.BeginTransactionAsync();
            try
            {
                while (!r.EndOfStream)
                {
                    linha++;
                    var raw = await r.ReadLineAsync();
                    if (string.IsNullOrWhiteSpace(raw)) continue;
                    processados++;

                    var cols = ParseCsvLine(raw);
                    if (cols.Count < 9)
                    {
                        erros.Add(new { Linha = linha, Motivo = $"Número de colunas inválido. Esperado 9, Encontrado {cols.Count}.", Raw = raw });
                        continue;
                    }

                    try
                    {
                        var placaRaw = cols[0];
                        var modelo = cols[1];
                        int? ano = int.TryParse(cols[2], out var _ano) ? _ano : null;
                        var cliId = cols[3];
                        var cliNome = cols[4];
                        var cliTel = new string((cols[5] ?? "").Where(char.IsDigit).ToArray());
                        var cliEnd = cols[6];
                        bool mensalista = bool.TryParse(cols[7], out var m) && m;
                        decimal? valorMens = decimal.TryParse(cols[8], out var vm) ? vm : null;

                        var placa = _placa.Sanitizar(placaRaw);
                        if (string.IsNullOrWhiteSpace(placa))
                        {
                            throw new Exception("Placa é obrigatória.");
                        }
                        if (!_placa.EhValida(placa))
                        {
                            throw new Exception($"Placa '{placaRaw}' é inválida.");
                        }
                        if (await _db.Veiculos.AnyAsync(v => v.Placa == placa))
                        {
                            throw new Exception($"Placa '{placa}' duplicada.");
                        }
                        if (string.IsNullOrWhiteSpace(cliNome))
                        {
                            throw new Exception("Nome do cliente é obrigatório.");
                        }

                        var cliente = await _db.Clientes.FirstOrDefaultAsync(c => c.Nome == cliNome && c.Telefone == cliTel);
                        if (cliente == null)
                        {
                            cliente = new Cliente { Nome = cliNome, Telefone = cliTel, Endereco = cliEnd, Mensalista = mensalista, ValorMensalidade = valorMens };
                            _db.Clientes.Add(cliente);
                            await _db.SaveChangesAsync();
                        }

                        var v = new Veiculo { Placa = placa, Modelo = modelo, Ano = ano, ClienteId = cliente.Id };
                        _db.Veiculos.Add(v);
                        await _db.SaveChangesAsync();

                        // Registrar vínculo histórico
                        _db.VeiculosVinculos.Add(new VeiculoVinculo
                        {
                            VeiculoId = v.Id,
                            ClienteId = cliente.Id,
                            DataInicio = v.DataInclusao
                        });
                        await _db.SaveChangesAsync();

                        inseridos++;
                    }
                    catch (Exception ex)
                    {
                        erros.Add(new { Linha = linha, Motivo = ex.Message, Raw = raw });
                    }
                }

                if (erros.Any())
                {
                    await transaction.RollbackAsync();
                    return Ok(new { processados, inseridos = 0, erros, sucesso = false });
                }

                await transaction.CommitAsync();
                return Ok(new { processados, inseridos, erros, sucesso = true });
            }
            catch (Exception ex)
            {
                await transaction.RollbackAsync();
                return StatusCode(500, new { processados = 0, inseridos = 0, erros = new[] { new { Linha = 0, Motivo = $"Erro interno: {ex.Message}", Raw = "" } }, sucesso = false });
            }
        }

        private static List<string> ParseCsvLine(string line)
        {
            var result = new List<string>();
            var inQuotes = false;
            var currentToken = new StringBuilder();
            for (int i = 0; i < line.Length; i++)
            {
                char c = line[i];
                if (c == '\"')
                {
                    inQuotes = !inQuotes;
                }
                else if (c == ',' && !inQuotes)
                {
                    result.Add(currentToken.ToString().Trim('\"', ' '));
                    currentToken.Clear();
                }
                else
                {
                    currentToken.Append(c);
                }
            }
            result.Add(currentToken.ToString().Trim('\"', ' '));
            return result;
        }
    }
}
