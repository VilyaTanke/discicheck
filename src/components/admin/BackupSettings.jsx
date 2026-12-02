// src/components/admin/BackupSettings.jsx
// Respaldos, Exportación a Excel/JSON, Datos de la Iglesia y Configuración

import React, { useState, useEffect } from 'react';
import { 
  Download, 
  Upload, 
  RefreshCw, 
  Database, 
  ShieldCheck, 
  FileSpreadsheet,
  AlertTriangle,
  Check,
  Church,
  MapPin,
  Phone,
  User,
  Trash2,
  CheckCircle2,
  Server,
  Globe
} from 'lucide-react';
import { 
  storageService, 
  checkSqliteStatus, 
  fetchFromSqliteServer, 
  syncWithSqliteServer 
} from '../../services/storageService';
import { exportExcelReport } from '../../services/excelExportService';

export default function BackupSettings({ data, onNavigateTab }) {
  const [importStatus, setImportStatus] = useState(null);

  // ═══ Estado SQLite Server ═══
  const [sqliteStatus, setSqliteStatus] = useState(null);
  const [isCheckingSqlite, setIsCheckingSqlite] = useState(false);

  useEffect(() => {
    handleCheckSqlite();
  }, []);

  const handleCheckSqlite = async () => {
    setIsCheckingSqlite(true);
    const status = await checkSqliteStatus();
    setSqliteStatus(status);
    setIsCheckingSqlite(false);
  };

  const handleManualSqliteSync = async () => {
    setIsCheckingSqlite(true);
    await syncWithSqliteServer(storageService.getData());
    const res = await fetchFromSqliteServer();
    if (res?.success) {
      setImportStatus({ type: 'success', text: '¡Sincronización con la base de datos SQLite completada con éxito!' });
    } else {
      setImportStatus({ type: 'info', text: 'Datos locales listos. El servidor SQLite responderá cuando esté activo.' });
    }
    await handleCheckSqlite();
    setIsCheckingSqlite(false);
  };

  // Datos de la iglesia
  const [churchName, setChurchName] = useState(data.settings?.churchName || '');
  const [churchAddress, setChurchAddress] = useState(data.settings?.churchAddress || '');
  const [churchPhone, setChurchPhone] = useState(data.settings?.churchPhone || '');
  const [churchPastor, setChurchPastor] = useState(data.settings?.churchPastor || '');
  const [churchStatus, setChurchStatus] = useState(null);

  const handleSaveChurchInfo = (e) => {
    e.preventDefault();
    storageService.updateChurchInfo({ churchName, churchAddress, churchPhone, churchPastor });
    setChurchStatus({ type: 'success', text: '¡Datos de la iglesia guardados correctamente!' });
    setTimeout(() => setChurchStatus(null), 4000);
  };

  const handleExportJSON = () => {
    storageService.exportJSON();
  };

  const handleExportExcel = () => {
    exportExcelReport();
  };

  const handleFileImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target.result;
      const res = storageService.importJSON(content);
      if (res.success) {
        setImportStatus({ type: 'success', text: '¡Datos restaurados con éxito desde la copia de seguridad!' });
      } else {
        setImportStatus({ type: 'error', text: `Error al restaurar: ${res.error}` });
      }
    };
    reader.readAsText(file);
  };

  const handleReset = () => {
    if (window.confirm('¿Deseas restablecer los datos a los valores iniciales de demostración (Niveles 1, 2 y 3 con estudiantes de prueba)? Se perderán los cambios locales no exportados.')) {
      storageService.resetData();
      setImportStatus({ type: 'success', text: 'Datos restablecidos a la configuración de prueba inicial.' });
    }
  };

  const handleClearAll = () => {
    const confirmed = window.confirm(
      '⚠️ ¿Estás completamente seguro de VACIAR LA BASE DE DATOS?\n\n' +
      '• Se eliminarán TODOS los estudiantes inscritos.\n' +
      '• Se borrarán TODOS los registros de asistencia.\n' +
      '• La aplicación quedará en 0, lista para empezar con datos reales.\n' +
      '• Se mantendrán los Niveles de discipulado, los datos de la iglesia y tus credenciales de admin.\n\n' +
      'Esta acción no se puede deshacer. ¿Deseas continuar?'
    );

    if (confirmed) {
      storageService.clearAllData();
      setImportStatus({ 
        type: 'success', 
        text: '¡Base de datos reseteada a 0! Se han eliminado todos los estudiantes y asistencias de prueba. Lista para uso real.' 
      });
    }
  };

  const StatusBanner = ({ status }) => {
    if (!status) return null;
    return (
      <div style={{
        padding: '10px 14px',
        borderRadius: 'var(--radius-sm)',
        marginBottom: '14px',
        background: status.type === 'success' ? 'var(--success-bg)' : 'var(--danger-bg)',
        color: status.type === 'success' ? 'var(--success-text)' : 'var(--danger-text)',
        fontSize: '0.85rem',
        border: `1px solid ${status.type === 'success' ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
      }}>
        {status.text}
      </div>
    );
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ marginBottom: '20px' }}>
        <h3 style={{ fontSize: '1.3rem' }}>Servidor, Base de Datos y Copias de Seguridad</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
          Gestión de la base de datos SQLite en tu servidor IONOS (discicheck.lab-amprojs.es), exportación a Excel y respaldos.
        </p>
      </div>

      <StatusBanner status={importStatus} />

      {/* ═══ Servidor y Base de Datos SQLite (IONOS VPS) ═══ */}
      <div className="glass-panel" style={{
        padding: '22px',
        marginBottom: '20px',
        border: sqliteStatus?.online ? '1.5px solid rgba(59, 130, 246, 0.45)' : '1.5px solid rgba(148, 163, 184, 0.4)',
        background: sqliteStatus?.online ? 'linear-gradient(135deg, rgba(59, 130, 246, 0.06), rgba(255, 255, 255, 0.95))' : 'linear-gradient(135deg, rgba(241, 245, 249, 0.5), rgba(255, 255, 255, 0.95))'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Server size={22} color={sqliteStatus?.online ? '#2563EB' : '#64748B'} />
              <h4 style={{ fontSize: '1.15rem', margin: 0, color: 'var(--text-main)' }}>
                Base de Datos SQLite (Servidor IONOS)
              </h4>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '4px' }}>
              Los datos se guardan y persisten de forma ultrarrápida en el archivo <code style={{ color: '#1D4ED8' }}>discicheck.sqlite</code> en el servidor VPS.
            </p>
          </div>

          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '5px 12px',
            borderRadius: 'var(--radius-pill)',
            fontSize: '0.8rem',
            fontWeight: '600',
            background: sqliteStatus?.online ? '#DBEAFE' : '#F1F5F9',
            color: sqliteStatus?.online ? '#1E40AF' : '#475569',
            border: sqliteStatus?.online ? '1px solid #BFDBFE' : '1px solid #CBD5E1'
          }}>
            {sqliteStatus?.online ? <CheckCircle2 size={14} color="#2563EB" /> : <Database size={14} />}
            {sqliteStatus?.online ? 'SQLite Conectado y Activo' : 'Esperando Servidor SQLite'}
          </span>
        </div>

        <div style={{
          background: 'rgba(255, 255, 255, 0.85)',
          padding: '12px 16px',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border-card)',
          marginBottom: '16px',
          fontSize: '0.85rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '10px'
        }}>
          <div>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem', display: 'block' }}>Subdominio Oficial:</span>
            <strong style={{ color: '#1E3A8A' }}>discicheck.lab-amprojs.es</strong>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem', display: 'block' }}>Motor de Base de Datos:</span>
            <strong>SQLite 3 (Modo WAL)</strong>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem', display: 'block' }}>Sincronización:</span>
            <strong style={{ color: '#059669' }}>En tiempo real / Automática</strong>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleManualSqliteSync}
            disabled={isCheckingSqlite}
            style={{ background: '#2563EB', borderColor: '#1D4ED8' }}
          >
            <RefreshCw size={14} className={isCheckingSqlite ? 'animate-spin' : ''} />
            {isCheckingSqlite ? 'Sincronizando...' : 'Sincronizar ahora con SQLite'}
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={handleCheckSqlite}
            disabled={isCheckingSqlite}
          >
            <Server size={14} /> Comprobar Conexión
          </button>
        </div>
      </div>

      {/* ═══ Datos de la Iglesia ═══ */}
      <div className="glass-panel" style={{ padding: '20px', marginBottom: '20px', border: '1.5px solid var(--c-sky-soft)' }}>
        <h4 style={{ fontSize: '1.1rem', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Church size={18} color="var(--c-sky-accent)" /> Datos de la Iglesia
        </h4>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '16px' }}>
          Estos datos aparecerán en el encabezado de los reportes Excel exportados.
        </p>

        <StatusBanner status={churchStatus} />

        <form onSubmit={handleSaveChurchInfo}>
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Church size={14} /> Nombre de la Iglesia
            </label>
            <input
              type="text"
              className="form-input"
              placeholder="Ej. Iglesia Cristiana Vida Nueva"
              value={churchName}
              onChange={(e) => setChurchName(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <MapPin size={14} /> Ubicación / Dirección
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="Ej. C/ Gran Vía 45, Madrid, España"
                value={churchAddress}
                onChange={(e) => setChurchAddress(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Phone size={14} /> Teléfono de Contacto
              </label>
              <input
                type="tel"
                className="form-input"
                placeholder="+34 600 000 000"
                value={churchPhone}
                onChange={(e) => setChurchPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <User size={14} /> Pastor Principal
            </label>
            <input
              type="text"
              className="form-input"
              placeholder="Ej. Pastor Juan Pérez"
              value={churchPastor}
              onChange={(e) => setChurchPastor(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ marginTop: '4px' }}>
            <Check size={16} /> Guardar Datos de la Iglesia
          </button>
        </form>
      </div>

      {/* ═══ Exportación ═══ */}
      <div className="glass-panel" style={{ padding: '20px', marginBottom: '20px' }}>
        <h4 style={{ fontSize: '1.1rem', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Download size={18} color="#818cf8" /> Exportar Datos y Reportes
        </h4>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '16px' }}>
          Descarga un archivo Excel (.xlsx) profesional con encabezado de la iglesia, resumen por nivel, listado de estudiantes y registros detallados de asistencia.
        </p>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={handleExportExcel}>
            <FileSpreadsheet size={16} /> Descargar Reporte Completo (.xlsx)
          </button>
          <button className="btn btn-outline" onClick={handleExportJSON}>
            <Database size={16} /> Guardar Copia de Seguridad (.json)
          </button>
        </div>
      </div>

      {/* ═══ Restauración ═══ */}
      <div className="glass-panel" style={{ padding: '20px', marginBottom: '20px' }}>
        <h4 style={{ fontSize: '1.1rem', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Upload size={18} color="#34d399" /> Restaurar Copia de Seguridad
        </h4>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '14px' }}>
          Sube un archivo de copia de seguridad (.json) generado previamente para restaurar todos los registros.
        </p>

        <label className="btn btn-outline" style={{ cursor: 'pointer', display: 'inline-flex' }}>
          <Upload size={16} /> Seleccionar archivo JSON
          <input 
            type="file" 
            accept=".json" 
            onChange={handleFileImport}
            style={{ display: 'none' }}
          />
        </label>
      </div>

      {/* ═══ Seguridad Admin ═══ */}
      <div className="glass-panel" style={{ padding: '20px', marginBottom: '20px', border: '1px solid rgba(99, 102, 241, 0.25)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h4 style={{ fontSize: '1.1rem', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px', color: '#a5b4fc' }}>
              <ShieldCheck size={18} /> Seguridad: Usuarios Administradores
            </h4>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: 0 }}>
              Actualmente hay <strong>{storageService.getAdminUsers(data).length}</strong> usuario(s) administrador(es) configurado(s). Puedes agregar, editar o eliminar administradores desde la pestaña dedicada.
            </p>
          </div>
          {onNavigateTab && (
            <button type="button" className="btn btn-primary" onClick={() => onNavigateTab('admins')}>
              <ShieldCheck size={16} /> Gestionar Administradores
            </button>
          )}
        </div>
      </div>

      {/* ═══ Zona de Mantenimiento ═══ */}
      <div className="glass-panel" style={{ padding: '20px', borderColor: 'rgba(239, 68, 68, 0.25)' }}>
        <h4 style={{ fontSize: '1.1rem', marginBottom: '8px', color: '#f87171', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertTriangle size={18} /> Zona de Mantenimiento
        </h4>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '14px', lineHeight: '1.5' }}>
          Opciones para reiniciar la base de datos de la aplicación. Te sugerimos descargar una copia de seguridad en JSON o Excel antes de ejecutar estas acciones.
        </p>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          <button className="btn btn-danger-outline btn-sm" onClick={handleReset}>
            <RefreshCw size={14} /> Restablecer a Datos de Prueba Iniciales
          </button>
          <button 
            className="btn btn-danger btn-sm" 
            onClick={handleClearAll}
            title="Elimina todos los estudiantes y asistencias para empezar de cero"
          >
            <Trash2 size={14} /> Resetear Base de Datos a Cero (Modo Real)
          </button>
        </div>
      </div>
    </div>
  );
}
