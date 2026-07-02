import React, { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost, apiPut, apiDelete } from '../api'

export default function VeiculosPage(){
  const qc = useQueryClient()
  const [clienteId, setClienteId] = useState('')
  const clientes = useQuery({ queryKey:['clientes-mini'], queryFn:() => apiGet('/api/clientes?pagina=1&tamanho=100') })
  const veiculos = useQuery({ queryKey:['veiculos', clienteId], queryFn:() => apiGet(`/api/veiculos${clienteId?`?clienteId=${clienteId}`:''}`) })
  
  const [form, setForm] = useState({ placa:'', modelo:'', ano:'', clienteId:'' })
  const [editingVehicle, setEditingVehicle] = useState(null)
  const [error, setError] = useState(null)

  const create = useMutation({
    mutationFn: (data) => apiPost('/api/veiculos', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey:['veiculos'] })
      setForm(f => ({ ...f, placa:'', modelo:'', ano:'' }))
      setError(null)
    },
    onError: (err) => setError(err.message)
  })

  const update = useMutation({
    mutationFn: ({id, data}) => apiPut(`/api/veiculos/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey:['veiculos'] })
      setEditingVehicle(null)
      setError(null)
    },
    onError: (err) => setError(err.message)
  })

  const remover = useMutation({
    mutationFn: (id) => apiDelete(`/api/veiculos/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey:['veiculos'] })
      setError(null)
    },
    onError: (err) => setError(err.message)
  })

  useEffect(()=>{
    if(clientes.data?.itens?.length && !clienteId){
      setClienteId(clientes.data.itens[0].id)
      setForm(f => ({...f, clienteId: clientes.data.itens[0].id}))
    }
  }, [clientes.data])

  const handleSaveNew = () => {
    if(!form.placa.trim()){
      setError("A placa do veículo é obrigatória.")
      return
    }
    create.mutate({
      placa: form.placa,
      modelo: form.modelo || null,
      ano: form.ano ? Number(form.ano) : null,
      clienteId: form.clienteId || clienteId
    })
  }

  const handleSaveEdit = () => {
    if(!editingVehicle.placa.trim()){
      setError("A placa do veículo é obrigatória.")
      return
    }
    update.mutate({
      id: editingVehicle.id,
      data: {
        placa: editingVehicle.placa,
        modelo: editingVehicle.modelo || null,
        ano: editingVehicle.ano ? Number(editingVehicle.ano) : null,
        clienteId: editingVehicle.clienteId
      }
    })
  }

  return (
    <div>
      <h2>Veículos</h2>

      {error && (
        <div className="alert alert-error">
          <span>⚠️ {error}</span>
          <button className="btn-ghost" style={{marginLeft:'auto', padding:0}} onClick={()=>setError(null)}>✕</button>
        </div>
      )}

      <div className="section">
        <div style={{display:'flex', gap:10, alignItems:'center'}}>
          <label style={{fontWeight:600}}>Filtrar por Cliente: </label>
          <select value={clienteId} onChange={e=>{ setClienteId(e.target.value); setForm(f=>({...f, clienteId:e.target.value}))}}>
            {clientes.data?.itens?.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
        </div>
      </div>

      <h3>Novo veículo</h3>
      <div className="section">
        <div className="grid grid-4">
          <input placeholder="Placa" value={form.placa} onChange={e=>setForm({...form, placa:e.target.value})}/>
          <input placeholder="Modelo" value={form.modelo} onChange={e=>setForm({...form, modelo:e.target.value})}/>
          <input placeholder="Ano" value={form.ano} onChange={e=>setForm({...form, ano:e.target.value})}/>
          <button onClick={handleSaveNew}>Salvar</button>
        </div>
      </div>

      <h3 style={{marginTop:16}}>Lista</h3>
      <div className="section">
        {veiculos.isLoading? <p>Carregando...</p> : (
          <table>
            <thead><tr><th>Placa</th><th>Modelo</th><th>Ano</th><th>Ações</th></tr></thead>
            <tbody>
              {veiculos.data?.map(v=>(
                <tr key={v.id}>
                  <td>{v.placa}</td>
                  <td>{v.modelo || '-'}</td>
                  <td>{v.ano ?? '-'}</td>
                  <td style={{display:'flex', gap:8}}>
                    <button className="btn-ghost" onClick={()=>{
                      setError(null);
                      setEditingVehicle({ ...v, ano: v.ano || '' });
                    }}>Editar</button>
                    <button className="btn-ghost" style={{color:'#ef4444'}} onClick={()=>remover.mutate(v.id)}>Excluir</button>
                  </td>
                </tr>
              ))}
              {(!veiculos.data || veiculos.data.length === 0) && (
                <tr>
                  <td colSpan="4" style={{textAlign:'center', color:'var(--muted)'}}>Nenhum veículo cadastrado para este cliente.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Edit Vehicle Modal */}
      {editingVehicle && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Editar Veículo</h3>
              <button className="modal-close-btn" onClick={() => { setEditingVehicle(null); setError(null); }}>✕</button>
            </div>
            <div className="modal-body">
              <div>
                <label style={{fontSize:13, fontWeight:600, color:'#374151'}}>Placa</label>
                <input placeholder="Placa" value={editingVehicle.placa} onChange={e=>setEditingVehicle({...editingVehicle, placa:e.target.value})}/>
              </div>
              <div>
                <label style={{fontSize:13, fontWeight:600, color:'#374151'}}>Modelo</label>
                <input placeholder="Modelo" value={editingVehicle.modelo || ''} onChange={e=>setEditingVehicle({...editingVehicle, modelo:e.target.value})}/>
              </div>
              <div>
                <label style={{fontSize:13, fontWeight:600, color:'#374151'}}>Ano</label>
                <input placeholder="Ano" value={editingVehicle.ano} onChange={e=>setEditingVehicle({...editingVehicle, ano:e.target.value})}/>
              </div>
              <div>
                <label style={{fontSize:13, fontWeight:600, color:'#374151'}}>Cliente Proprietário</label>
                <select value={editingVehicle.clienteId} onChange={e=>setEditingVehicle({...editingVehicle, clienteId:e.target.value})}>
                  {clientes.data?.itens?.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn-ghost" onClick={() => { setEditingVehicle(null); setError(null); }}>Cancelar</button>
              <button onClick={handleSaveEdit}>Salvar Alterações</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
