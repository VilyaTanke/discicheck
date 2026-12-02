// src/components/admin/PeriodsManager.jsx
// Gestión de Periodos de Clases por Nivel y Recuento de Asistencias por Estudiante

import React, { useState, useMemo } from 'react';
import {
  Plus,
  Edit2,
  Trash2,
  CalendarRange,
  BookOpen,
  Users,
  User,
  Check,
  X,
  BarChart3,
  CheckCircle2,
  Clock,
  Search,
  ArrowUpRight,
  RotateCcw,
  Award,
} from 'lucide-react';
import { storageService } from '../../services/storageService';

export default function PeriodsManager({ data }) {
  const { levels = [], periods = [], teachers = [], students = [], attendance = [] } = data;

  const [selectedLevelFilter, setSelectedLevelFilter] = useState('ALL');
  const [selectedPeriodForReport, setSelectedPeriodForReport] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPeriod, setEditingPeriod] = useState(null);
  const [studentSearch, setStudentSearch] = useState('');
  const [formError, setFormError] = useState('');
  const [evalBanner, setEvalBanner] = useState(null);

  const [formData, setFormData] = useState({
    levelId: levels[0]?.id || '',
    name: '',
    startDate: '',
    endDate: '',
    totalClasses: 12,
    teacherIds: [],
    studentIds: [],
    isActive: true,
  });

  const filteredPeriods = useMemo(() => {
    const list = selectedLevelFilter === 'ALL'
      ? periods
      : periods.filter((p) => p.levelId === selectedLevelFilter);

    return [...list].sort((a, b) => {
      if (Boolean(a.isActive) !== Boolean(b.isActive)) return a.isActive ? -1 : 1;
      return (b.startDate || '').localeCompare(a.startDate || '');
    });
  }, [periods, selectedLevelFilter]);

  const openNewModal = () => {
    const defaultLevelId = selectedLevelFilter !== 'ALL' ? selectedLevelFilter : (levels[0]?.id || '');
    const lvl = levels.find((l) => l.id === defaultLevelId);
    const levelPeriodsCount = periods.filter((p) => p.levelId === defaultLevelId).length;
    const defaultTeachers = Array.isArray(lvl?.teacherIds)
      ? lvl.teacherIds
      : (lvl?.teacherId ? [lvl.teacherId] : []);
    const defaultStudents = students.filter((s) => s.levelId === defaultLevelId && s.status === 'active').map((s) => s.id);

    setEditingPeriod(null);
    setFormError('');
    setStudentSearch('');
    setFormData({
      levelId: defaultLevelId,
      name: `${new Date().getFullYear()} - Periodo ${levelPeriodsCount + 1}`,
      startDate: new Date().toISOString().slice(0, 10),
      endDate: '',
      totalClasses: Number(lvl?.totalClasses) || 12,
      teacherIds: defaultTeachers,
      studentIds: defaultStudents,
      isActive: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (period) => {
    setEditingPeriod(period);
    setFormError('');
    setStudentSearch('');
    setFormData({
      levelId: period.levelId,
      name: period.name || '',
      startDate: period.startDate || '',
      endDate: period.endDate || '',
      totalClasses: Number(period.totalClasses) || 12,
      teacherIds: Array.isArray(period.teacherIds) ? period.teacherIds : [],
      studentIds: Array.isArray(period.studentIds) ? period.studentIds : [],
      isActive: Boolean(period.isActive),
    });
    setIsModalOpen(true);
  };

  const toggleTeacher = (teacherId) => {
    setFormData((prev) => ({
      ...prev,
      teacherIds: prev.teacherIds.includes(teacherId)
        ? prev.teacherIds.filter((id) => id !== teacherId)
        : [...prev.teacherIds, teacherId],
    }));
  };

  const toggleStudent = (studentId) => {
    setFormData((prev) => ({
      ...prev,
      studentIds: prev.studentIds.includes(studentId)
        ? prev.studentIds.filter((id) => id !== studentId)
        : [...prev.studentIds, studentId],
    }));
  };

  const handleLoadLevelStudents = () => {
    const levelStudentIds = students
      .filter((s) => s.levelId === formData.levelId && s.status === 'active')
      .map((s) => s.id);
    setFormData((prev) => ({
      ...prev,
      studentIds: Array.from(new Set([...prev.studentIds, ...levelStudentIds])),
    }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    setFormError('');

    const res = storageService.savePeriod({
      id: editingPeriod ? editingPeriod.id : null,
      createdAt: editingPeriod?.createdAt,
      ...formData,
    });

    if (!res.success) {
      setFormError(res.error || 'No se pudo guardar el periodo.');
      return;
    }

    setIsModalOpen(false);
    if (selectedPeriodForReport?.id === res.period.id) {
      setSelectedPeriodForReport(res.period);
    }
  };

  const handleDelete = (period) => {
    if (window.confirm(`¿Deseas eliminar el periodo "${period.name}"? Los registros históricos de asistencia no se borrarán.`)) {
      storageService.deletePeriod(period.id);
      if (selectedPeriodForReport?.id === period.id) {
        setSelectedPeriodForReport(null);
      }
    }
  };

  const modalStudentsFiltered = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return students.filter((s) => {
      if (!q) return true;
      return (
        (s.name || '').toLowerCase().includes(q) ||
        (s.documentId || '').toLowerCase().includes(q) ||
        (s.phone || '').toLowerCase().includes(q)
      );
    });
  }, [students, studentSearch]);

  // Datos calculados para el periodo seleccionado en la vista de recuento
  const reportData = useMemo(() => {
    if (!selectedPeriodForReport) return null;
    const period = periods.find((p) => p.id === selectedPeriodForReport.id) || selectedPeriodForReport;
    const level = levels.find((l) => l.id === period.levelId);
    const nextLevel = storageService.getNextLevel(period.levelId, data);
    const periodAttendance = storageService.getPeriodAttendance(period, attendance);
    const heldDates = [...new Set(periodAttendance.map((a) => a.date))];
    const evaluations = period.evaluations && typeof period.evaluations === 'object' ? period.evaluations : {};

    // Reunir estudiantes inscritos en el periodo + estudiantes con asistencias en el periodo
    const enrolledIds = new Set(Array.isArray(period.studentIds) ? period.studentIds : []);
    periodAttendance.forEach((a) => enrolledIds.add(a.studentId));

    const rows = Array.from(enrolledIds)
      .map((studentId) => {
        const student = students.find((s) => s.id === studentId);
        const studentRecords = periodAttendance.filter((a) => a.studentId === studentId);
        const presentCount = studentRecords.filter((a) => a.status === 'present').length;
        const absentCount = studentRecords.filter((a) => a.status === 'absent').length;
        const justifiedCount = studentRecords.filter((a) => a.status === 'justified').length;
        const totalClasses = Number(period.totalClasses) || 12;
        const percent = totalClasses > 0 ? Math.min(100, Math.round((presentCount / totalClasses) * 100)) : 0;

        return {
          studentId,
          studentName: student?.name || `Estudiante (${studentId})`,
          documentId: student?.documentId || '',
          phone: student?.phone || '',
          studentStatus: student?.status || 'active',
          evaluation: evaluations[studentId] || null,
          presentCount,
          absentCount,
          justifiedCount,
          totalRecorded: studentRecords.length,
          totalClasses,
          percent,
        };
      })
      .sort((a, b) => b.presentCount - a.presentCount || a.studentName.localeCompare(b.studentName));

    return {
      period,
      level,
      nextLevel,
      classesHeld: heldDates.length,
      rows,
    };
  }, [selectedPeriodForReport, periods, levels, attendance, students, data]);

  const handleEvaluateStudent = (studentId, studentName, action) => {
    if (!reportData) return;
    let confirmMsg = '';
    if (action === 'promote' && reportData.nextLevel) {
      confirmMsg = `¿Promover a "${studentName}" al siguiente nivel (${reportData.nextLevel.name})?`;
    } else if (action === 'graduate' || (action === 'promote' && !reportData.nextLevel)) {
      confirmMsg = `¿Dar por culminada toda la capacitación del discipulado para "${studentName}" (Graduado)?`;
    } else if (action === 'repeat') {
      confirmMsg = `¿Marcar a "${studentName}" como reprobado para que vuelva a cursar "${reportData.level?.name}" en el siguiente periodo?`;
    }

    if (!window.confirm(confirmMsg)) return;

    const res = storageService.evaluateStudent({
      studentId,
      periodId: reportData.period.id,
      action,
    });

    if (res.success) {
      let text = '';
      if (res.outcome === 'promoted') {
        text = `${studentName} fue promovido(a) a ${res.nextLevel?.name || 'el siguiente nivel'}.`;
      } else if (res.outcome === 'graduated') {
        text = `${studentName} culminó toda la capacitación del discipulado (Graduado).`;
      } else {
        text = `${studentName} quedó marcado(a) para repetir el nivel en el siguiente periodo.`;
      }
      setEvalBanner({ type: 'success', text });
      setTimeout(() => setEvalBanner(null), 5000);
    } else {
      setEvalBanner({ type: 'error', text: res.error || 'No se pudo procesar la evaluación.' });
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <h3 style={{ fontSize: '1.3rem' }}>Periodos de Clases por Nivel</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            Administra los distintos periodos de cada nivel con sus profesores, alumnos, cantidad de clases y recuento de asistencia.
          </p>
        </div>
        <button className="btn btn-primary" onClick={openNewModal} disabled={levels.length === 0}>
          <Plus size={18} /> Nuevo Periodo
        </button>
      </div>

      {/* Filtro por Nivel */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '20px' }}>
        <button
          type="button"
          className={`nav-pill ${selectedLevelFilter === 'ALL' ? 'active' : ''}`}
          onClick={() => setSelectedLevelFilter('ALL')}
          style={{
            fontSize: '0.82rem',
            padding: '6px 14px',
            background: selectedLevelFilter === 'ALL' ? 'var(--c-sky-accent)' : 'var(--c-sky-lightest)',
            color: selectedLevelFilter === 'ALL' ? '#1A365D' : 'var(--text-main)',
            border: '1px solid var(--border-card)',
          }}
        >
          Todos los Niveles ({periods.length})
        </button>
        {levels.map((lvl) => {
          const count = periods.filter((p) => p.levelId === lvl.id).length;
          const isActive = selectedLevelFilter === lvl.id;
          return (
            <button
              key={lvl.id}
              type="button"
              className={`nav-pill ${isActive ? 'active' : ''}`}
              onClick={() => setSelectedLevelFilter(lvl.id)}
              style={{
                fontSize: '0.82rem',
                padding: '6px 14px',
                background: isActive ? 'var(--c-sky-accent)' : 'var(--c-sky-lightest)',
                color: isActive ? '#1A365D' : 'var(--text-main)',
                border: '1px solid var(--border-card)',
              }}
            >
              {lvl.name.split('-')[0].trim()} ({count})
            </button>
          );
        })}
      </div>

      {/* Grid de Periodos */}
      {filteredPeriods.length === 0 ? (
        <div className="glass-panel" style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
          No hay periodos registrados para este filtro. Crea un nuevo periodo para comenzar.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          {filteredPeriods.map((period) => {
            const level = levels.find((l) => l.id === period.levelId);
            const periodTeachers = teachers.filter((t) => (period.teacherIds || []).includes(t.id));
            const periodAttendance = storageService.getPeriodAttendance(period, attendance);
            const classesHeld = new Set(periodAttendance.map((a) => a.date)).size;
            const totalClasses = Number(period.totalClasses) || 12;
            const studentSet = new Set(period.studentIds || []);
            periodAttendance.forEach((a) => studentSet.add(a.studentId));
            const isSelectedReport = selectedPeriodForReport?.id === period.id;

            return (
              <div
                key={period.id}
                className="glass-panel"
                style={{
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  borderColor: isSelectedReport ? '#3b82f6' : period.isActive ? 'rgba(16, 185, 129, 0.35)' : 'var(--border-card)',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '10px' }}>
                    <div>
                      <span className="badge badge-level" style={{ fontSize: '0.72rem', marginBottom: '6px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <BookOpen size={11} /> {level?.name || 'Nivel'}
                      </span>
                      <h4 style={{ fontSize: '1.1rem', margin: 0 }}>{period.name}</h4>
                    </div>

                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => openEditModal(period)}
                        title="Editar periodo"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => handleDelete(period)}
                        title="Eliminar periodo"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.74rem',
                        fontWeight: '700',
                        padding: '3px 9px',
                        borderRadius: '999px',
                        background: period.isActive ? 'rgba(16, 185, 129, 0.14)' : 'rgba(148, 163, 184, 0.16)',
                        color: period.isActive ? '#059669' : 'var(--text-muted)',
                      }}
                    >
                      {period.isActive ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                      {period.isActive ? 'Periodo Activo' : 'Finalizado'}
                    </span>

                    {(period.startDate || period.endDate) && (
                      <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <CalendarRange size={13} />
                        {period.startDate || '...'} → {period.endDate || 'En curso'}
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <User size={14} color="#f59e0b" />
                      <span>Profesores ({periodTeachers.length}):</span>
                      <span style={{ color: 'var(--text-main)', fontWeight: '600' }}>
                        {periodTeachers.length > 0 ? periodTeachers.map((t) => t.name).join(', ') : 'Sin asignar'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Users size={14} color="#3b82f6" />
                      <span>Alumnos en el periodo:</span>
                      <strong style={{ color: 'var(--text-main)' }}>{studentSet.size}</strong>
                    </div>
                  </div>

                  <div style={{ background: 'var(--c-sky-lightest)', padding: '10px 12px', borderRadius: '8px', border: '1px solid var(--border-card)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: '700', marginBottom: '5px' }}>
                      <span>Clases dadas: {classesHeld}</span>
                      <span>Meta: {totalClasses}</span>
                    </div>
                    <div style={{ height: '6px', background: 'rgba(203, 213, 225, 0.6)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${Math.min(100, Math.round((classesHeld / totalClasses) * 100))}%`,
                          height: '100%',
                          background: '#3b82f6',
                          borderRadius: '3px',
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid var(--border-card)' }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${isSelectedReport ? 'btn-primary' : 'btn-outline'}`}
                    style={{ width: '100%', justifyContent: 'center' }}
                    onClick={() => setSelectedPeriodForReport(isSelectedReport ? null : period)}
                  >
                    <BarChart3 size={15} />
                    {isSelectedReport ? 'Ocultar Recuento de Alumnos' : 'Ver Recuento de Clases por Alumno'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Panel de Recuento de Clases de los Estudiantes del Periodo */}
      {reportData && (
        <div className="glass-panel" style={{ padding: '22px', marginTop: '8px', border: '1.5px solid rgba(59, 130, 246, 0.35)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
            <div>
              <h4 style={{ fontSize: '1.15rem', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <BarChart3 size={18} color="#3b82f6" />
                Recuento de Clases — {reportData.level?.name} ({reportData.period.name})
              </h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginTop: '4px', marginBottom: 0 }}>
                {reportData.rows.length} estudiante(s) • {reportData.classesHeld} clase(s) impartida(s) de {reportData.period.totalClasses} planificadas
              </p>
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedPeriodForReport(null)}>
              <X size={14} /> Cerrar
            </button>
          </div>

          {evalBanner && (
            <div style={{
              padding: '10px 14px',
              marginBottom: '14px',
              borderRadius: '8px',
              background: evalBanner.type === 'error' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
              border: `1px solid ${evalBanner.type === 'error' ? 'rgba(239, 68, 68, 0.35)' : 'rgba(16, 185, 129, 0.35)'}`,
              color: evalBanner.type === 'error' ? '#ef4444' : '#059669',
              fontSize: '0.85rem',
              fontWeight: '600',
            }}>
              {evalBanner.text}
            </div>
          )}

          {reportData.rows.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', margin: 0 }}>
              Aún no hay estudiantes asignados o asistencias registradas en este periodo.
            </p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1.5px solid var(--border-card)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '10px 8px' }}>Estudiante</th>
                    <th style={{ padding: '10px 8px', textAlign: 'center' }}>Asistencias</th>
                    <th style={{ padding: '10px 8px', textAlign: 'center' }}>Faltas</th>
                    <th style={{ padding: '10px 8px', textAlign: 'center' }}>Justificadas</th>
                    <th style={{ padding: '10px 8px', minWidth: '150px' }}>Progreso del Periodo</th>
                    <th style={{ padding: '10px 8px', textAlign: 'right' }}>Promoción / Resultado</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.rows.map((row) => {
                    const outcome = row.evaluation?.outcome;
                    const isLastLevel = !reportData.nextLevel;
                    return (
                      <tr key={row.studentId} style={{ borderBottom: '1px solid var(--border-card)' }}>
                        <td style={{ padding: '10px 8px' }}>
                          <div style={{ fontWeight: '600', color: 'var(--text-main)' }}>{row.studentName}</div>
                          {(row.documentId || row.phone) && (
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {[row.documentId && `Doc: ${row.documentId}`, row.phone].filter(Boolean).join(' • ')}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '10px 8px', textAlign: 'center', fontWeight: '700', color: '#059669' }}>
                          {row.presentCount}
                        </td>
                        <td style={{ padding: '10px 8px', textAlign: 'center', fontWeight: '700', color: row.absentCount > 0 ? '#dc2626' : 'var(--text-muted)' }}>
                          {row.absentCount}
                        </td>
                        <td style={{ padding: '10px 8px', textAlign: 'center', fontWeight: '600', color: '#d97706' }}>
                          {row.justifiedCount}
                        </td>
                        <td style={{ padding: '10px 8px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', marginBottom: '4px' }}>
                            <span>{row.presentCount} / {row.totalClasses} clases</span>
                            <strong>{row.percent}%</strong>
                          </div>
                          <div style={{ height: '6px', background: 'rgba(203, 213, 225, 0.55)', borderRadius: '3px', overflow: 'hidden' }}>
                            <div
                              style={{
                                width: `${row.percent}%`,
                                height: '100%',
                                background: row.percent >= 75 ? '#10b981' : row.percent >= 50 ? '#3b82f6' : '#f59e0b',
                                borderRadius: '3px',
                              }}
                            />
                          </div>
                        </td>
                        <td style={{ padding: '10px 8px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                            {outcome === 'promoted' && (
                              <span className="badge badge-present" style={{ fontSize: '0.72rem' }}>Promovido</span>
                            )}
                            {(outcome === 'graduated' || row.studentStatus === 'graduated') && (
                              <span className="badge badge-level" style={{ fontSize: '0.72rem', background: 'rgba(139, 92, 246, 0.14)', color: '#6d28d9' }}>
                                <Award size={11} /> Graduado
                              </span>
                            )}
                            {outcome === 'repeated' && (
                              <span className="badge badge-absent" style={{ fontSize: '0.72rem' }}>Reprobado (Repite)</span>
                            )}

                            {!isLastLevel ? (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                style={{ padding: '4px 9px', fontSize: '0.74rem' }}
                                onClick={() => handleEvaluateStudent(row.studentId, row.studentName, 'promote')}
                                title={`Promover a ${reportData.nextLevel.name}`}
                              >
                                <ArrowUpRight size={13} /> Promover
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                style={{ padding: '4px 9px', fontSize: '0.74rem', background: '#7c3aed', borderColor: '#6d28d9' }}
                                onClick={() => handleEvaluateStudent(row.studentId, row.studentName, 'graduate')}
                                title="Culminar toda la capacitación del discipulado"
                              >
                                <Award size={13} /> Culminar
                              </button>
                            )}

                            <button
                              type="button"
                              className="btn btn-danger-outline btn-sm"
                              style={{ padding: '4px 9px', fontSize: '0.74rem' }}
                              onClick={() => handleEvaluateStudent(row.studentId, row.studentName, 'repeat')}
                              title="Reprobar para volver a cursar este nivel en el siguiente periodo"
                            >
                              <RotateCcw size={12} /> Reprobar
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal Crear / Editar Periodo */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '620px' }}>
            <div className="modal-header">
              <h3 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CalendarRange size={20} color="#3b82f6" />
                {editingPeriod ? 'Editar Periodo de Clases' : 'Crear Nuevo Periodo'}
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
              <div className="modal-body" style={{ maxHeight: '72vh', overflowY: 'auto' }}>
                {formError && (
                  <div style={{
                    padding: '10px 12px',
                    marginBottom: '12px',
                    borderRadius: '8px',
                    background: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    color: '#ef4444',
                    fontSize: '0.84rem',
                    fontWeight: '600',
                  }}>
                    {formError}
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label">Nivel *</label>
                    <select
                      className="form-select"
                      required
                      value={formData.levelId}
                      onChange={(e) => setFormData({ ...formData, levelId: e.target.value })}
                    >
                      {levels.map((l) => (
                        <option key={l.id} value={l.id}>{l.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Identificador del Periodo *</label>
                    <input
                      type="text"
                      className="form-input"
                      required
                      placeholder="Ej. 2026 - Periodo 2"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label">Fecha Inicio</label>
                    <input
                      type="date"
                      className="form-input"
                      value={formData.startDate}
                      onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Fecha Fin</label>
                    <input
                      type="date"
                      className="form-input"
                      value={formData.endDate}
                      onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Cantidad de Clases *</label>
                    <input
                      type="number"
                      min="1"
                      max="104"
                      required
                      className="form-input"
                      value={formData.totalClasses}
                      onChange={(e) => setFormData({ ...formData, totalClasses: parseInt(e.target.value, 10) || 12 })}
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.88rem', fontWeight: '600' }}>
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                      style={{ width: '16px', height: '16px' }}
                    />
                    Marcar como Periodo Activo del Nivel (los nuevos fichajes se asociarán a este periodo)
                  </label>
                </div>

                {/* Profesores del Periodo */}
                <div className="form-group">
                  <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Profesores del Periodo</span>
                    <span style={{ fontSize: '0.78rem', color: '#059669' }}>{formData.teacherIds.length} seleccionado(s)</span>
                  </label>
                  <div style={{
                    maxHeight: '130px',
                    overflowY: 'auto',
                    border: '1px solid var(--border-card)',
                    borderRadius: '8px',
                    padding: '6px',
                    background: '#fff',
                  }}>
                    {teachers.map((t) => {
                      const checked = formData.teacherIds.includes(t.id);
                      return (
                        <div
                          key={t.id}
                          onClick={() => toggleTeacher(t.id)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '6px 8px',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            background: checked ? 'rgba(37, 99, 235, 0.08)' : 'transparent',
                          }}
                        >
                          <input type="checkbox" checked={checked} onChange={() => {}} />
                          <span style={{ fontSize: '0.85rem', fontWeight: checked ? '600' : '400' }}>{t.name}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Alumnos del Periodo */}
                <div className="form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', flexWrap: 'wrap', gap: '6px' }}>
                    <label className="form-label" style={{ margin: 0 }}>
                      Alumnos del Periodo ({formData.studentIds.length})
                    </label>
                    <button type="button" className="btn btn-outline btn-sm" onClick={handleLoadLevelStudents}>
                      Cargar inscritos actuales del nivel
                    </button>
                  </div>

                  <div style={{ position: 'relative', marginBottom: '6px' }}>
                    <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                      type="text"
                      className="form-input"
                      style={{ paddingLeft: '30px', fontSize: '0.84rem' }}
                      placeholder="Buscar alumno por nombre, documento o teléfono..."
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                    />
                  </div>

                  <div style={{
                    maxHeight: '160px',
                    overflowY: 'auto',
                    border: '1px solid var(--border-card)',
                    borderRadius: '8px',
                    padding: '6px',
                    background: '#fff',
                  }}>
                    {modalStudentsFiltered.map((s) => {
                      const checked = formData.studentIds.includes(s.id);
                      return (
                        <div
                          key={s.id}
                          onClick={() => toggleStudent(s.id)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '6px 8px',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            background: checked ? 'rgba(16, 185, 129, 0.08)' : 'transparent',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <input type="checkbox" checked={checked} onChange={() => {}} />
                            <span style={{ fontSize: '0.84rem', fontWeight: checked ? '600' : '400' }}>{s.name}</span>
                          </div>
                          {s.documentId && (
                            <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>#{s.documentId}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setIsModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  <Check size={16} /> {editingPeriod ? 'Guardar Cambios' : 'Crear Periodo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
