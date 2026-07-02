
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Parking.Api.Data;
using Parking.Api.Dtos;
using Parking.Api.Models;
using Parking.Api.Services;

namespace Parking.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    // Controlador responsável pelas operações CRUD de veículos e gerenciamento do histórico de propriedade
    public class VeiculosController : ControllerBase
    {
        private readonly AppDbContext _db;
        private readonly PlacaService _placa;
        public VeiculosController(AppDbContext db, PlacaService placa) { _db = db; _placa = placa; }

        [HttpGet]
        // Lista veículos, opcionalmente filtrados por ID do cliente
        public async Task<IActionResult> List([FromQuery] Guid? clienteId = null)
        {
            var q = _db.Veiculos.AsQueryable();
            if (clienteId.HasValue) q = q.Where(v => v.ClienteId == clienteId.Value);
            var list = await q.OrderBy(v => v.Placa).ToListAsync();
            return Ok(list);
        }

        [HttpPost]
        // TAREFA 2: Criação de veículo e registro do vínculo inicial
        // Executamos a inserção do veículo e criamos o vínculo inicial para histórico de faturamento
        public async Task<IActionResult> Create([FromBody] VeiculoCreateDto dto)
        {
            var placa = _placa.Sanitizar(dto.Placa);
            if (!_placa.EhValida(placa)) return BadRequest("Placa inválida.");
            if (await _db.Veiculos.AnyAsync(v => v.Placa == placa)) return Conflict("Placa já existe.");

            // Create new vehicle record
            var v = new Veiculo { Placa = placa, Modelo = dto.Modelo, Ano = dto.Ano, ClienteId = dto.ClienteId };
            _db.Veiculos.Add(v);
            await _db.SaveChangesAsync();

            // Registrar vínculo inicial
            // Após criar o veículo, registramos seu vínculo inicial com o cliente. Esse vínculo é usado para cálculo de faturamento
            _db.VeiculosVinculos.Add(new VeiculoVinculo
            {
                VeiculoId = v.Id,
                ClienteId = dto.ClienteId,
                DataInicio = v.DataInclusao
            });
            await _db.SaveChangesAsync();

            return CreatedAtAction(nameof(GetById), new { id = v.Id }, v);
        }

        [HttpGet("{id:guid}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var v = await _db.Veiculos.FindAsync(id);
            return v == null ? NotFound() : Ok(v);
        }

        [HttpPut("{id:guid}")]
        // TAREFA 3: Atualização de veículo e transferência de propriedade
        // Atualizamos os dados do veículo e gerenciamos a troca de proprietário, mantendo histórico de vínculos
        public async Task<IActionResult> Update(Guid id, [FromBody] VeiculoUpdateDto dto)
        {
            var v = await _db.Veiculos.FindAsync(id);
            if (v == null) return NotFound();
            var placa = _placa.Sanitizar(dto.Placa);
            if (!_placa.EhValida(placa)) return BadRequest("Placa inválida.");
            if (await _db.Veiculos.AnyAsync(x => x.Placa == placa && x.Id != id)) return Conflict("Placa já existe.");

            var donoMudou = v.ClienteId != dto.ClienteId;
            var dataAlteracao = DateTime.UtcNow;

            v.Placa = placa;
            v.Modelo = dto.Modelo;
            v.Ano = dto.Ano;
            // Se o cliente proprietário mudou, encerramos o vínculo ativo anterior e criamos um novo vínculo para manter histórico completo.
            
            if (donoMudou)
            {
                // Finaliza vínculo ativo anterior
                
                var vinculoAtivo = await _db.VeiculosVinculos.FirstOrDefaultAsync(x => x.VeiculoId == id && x.DataFim == null);
                if (vinculoAtivo != null)
                {
                    vinculoAtivo.DataFim = dataAlteracao;
                }

                // Cria novo vínculo de propriedade
                _db.VeiculosVinculos.Add(new VeiculoVinculo
                {
                    VeiculoId = id,
                    ClienteId = dto.ClienteId,
                    // Define a data de início do novo vínculo de propriedade
                    DataInicio = dataAlteracao
                });

                v.ClienteId = dto.ClienteId;
            }

            await _db.SaveChangesAsync();
            return Ok(v);
        }

        [HttpDelete("{id:guid}")]
        // Exclui o veículo e seus registros associados
        public async Task<IActionResult> Delete(Guid id)
        {
            var v = await _db.Veiculos.FindAsync(id);
            if (v == null) return NotFound();
            _db.Veiculos.Remove(v);
            await _db.SaveChangesAsync();
            return NoContent();
        }
    }
}
