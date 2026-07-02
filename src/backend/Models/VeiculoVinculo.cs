using System.ComponentModel.DataAnnotations;

namespace Parking.Api.Models
{
    public class VeiculoVinculo
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        [Required] public Guid VeiculoId { get; set; }
        public Veiculo? Veiculo { get; set; }
        [Required] public Guid ClienteId { get; set; }
        public Cliente? Cliente { get; set; }
        public DateTime DataInicio { get; set; }
        public DateTime? DataFim { get; set; }
    }
}
