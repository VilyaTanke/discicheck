// src/App.jsx
// Aplicación Principal de Control de Asistencia de Discipulado

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { 
  Smartphone, 
  Shield, 
  BookOpen, 
  HeartHandshake,
  Lock,
  Unlock,
  CheckCircle2,
  Calendar,
  GraduationCap,
  Phone,
  Key
} from 'lucide-react';
import { storageService } from './services/storageService';
import StudentCheckIn from './components/StudentCheckIn';
import AdminPanel from './components/admin/AdminPanel';
import TeacherPanel from './components/teacher/TeacherPanel';

export default function App() {
  const shouldReduceMotion = useReducedMotion();
  const [data, setData] = useState(() => storageService.getData());
  const [viewMode, setViewMode] = useState('checkin'); // 'checkin' | 'teacher' | 'admin'

  // Estado de autenticación Admin
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(() => {
    return sessionStorage.getItem('discipulado_admin_auth') === 'true';
  });
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState('');
  const [showLoginModal, setShowLoginModal] = useState(false);

  // Estado de autenticación Profesor
  const [teacherUser, setTeacherUser] = useState(() => {
    try {
      const saved = sessionStorage.getItem('discipulado_teacher_data');
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });
  const isTeacherUnlocked = Boolean(teacherUser);
  const [showTeacherLoginModal, setShowTeacherLoginModal] = useState(false);
  const [teacherPhoneInput, setTeacherPhoneInput] = useState('');
  const [teacherPassInput, setTeacherPassInput] = useState('');
  const [showTeacherPass, setShowTeacherPass] = useState(false);
  const [teacherAuthError, setTeacherAuthError] = useState('');

  // Escuchar cambios reactivos en el almacenamiento
  useEffect(() => {
    const unsubscribe = storageService.subscribe((updatedData) => {
      setData(updatedData);
      // Mantener actualizado el profesor si cambió de datos
      if (teacherUser) {
        const freshTeacher = updatedData.teachers?.find(t => t.id === teacherUser.id);
        if (freshTeacher) {
          setTeacherUser(freshTeacher);
          sessionStorage.setItem('discipulado_teacher_data', JSON.stringify(freshTeacher));
        }
      }
    });
    return unsubscribe;
  }, [teacherUser]);

  // Handlers para Admin
  const handleOpenAdmin = () => {
    if (isAdminUnlocked) {
      setViewMode('admin');
    } else {
      setShowLoginModal(true);
      setAuthError('');
      setUsernameInput('');
      setPasswordInput('');
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    if (!usernameInput.trim() || !passwordInput) {
      setAuthError('Por favor completa el usuario y la contraseña.');
      return;
    }

    const isValid = storageService.validateAdmin(usernameInput, passwordInput);
    if (isValid) {
      sessionStorage.setItem('discipulado_admin_auth', 'true');
      sessionStorage.setItem('discipulado_admin_user', usernameInput.trim());
      setIsAdminUnlocked(true);
      setShowLoginModal(false);
      setViewMode('admin');
      setAuthError('');
    } else {
      setAuthError('Usuario o contraseña incorrectos.');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('discipulado_admin_auth');
    sessionStorage.removeItem('discipulado_admin_user');
    setIsAdminUnlocked(false);
    setViewMode('checkin');
  };

  // Handlers para Profesor
  const handleOpenTeacher = () => {
    if (isTeacherUnlocked) {
      setViewMode('teacher');
    } else {
      setShowTeacherLoginModal(true);
      setTeacherAuthError('');
      setTeacherPhoneInput('');
      setTeacherPassInput('');
    }
  };

  const handleTeacherLogin = (e) => {
    e.preventDefault();
    if (!teacherPhoneInput.trim() || !teacherPassInput) {
      setTeacherAuthError('Por favor introduce tu número de teléfono y tu contraseña.');
      return;
    }

    const res = storageService.validateTeacher(teacherPhoneInput, teacherPassInput);
    if (res.success) {
      sessionStorage.setItem('discipulado_teacher_data', JSON.stringify(res.teacher));
      setTeacherUser(res.teacher);
      setShowTeacherLoginModal(false);
      setViewMode('teacher');
      setTeacherAuthError('');
    } else {
      setTeacherAuthError(res.error || 'Número de teléfono o contraseña incorrectos.');
    }
  };

  const handleTeacherLogout = () => {
    sessionStorage.removeItem('discipulado_teacher_data');
    setTeacherUser(null);
    setViewMode('checkin');
  };

  return (
    <div style={{ padding: '10px 0' }}>
      <div className="app-container">
        {/* Barra Superior estilo Maqueta con Botones Pastilla */}
        <header className="mockup-navbar">
          <div className="mockup-brand">
            <div className="mockup-brand-icon">
              <BookOpen size={22} />
            </div>
            <div>
              <h1 className="mockup-brand-title">Discipulado</h1>
              <span className="mockup-brand-sub">Control de Asistencia</span>
            </div>
          </div>

          {/* Grupo de Pastillas de Navegación con Indicador Deslizante */}
          <div className="nav-pills-group">
            <motion.button
              type="button"
              className={`nav-pill ${viewMode === 'checkin' ? 'active' : ''}`}
              onClick={() => setViewMode('checkin')}
              whileHover={shouldReduceMotion ? {} : { scale: 1.02 }}
              whileTap={shouldReduceMotion ? {} : { scale: 0.96 }}
            >
              {viewMode === 'checkin' && (
                <motion.div
                  layoutId="activeNavPill"
                  className="nav-pill-active-bg"
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                />
              )}
              <span className="nav-pill-content">
                <Smartphone size={16} />
                <span>Fichaje</span>
              </span>
            </motion.button>

            <motion.button
              type="button"
              className={`nav-pill ${viewMode === 'teacher' ? 'active' : ''}`}
              onClick={handleOpenTeacher}
              whileHover={shouldReduceMotion ? {} : { scale: 1.02 }}
              whileTap={shouldReduceMotion ? {} : { scale: 0.96 }}
              style={viewMode !== 'teacher' ? {
                background: 'rgba(16, 185, 129, 0.08)',
                color: '#065F46',
                border: '1.5px solid rgba(16, 185, 129, 0.3)'
              } : {}}
            >
              {viewMode === 'teacher' && (
                <motion.div
                  layoutId="activeNavPill"
                  className="nav-pill-active-bg"
                  style={{ background: '#ECFDF5', boxShadow: '0 3px 12px rgba(16, 185, 129, 0.25)' }}
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                />
              )}
              <span className="nav-pill-content">
                <GraduationCap size={16} />
                <span>Profesores</span>
              </span>
            </motion.button>

            <motion.button
              type="button"
              className={`nav-pill ${viewMode === 'admin' ? 'active' : 'nav-pill-warm'}`}
              onClick={handleOpenAdmin}
              whileHover={shouldReduceMotion ? {} : { scale: 1.02 }}
              whileTap={shouldReduceMotion ? {} : { scale: 0.96 }}
            >
              {viewMode === 'admin' && (
                <motion.div
                  layoutId="activeNavPill"
                  className="nav-pill-active-bg-warm"
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                />
              )}
              <span className="nav-pill-content">
                <Shield size={16} />
                <span>Panel Admin</span>
              </span>
            </motion.button>

            {/* Botón de Cerrar Sesión si está en vista de profesor */}
            {isTeacherUnlocked && viewMode === 'teacher' && (
              <motion.button
                type="button"
                className="nav-pill"
                onClick={handleTeacherLogout}
                title="Cerrar Sesión de Profesor"
                whileHover={shouldReduceMotion ? {} : { scale: 1.02 }}
                whileTap={shouldReduceMotion ? {} : { scale: 0.96 }}
                style={{ background: '#ECFDF5', color: '#065F46' }}
              >
                <span className="nav-pill-content">
                  <Lock size={14} /> Salir ({teacherUser?.name?.split(' ')[0] || 'Prof.'})
                </span>
              </motion.button>
            )}

            {/* Botón de Cerrar Sesión si está autenticado en admin */}
            {isAdminUnlocked && viewMode === 'admin' && (
              <motion.button
                type="button"
                className="nav-pill"
                onClick={handleLogout}
                title="Cerrar Sesión de Administrador"
                whileHover={shouldReduceMotion ? {} : { scale: 1.02 }}
                whileTap={shouldReduceMotion ? {} : { scale: 0.96 }}
                style={{ background: '#FEECEB', color: '#991B1B' }}
              >
                <span className="nav-pill-content">
                  <Lock size={14} /> Salir (Admin)
                </span>
              </motion.button>
            )}
          </div>
        </header>

        {/* Contenido Principal con Transición Suave */}
        <main>
          <AnimatePresence mode="wait">
            {viewMode === 'checkin' && (
              <motion.div
                key="checkin"
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                <StudentCheckIn data={data} />
              </motion.div>
            )}

            {viewMode === 'teacher' && (
              <motion.div
                key="teacher"
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                style={{ padding: '10px 32px 40px' }}
              >
                <TeacherPanel 
                  data={data} 
                  currentTeacher={teacherUser} 
                  onLogout={handleTeacherLogout} 
                />
              </motion.div>
            )}

            {viewMode === 'admin' && (
              <motion.div
                key="admin"
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                style={{ padding: '10px 32px 40px' }}
              >
                <AdminPanel data={data} onLogout={handleLogout} />
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Modal de Acceso de Profesor con Teléfono y Contraseña */}
      <AnimatePresence>
        {showTeacherLoginModal && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setShowTeacherLoginModal(false)}
          >
            <motion.div
              className="modal-content"
              style={{ maxWidth: '420px', padding: '24px' }}
              initial={shouldReduceMotion ? { opacity: 0 } : { scale: 0.92, opacity: 0, y: 18 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { scale: 0.94, opacity: 0, y: 12 }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                <div style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  background: 'rgba(16, 185, 129, 0.15)',
                  color: '#10B981',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 12px'
                }}>
                  <GraduationCap size={28} />
                </div>

                <h3 style={{ fontSize: '1.3rem', marginBottom: '6px' }}>Acceso para Profesores</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  Ingresa con tu número de teléfono registrado y contraseña de profesor para ver inasistencias y estudiantes.
                </p>
              </div>

              <form onSubmit={handleTeacherLogin}>
                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Phone size={14} /> Teléfono Registrado
                  </label>
                  <input
                    type="tel"
                    className="form-input"
                    placeholder="+34 611 223 344 o 611223344"
                    autoFocus
                    required
                    value={teacherPhoneInput}
                    onChange={(e) => {
                      setTeacherPhoneInput(e.target.value);
                      setTeacherAuthError('');
                    }}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Key size={14} /> Contraseña
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showTeacherPass ? 'text' : 'password'}
                      className="form-input"
                      placeholder="••••••••"
                      required
                      value={teacherPassInput}
                      onChange={(e) => {
                        setTeacherPassInput(e.target.value);
                        setTeacherAuthError('');
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowTeacherPass(!showTeacherPass)}
                      style={{
                        position: 'absolute',
                        right: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        fontSize: '0.8rem'
                      }}
                    >
                      {showTeacherPass ? 'Ocultar' : 'Ver'}
                    </button>
                  </div>
                </div>

                <AnimatePresence>
                  {teacherAuthError && (
                    <motion.div
                      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, x: -10 }}
                      animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, x: [0, -8, 8, -6, 6, -3, 3, 0] }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.4 }}
                      style={{
                        color: '#f87171',
                        background: 'rgba(239, 68, 68, 0.1)',
                        border: '1px solid rgba(239, 68, 68, 0.25)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '8px 12px',
                        fontSize: '0.82rem',
                        marginBottom: '14px'
                      }}
                    >
                      {teacherAuthError}
                    </motion.div>
                  )}
                </AnimatePresence>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ flex: 1 }}
                    onClick={() => setShowTeacherLoginModal(false)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ flex: 1, background: '#10B981', borderColor: '#059669' }}
                  >
                    <Unlock size={16} /> Entrar al Panel
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal de Acceso de Administrador con Usuario y Contraseña */}
      <AnimatePresence>
        {showLoginModal && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setShowLoginModal(false)}
          >
            <motion.div
              className="modal-content"
              style={{ maxWidth: '400px', padding: '24px' }}
              initial={shouldReduceMotion ? { opacity: 0 } : { scale: 0.92, opacity: 0, y: 18 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { scale: 0.94, opacity: 0, y: 12 }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                <div style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '50%',
                  background: 'rgba(99, 102, 241, 0.15)',
                  color: '#818cf8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 12px'
                }}>
                  <Shield size={28} />
                </div>

                <h3 style={{ fontSize: '1.3rem', marginBottom: '6px' }}>Acceso Administrativo</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  Ingresa tus credenciales de administrador para gestionar cursos, estudiantes y asistencias.
                </p>
              </div>

              <form onSubmit={handleLogin}>
                <div className="form-group">
                  <label className="form-label">Usuario</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="admin"
                    autoFocus
                    required
                    value={usernameInput}
                    onChange={(e) => {
                      setUsernameInput(e.target.value);
                      setAuthError('');
                    }}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Contraseña</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="form-input"
                      placeholder="••••••••"
                      required
                      value={passwordInput}
                      onChange={(e) => {
                        setPasswordInput(e.target.value);
                        setAuthError('');
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{
                        position: 'absolute',
                        right: '12px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        fontSize: '0.8rem'
                      }}
                    >
                      {showPassword ? 'Ocultar' : 'Ver'}
                    </button>
                  </div>
                </div>

                <AnimatePresence>
                  {authError && (
                    <motion.div
                      initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95, x: -10 }}
                      animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, x: [0, -8, 8, -6, 6, -3, 3, 0] }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.4 }}
                      style={{
                        color: '#f87171',
                        background: 'rgba(239, 68, 68, 0.1)',
                        border: '1px solid rgba(239, 68, 68, 0.25)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '8px 12px',
                        fontSize: '0.82rem',
                        marginBottom: '14px'
                      }}
                    >
                      {authError}
                    </motion.div>
                  )}
                </AnimatePresence>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ flex: 1 }}
                    onClick={() => setShowLoginModal(false)}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                  >
                    <Unlock size={16} /> Iniciar Sesión
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pie de Página */}
      <footer style={{
        textAlign: 'center',
        padding: '24px 16px',
        color: 'var(--text-faint)',
        fontSize: '0.78rem',
        borderTop: '1px solid var(--border-card)',
        marginTop: '40px'
      }}>
        <p>Sistema de Asistencia de Discipulado • Optimizado para GitHub Pages y Dispositivos Móviles</p>
      </footer>
    </div>
  );
}
