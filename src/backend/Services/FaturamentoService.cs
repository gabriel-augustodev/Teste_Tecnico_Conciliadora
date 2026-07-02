using Microsoft.EntityFrameworkCore;
using Parking.Api.Data;
using Parking.Api.Models;

namespace Parking.Api.Services
{
    // TAREFA 4: Implementar faturamento parcial proporcional quando a vigência do cliente iniciar ou terminar no meio do mês.
    // O serviço gera faturas mensais considerando apenas os dias em que o veículo esteve associado ao cliente.
    public class FaturamentoService
    {
        private readonly AppDbContext _db;
        public FaturamentoService(AppDbContext db) => _db = db;

        // Calculamos a fatura proporcional para cada período mensal com base nos vínculos ativos de veículos.
        // Executamos a geração das faturas considerando o intervalo completo do mês e os períodos de vínculo.
        public async Task<List<Fatura>> GerarAsync(string competencia, CancellationToken ct = default)
        {
            // competência no formato yyyy-MM
            var part = competencia.Split('-');
            var ano = int.Parse(part[0]);
            var mes = int.Parse(part[1]);
            var ultimoDia = DateTime.DaysInMonth(ano, mes);

            var startOfMonth = new DateTime(ano, mes, 1, 0, 0, 0, DateTimeKind.Utc);
            var endOfMonth = new DateTime(ano, mes, ultimoDia, 23, 59, 59, DateTimeKind.Utc);

            // TAREFA 4: Busca os clientes mensalistas que terão fatura neste período.
            // Executamos uma consulta assíncrona (ToListAsync) para obter a lista de clientes ativos.
            var mensalistas = await _db.Clientes
                .Where(c => c.Mensalista)
                .AsNoTracking()
                .ToListAsync(ct);

            var criadas = new List<Fatura>();

            foreach (var cli in mensalistas)
            {
                // Verifica se já existe fatura para evitar duplicação (idempotência).
                var existente = await _db.Faturas
                    .FirstOrDefaultAsync(f => f.ClienteId == cli.Id && f.Competencia == competencia, ct);
                if (existente != null) continue;

                // TAREFA 4: Busca todos os vínculos de veículo deste cliente no período.
                // Executamos consulta assíncrona (Where/ToListAsync) filtrando pelos períodos que intersectam o mês.
                var vinculos = await _db.VeiculosVinculos
                    .Where(x => x.ClienteId == cli.Id &&
                                x.DataInicio <= endOfMonth &&
                                (x.DataFim == null || x.DataFim >= startOfMonth))
                    .ToListAsync(ct);

                if (!vinculos.Any()) continue; // Sem veículos no período, pula cliente.

                decimal totalValor = 0m;
                var logsDetalhes = new List<string>();

                foreach (var vinculo in vinculos)
                {
                    // Determina a data de início e fim efetiva dentro do mês.
                    var startInMonth = vinculo.DataInicio < startOfMonth ? startOfMonth : vinculo.DataInicio;
                    var endInMonth = (vinculo.DataFim == null || vinculo.DataFim > endOfMonth) ? endOfMonth : vinculo.DataFim.Value;

                    // Calcula a quantidade de dias ativos no mês.
                    int activeDays = (endInMonth.Date - startInMonth.Date).Days + 1;
                    if (activeDays < 0) activeDays = 0;
                    if (activeDays > ultimoDia) activeDays = ultimoDia;

                    // Valor proporcional baseado nos dias ativos.
                    decimal proportionalValue = (decimal)activeDays / ultimoDia * (cli.ValorMensalidade ?? 0m);
                    totalValor += proportionalValue;

                    logsDetalhes.Add($"Veículo {vinculo.VeiculoId.ToString()[..8]}: {activeDays} dias");
                }

                var fat = new Fatura
                {
                    Competencia = competencia,
                    ClienteId = cli.Id,
                    Valor = Math.Round(totalValor, 2),
                    Observacao = string.Join("; ", logsDetalhes)
                };

                // Associa veículos únicos à fatura.
                var uniqueVeiculoIds = vinculos.Select(x => x.VeiculoId).Distinct().ToList();
                foreach (var veiculoId in uniqueVeiculoIds)
                {
                    fat.Veiculos.Add(new FaturaVeiculo { FaturaId = fat.Id, VeiculoId = veiculoId });
                }

                _db.Faturas.Add(fat);
                criadas.Add(fat);
            }

            await _db.SaveChangesAsync(ct);
            return criadas;
        }
    }
}
