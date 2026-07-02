import React, { useState } from 'react'

export default function CsvUploadPage(){
  const [log, setLog] = useState(null)
  const [loading, setLoading] = useState(false)

  async function handleUpload(e){
    e.preventDefault()
    const file = e.target.file.files[0]
    if(!file){
      alert("Por favor, selecione um arquivo CSV para enviar.")
      return
    }
    setLoading(true)
    setLog(null)
    const fd = new FormData()
    fd.append('file', file)
    try {
      const r = await fetch((import.meta.env.VITE_API_URL || 'http://localhost:5000') + '/api/import/csv', {
        method: 'POST',
        body: fd
      })
      const j = await r.json()
      setLog(j)
    } catch(err) {
      console.error(err)
      setLog({
        sucesso: false,
        processados: 0,
        inseridos: 0,
        erros: [{ linha: 0, motivo: "Erro ao se comunicar com o servidor: " + err.message, raw: "" }]
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h2>Importar CSV</h2>
      
      <div className="section">
        <form onSubmit={handleUpload} style={{display:'flex', gap:10, alignItems:'center'}}>
          <input type="file" name="file" accept=".csv" disabled={loading} style={{flex:1}} />
          <button type="submit" disabled={loading}>
            {loading ? 'Processando...' : 'Enviar Arquivo'}
          </button>
        </form>
      </div>

      <h3 style={{marginTop:24}}>Relatório de Importação</h3>
      
      {loading && (
        <div className="section" style={{textAlign:'center', padding:24}}>
          <p>Processando importação... Por favor, aguarde.</p>
        </div>
      )}

      {!loading && !log && (
        <div className="section" style={{textAlign:'center', color:'var(--muted)', padding:24}}>
          Aguardando o envio do arquivo CSV para gerar o relatório.
        </div>
      )}

      {!loading && log && (
        <div>
          {/* Alerta de Status Geral */}
          {log.sucesso ? (
            <div className="alert alert-success">
              <span>✅ <strong>Sucesso!</strong> Todos os dados foram validados e importados com sucesso! As alterações foram persistidas no banco.</span>
            </div>
          ) : (
            <div className="alert alert-error">
              <span>❌ <strong>Falha na Importação!</strong> A importação foi abortada devido a erros de validação nas linhas. Nenhuma alteração foi salva no banco (transação revertida).</span>
            </div>
          )}

          {/* Cartões Estatísticos */}
          <div className="stats-container">
            <div className="stat-card info-border">
              <span className="label">Linhas Processadas</span>
              <span className="value">{log.processados}</span>
            </div>
            <div className="stat-card success-border">
              <span className="label">Inseridos no Banco</span>
              <span className="value">{log.inseridos}</span>
            </div>
            <div className="stat-card error-border">
              <span className="label">Linhas com Erro</span>
              <span className="value">{log.erros ? log.erros.length : 0}</span>
            </div>
          </div>

          {/* Tabela de Erros */}
          {log.erros && log.erros.length > 0 && (
            <div style={{marginTop:16}}>
              <h4 style={{margin:'0 0 8px', color:'#b91c1c'}}>Detalhes dos Erros Encontrados</h4>
              <div className="section" style={{padding:0, overflow:'hidden'}}>
                <table>
                  <thead>
                    <tr>
                      <th style={{width:80}}>Linha</th>
                      <th>Motivo do Erro</th>
                      <th>Conteúdo Bruto</th>
                    </tr>
                  </thead>
                  <tbody>
                    {log.erros.map((e, idx) => (
                      <tr key={idx}>
                        <td style={{fontWeight:600, color:'#ef4444'}}>#{e.linha}</td>
                        <td style={{color:'#b91c1c', fontWeight:500}}>{e.motivo}</td>
                        <td style={{fontFamily:'monospace', fontSize:12, background:'#fafbfc', color:'#4b5563'}}>{e.raw || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
