import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet, apiPost } from '../api'

export default function FaturamentoPage(){
  const [comp, setComp] = useState('2025-08')
  const faturas = useQuery({ queryKey:['faturas', comp], queryFn:() => apiGet(`/api/faturas?competencia=${comp}`) })

  return (
    <div>
      <h2>Faturamento</h2>

      <div className="section">
        <div style={{display:'flex', gap:10, alignItems:'center'}}>
          <label style={{fontWeight:600}}>Competência: </label>
          <input value={comp} onChange={e=>setComp(e.target.value)} placeholder="yyyy-MM" style={{width:150}} />
          <button onClick={async ()=>{
            await apiPost('/api/faturas/gerar', { competencia: comp })
            faturas.refetch()
          }}>Gerar faturas</button>
        </div>
      </div>

      <h3 style={{marginTop:16}}>Faturas</h3>
      <div className="section">
        {faturas.isLoading? <p>Carregando...</p> : (
          <table>
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Competência</th>
                <th>Valor Faturado</th>
                <th>Qtd Veículos</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {faturas.data?.map(f=>(<FaturaRow key={f.id} f={f} />))}
              {(!faturas.data || faturas.data.length === 0) && (
                <tr>
                  <td colSpan="5" style={{textAlign:'center', color:'var(--muted)'}}>Nenhuma fatura gerada para esta competência.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

function FaturaRow({f}){
  const [show, setShow] = useState(false)
  const [placas, setPlacas] = useState([])
  return (
    <>
      <tr>
        <td style={{fontWeight:600}}>{f.clienteNome || f.clienteId}</td>
        <td>{f.competencia}</td>
        <td style={{fontWeight:600, color:'#059669'}}>R$ {Number(f.valor).toFixed(2)}</td>
        <td>{f.qtdVeiculos}</td>
        <td>
          <button className="btn-ghost" onClick={async ()=>{
            if(!show){
              const r = await apiGet(`/api/faturas/${f.id}/placas`)
              setPlacas(r)
            }
            setShow(s=>!s)
          }}>{show ? 'Ocultar' : 'Detalhar'}</button>
        </td>
      </tr>
      {show && (
        <tr>
          <td colSpan="5" style={{background:'#f9fafb', padding:'12px 20px', borderBottom:'1px solid var(--line)'}}>
            <div style={{fontSize:13, display:'flex', flexDirection:'column', gap:6}}>
              <div><strong>Veículos Faturados:</strong> {placas.length > 0 ? placas.join(', ') : 'Nenhum'}</div>
              {f.observacao && (
                <div>
                  <strong>Detalhamento do Cálculo:</strong>{' '}
                  <span style={{fontFamily:'monospace', background:'#f3f4f6', padding:'2px 6px', borderRadius:4, color:'#374151'}}>
                    {f.observacao}
                  </span>
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  )
}
