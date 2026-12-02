// src/components/admin/AdminsManager.jsx
// Gestión de Usuarios Administradores de la Aplicación

import React, { useState } from 'react';
import { Plus, Edit2, Trash2, ShieldCheck, User, Key, Check, X, Eye, EyeOff } from 'lucide-react';
import { storageService } from '../../services/storageService';

export default function AdminsManager({ data }) {
  const adminUsers = storageService.getAdminUsers(data);
  const currentAdminUsername = (sessionStorage.getItem('discipulado_admin_user') || '').trim().toLowerCase();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [showPasswords, setShowPasswords] = useState({});
  const [statusMsg, setStatusMsg] = useState(null);
  const [formError, setFormError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    username: '',
    role: 'Administrador',
    password: '',
  });

  const openNewModal = () => {
    setEditingAdmin(null);
    setFormError('');
    setFormData({
      name: '',
      username: '',
      role: 'Administrador',
      password: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (admin) => {
    setEditingAdmin(admin);
    setFormError('');
    setFormData({
      name: admin.name || '',
      username: admin.username || '',
      role: admin.role || 'Administrador',
      password: '',
    });
    setIsModalOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    setFormError('');

    const res = storageService.saveAdminUser({
      id: editingAdmin ? editingAdmin.id : null,
      name: formData.name,
      username: formData.username,
      role: formData.role,
      password: formData.password,
    });

    if (!res.success) {
      setFormError(res.error || 'No se pudo guardar el administrador.');
      return;
    }

    setIsModalOpen(false);
    setStatusMsg({
      type: 'success',
      text: editingAdmin
        ? `Administrador "${res.admin.username}" actualizado correctamente.`
        : `Administrador "${res.admin.username}" agregado correctamente.`,
    });
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const handleDelete = (admin) => {
    if (adminUsers.length <= 1) {
      setStatusMsg({ type: 'error', text: 'Debe existir al menos un usuario administrador.' });
      return;
    }

    const isCurrent = currentAdminUsername && admin.username.trim().toLowerCase() === currentAdminUsername;
    const msg = isCurrent
      ? `Estás conectado actualmente como "${admin.username}". ¿Seguro que deseas eliminar este administrador?`
      : `¿Deseas eliminar al administrador "${admin.name || admin.username}" (${admin.username})?`;

    if (window.confirm(msg)) {
      const res = storageService.deleteAdminUser(admin.id);
      if (!res.success) {
        setStatusMsg({ type: 'error', text: res.error });
      } else {
        setStatusMsg({ type: 'success', text: `Administrador "${admin.username}" eliminado.` });
        setTimeout(() => setStatusMsg(null), 4000);
      }
    }
  };

  const togglePasswordVisibility = (id) => {
    setShowPasswords((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h3 style={{ fontSize: '1.3rem' }}>Administradores del Sistema</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            Agrega o edita los usuarios con acceso completo al panel de administración.
          </p>
        </div>
        <button className="btn btn-primary" onClick={openNewModal}>
          <Plus size={18} /> Agregar Administrador
        </button>
      </div>

      {statusMsg && (
        <div
          className="glass-panel"
          style={{
            padding: '12px 16px',
            marginBottom: '16px',
            borderColor: statusMsg.type === 'error' ? 'rgba(239, 68, 68, 0.4)' : 'rgba(16, 185, 129, 0.4)',
            background: statusMsg.type === 'error' ? 'rgba(239, 68, 68, 0.08)' : 'rgba(16, 185, 129, 0.08)',
            color: statusMsg.type === 'error' ? '#ef4444' : '#10b981',
            fontSize: '0.88rem',
            fontWeight: '600',
          }}
        >
          {statusMsg.text}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: '16px' }}>
        {adminUsers.map((admin) => {
          const isCurrent = currentAdminUsername && admin.username.trim().toLowerCase() === currentAdminUsername;
          const isVisible = Boolean(showPasswords[admin.id]);

          return (
            <div key={admin.id} className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
                        color: 'white',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: '700',
                        fontSize: '1.1rem',
                        flexShrink: 0,
                      }}
                    >
                      {(admin.name || admin.username || 'A').charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <h4 style={{ fontSize: '1.05rem', marginBottom: '2px' }}>{admin.name || admin.username}</h4>
                        {isCurrent && (
                          <span className="badge badge-level" style={{ fontSize: '0.68rem', padding: '2px 7px' }}>
                            Sesión actual
                          </span>
                        )}
                      </div>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {admin.role || 'Administrador'}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => openEditModal(admin)}
                      title="Editar administrador"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      className="btn btn-danger-outline btn-sm"
                      onClick={() => handleDelete(admin)}
                      disabled={adminUsers.length <= 1}
                      title={adminUsers.length <= 1 ? 'Debe existir al menos un administrador' : 'Eliminar administrador'}
                      style={{ opacity: adminUsers.length <= 1 ? 0.45 : 1 }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <User size={14} color="#6366f1" />
                    <span>
                      Usuario: <strong style={{ color: 'var(--text-main)', fontFamily: 'monospace' }}>{admin.username}</strong>
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Key size={14} color="#f59e0b" />
                      <span>
                        Contraseña:{' '}
                        <strong style={{ color: 'var(--text-main)', fontFamily: 'monospace' }}>
                          {isVisible ? admin.password : '••••••••'}
                        </strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility(admin.id)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        padding: '2px',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                      title={isVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    >
                      {isVisible ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Crear / Editar Administrador */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={20} color="#6366f1" />
                {editingAdmin ? 'Editar Administrador' : 'Agregar Nuevo Administrador'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              <div className="modal-body">
                {formError && (
                  <div
                    style={{
                      padding: '10px 12px',
                      marginBottom: '12px',
                      borderRadius: '10px',
                      background: 'rgba(239, 68, 68, 0.1)',
                      border: '1px solid rgba(239, 68, 68, 0.3)',
                      color: '#ef4444',
                      fontSize: '0.84rem',
                      fontWeight: '600',
                    }}
                  >
                    {formError}
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Nombre Completo *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    placeholder="Ej. Pastor Carlos Ruiz"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Usuario de Acceso *</label>
                  <input
                    type="text"
                    className="form-input"
                    required
                    placeholder="Ej. carlos.admin"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Rol o Cargo</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Ej. Coordinador General"
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Key size={14} color="#f59e0b" />
                    {editingAdmin ? 'Nueva Contraseña (opcional)' : 'Contraseña de Acceso *'}
                  </label>
                  <input
                    type="password"
                    className="form-input"
                    required={!editingAdmin}
                    placeholder={editingAdmin ? 'Dejar vacío para mantener la actual' : 'Contraseña secreta'}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setIsModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  <Check size={16} /> {editingAdmin ? 'Guardar Cambios' : 'Agregar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
