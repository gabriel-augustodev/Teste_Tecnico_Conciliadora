import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiGet, apiPost, apiPut, apiDelete } from '../api'

export default function ClientesPage(){
  const qc = useQueryClient()
  const [filtro, setFiltro] = useState('')
  const [mensalista, setMensalista] = useState('all')
  const [form, setForm] = useState({ nome:'', telefone:'', endereco:'', mensalista:false, valorMensalidade:'' })
  const [editingClient, setEditingClient] = useState(null) // Holds client data when editing
  const [error, setError] = useState(null)

  const q = useQuery({
    queryKey:['clientes', filtro, mensalista],
    queryFn:() => apiGet(`/api/clientes?pagina=1&tamanho=20&filtro=${encodeURIComponent(filtro)}&mensalista=${mensalista}`)
  })

  const create = useMutation({
    mutationFn: (data) => apiPost('/api/clientes', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey:['clientes'] })
      qc.invalidateQueries({ queryKey:['clientes-mini'] }) // invalidar combo no veiculos
      setForm({ nome:'', telefone:'', endereco:'', mensalista:false, valorMensalidade:'' })
      setError(null)
    },
    onError: (err) => setError(err.message)
  })

  const update = useMutation({
    mutationFn: ({ id, data }) => apiPut(`/api/clientes/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey:['clientes'] })
      qc.invalidateQueries({ queryKey:['clientes-mini'] })
      setEditingClient(null)
      setError(null)
    },
    onError: (err) => setError(err.message)
  })

  const remover = useMutation({
    mutationFn: (id) => apiDelete(`/api/clientes/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey:['clientes'] })
      qc.invalidateQueries({ queryKey:['clientes-mini'] })
      setError(null)
    },
    onError: (err) => setError(err.message)
  })

  const handleSaveNew = () => {
    if(!form.nome.trim()){
      setError("O nome do cliente é obrigatório.")
      return
    }
    create.mutate({
      nome: form.nome,
      telefone: form.telefone || null,
      endereco: form.endereco || null,
      mensalista: form.mensalista,
      valorMensalidade: form.mensalista && form.valorMensalidade ? Number(form.valorMensalidade) : null
    })
  }

  const handleSaveEdit = () => {
    if(!editingClient.nome.trim()){
      setError("O nome do cliente é obrigatório.")
      return
    }
    update.mutate({
      id: editingClient.id,
      data: {
        nome: editingClient.nome,
        telefone: editingClient.telefone || null,
        endereco: editingClient.endereco || null,
        mensalista: editingClient.mensalista,
        valorMensalidade: editingClient.mensalista && editingClient.valorMensalidade ? Number(editingClient.valorMensalidade) : null
      }
    })
  }

  return (
    <div>
      <h2>Clientes</h2>

      {error && (
        <div className="alert alert-error">
          <span>⚠️ {error}</span>
          <button className="btn-ghost" style={{marginLeft:'auto', padding:0}} onClick={()=>setError(null)}>✕</button>
        </div>
      )}

      <div className="section">
        <div className="grid grid-3">
          <input placeholder="Buscar por nome" value={filtro} onChange={e=>setFiltro(e.target.value)} />
          <select value={mensalista} onChange={e=>setMensalista(e.target.value)}>
            <option value="all">Todos</option>
            <option value="true">Mensalistas</option>
            <option value="false">Não mensalistas</option>
          </select>
          <div/>
        </div>
      </div>

      <h3>Novo cliente</h3>
      <div className="section">
        <div className="grid grid-4">
          <input placeholder="Nome" value={form.nome} onChange={e=>setForm({...form, nome:e.target.value})}/>
          <input placeholder="Telefone" value={form.telefone} onChange={e=>setForm({...form, telefone:e.target.value})}/>
          <input placeholder="Endereço" value={form.endereco} onChange={e=>setForm({...form, endereco:e.target.value})}/>
          <label style={{display:'flex', alignItems:'center', gap:8}}>
            <input type="checkbox" checked={form.mensalista} onChange={e=>setForm({...form, mensalista:e.target.checked})}/> Mensalista
          </label>
          {form.mensalista && (
            <input placeholder="Valor mensalidade" value={form.valorMensalidade} onChange={e=>setForm({...form, valorMensalidade:e.target.value})}/>
          )}
          {!form.mensalista && <div/>}
          <div/>
          <div/>
          <button onClick={handleSaveNew}>Salvar</button>
        </div>
      </div>

      <h3 style={{marginTop:16}}>Lista</h3>
      <div className="section">
        {q.isLoading? <p>Carregando...</p> : (
          <table>
            <thead><tr><th>Nome</th><th>Telefone</th><th>Mensalista</th><th>Valor Mensalidade</th><th>Ações</th></tr></thead>
            <tbody>
              {q.data?.itens?.map(c=>(
                <tr key={c.id}>
                  <td>{c.nome}</td>
                  <td>{c.telefone || '-'}</td>
                  <td>
                    <span className={`badge ${c.mensalista ? 'badge-success' : 'badge-gray'}`}>
                      {c.mensalista ? 'Sim' : 'Não'}
                    </span>
                  </td>
                  <td>{c.mensalista && c.valorMensalidade ? `R$ ${Number(c.valorMensalidade).toFixed(2)}` : '-'}</td>
                  <td style={{display:'flex', gap:8}}>
                    <button className="btn-ghost" onClick={() => { setError(null); setEditingClient({...c, valorMensalidade: c.valorMensalidade || ''}); }}>Editar</button>
                    <button className="btn-ghost" style={{color:'#ef4444'}} onClick={()=>remover.mutate(c.id)}>Excluir</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Edit Modal */}
      {editingClient && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Editar Cliente</h3>
              <button className="modal-close-btn" onClick={() => { setEditingClient(null); setError(null); }}>✕</button>
            </div>
            <div className="modal-body">
              <div>
                <label style={{fontSize:13, fontWeight:600, color:'#374151'}}>Nome</label>
                <input placeholder="Nome" value={editingClient.nome} onChange={e=>setEditingClient({...editingClient, nome:e.target.value})}/>
              </div>
              <div>
                <label style={{fontSize:13, fontWeight:600, color:'#374151'}}>Telefone</label>
                <input placeholder="Telefone" value={editingClient.telefone || ''} onChange={e=>setEditingClient({...editingClient, telefone:e.target.value})}/>
              </div>
              <div>
                <label style={{fontSize:13, fontWeight:600, color:'#374151'}}>Endereço</label>
                <input placeholder="Endereço" value={editingClient.endereco || ''} onChange={e=>setEditingClient({...editingClient, endereco:e.target.value})}/>
              </div>
              <div style={{margin:'8px 0'}}>
                <label style={{display:'flex', alignItems:'center', gap:8, fontSize:13, fontWeight:600, color:'#374151'}}>
                  <input type="checkbox" checked={editingClient.mensalista} onChange={e=>setEditingClient({...editingClient, mensalista:e.target.checked})}/> Mensalista
                </label>
              </div>
              {editingClient.mensalista && (
                <div>
                  <label style={{fontSize:13, fontWeight:600, color:'#374151'}}>Valor da Mensalidade</label>
                  <input placeholder="Valor mensalidade" value={editingClient.valorMensalidade} onChange={e=>setEditingClient({...editingClient, valorMensalidade:e.target.value})}/>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn-ghost" onClick={() => { setEditingClient(null); setError(null); }}>Cancelar</button>
              <button onClick={handleSaveEdit}>Salvar Alterações</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
