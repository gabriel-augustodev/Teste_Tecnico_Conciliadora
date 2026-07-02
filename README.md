### Stack de Referência
- **Backend**: .NET 8 Web API + EF Core + PostgreSQL  
- **Frontend**: React (Vite) + React Router + React Query  
- **Sem containers**: a conexão é configurada diretamente em `appsettings.json`.  

> É permitido substituir React por Angular/Vue e/ou trocar o ORM, desde que o escopo seja mantido e as decisões sejam explicadas no README. O boilerplate fornecido está em React com JavaScript.  

### Execução Local

#### Banco PostgreSQL
1. Crie um banco local (ex.: `parking_test`) e ajuste a `ConnectionString` em `appsettings.json`, se necessário.  
2. Rode o seed pelo terminal (bash/WSL):  
   ```bash
   psql -h localhost -U postgres -d parking_test -f scripts/seed.sql
   ```  
   Caso utilize Windows sem WSL, execute o script pelo gerenciador de banco de dados de sua preferência (ex.: DBeaver).  

#### Backend
```bash
cd src/backend
dotnet restore
dotnet run
```
A API será iniciada (por padrão) em `http://localhost:5000`. Swagger ativado em `/swagger`.  

#### Frontend
```bash
cd src/frontend
npm install
npm run dev
```
A aplicação ficará disponível em `http://localhost:5173`.  
Configure `VITE_API_URL` caso seja necessário apontar para outra porta.  

### 4.3 Estrutura de Pastas
```
/src/backend        -> API .NET 8
/src/frontend       -> React (Vite)
/scripts/seed.sql   -> Criação e seed do banco
/scripts/exemplo.csv-> CSV de exemplo
```
## Tarefas Implementadas

**Tarefa 1 – Tela de Clientes**

*Implementações*
- Edição de clientes (nome, telefone, endereço, mensalidade e status)
- Validação de unicidade (Nome + Telefone)
- Tratamento de erros no frontend

*Problemas encontrados*
- Não havia validação ao atualizar cliente
- Falta de feedback claro para o usuário

*Soluções*
- Validação no backend antes de atualizar:
```csharp
var existe = await _db.Clientes.AnyAsync(c => c.Nome == dto.Nome && c.Telefone == dto.Telefone && c.Id != id);
```
- Tratamento de erro no frontend com `alert`
- Correção da chamada de API (`apiPut` importado)

**Tarefa 2 – Tela de Veículos**

*Implementações*
- Edição de modelo, ano e cliente associado
- Reutilização do formulário para criação e edição
- Atualização automática da lista (React Query)

*Problemas encontrados*
- Lista não atualizava após edição
- Não era possível trocar o cliente corretamente
- Exibição mostrava apenas `clienteId`

*Soluções*
- Uso de `invalidateQueries` após mutações
- Controle de estado de edição (`editingId`)
- Ajuste no select para permitir troca de cliente
- Mapeamento de `clienteId → nome` no frontend

**Tarefa 3 – Importação CSV**

*Implementações*
- Processamento linha a linha
- Tratamento de erros individual por registro

*Melhorias realizadas*
- Mensagens de erro mais detalhadas:
  - Número da linha
  - Motivo do erro
  - Conteúdo da linha

**Tarefa 4 – Faturamento Proporcional**

*Implementação*
- Cálculo proporcional baseado na data de inclusão do veículo:
```csharp
var inicio = v.DataInclusao > inicioMes ? v.DataInclusao : inicioMes;
var dias = (fim - inicio).Days + 1;
var valorProporcional = (valorMensalidade / diasNoMes) * dias;
```

*Problema encontrado*
- O sistema original calcula faturamento com base no dono atual do veículo, ignorando mudanças ao longo do mês.

*Decisão adotada*
- Implementada solução baseada na `DataInclusao`, permitindo cobrança proporcional para veículos adicionados no meio do mês, mantendo compatibilidade com o modelo atual.

