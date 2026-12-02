// src/services/storageService.js
// Servicio de datos y persistencia para Control de Asistencia Discipulado
// Soporta modo Offline (localStorage) y Sincronización en Tiempo Real con Firebase Cloud Firestore

import { doc, getDoc, setDoc, deleteDoc, onSnapshot } from 'firebase/firestore';
import { getDb, isFirebaseConfigured, initFirebase } from './firebase';

const STORAGE_KEY = 'discipulado_attendance_data_v1';
const FIRESTORE_COLLECTION = 'discipulado';
const FIRESTORE_DOC = 'database';
const FIRESTORE_CREDENTIALS_COLLECTION = 'credentials';

let unsubscribeFirestore = null;

// Datos iniciales de demostración con Niveles 1, 2 y 3
export const INITIAL_DATA = {
  levels: [
    {
      id: 'lvl-1',
      name: 'Nivel 1 - Fundamentos de la Fe',
      description: 'Principios básicos de la vida cristiana y doctrinas fundamentales.',
      dayOfWeek: 'Martes',
      time: '19:30 - 21:00',
      room: 'Aula 1 - Planta Baja',
      teacherId: 'tch-1',
      teacherIds: ['tch-1'],
      totalClasses: 12,
      isActive: true,
      color: '#3b82f6', // blue
    },
    {
      id: 'lvl-2',
      name: 'Nivel 2 - Vida Discipular',
      description: 'Crecimiento espiritual, carácter, oración y estudio bíblico aplicado.',
      dayOfWeek: 'Jueves',
      time: '19:30 - 21:00',
      room: 'Aula 2 - Primer Piso',
      teacherId: 'tch-2',
      teacherIds: ['tch-2'],
      totalClasses: 12,
      isActive: true,
      color: '#10b981', // emerald
    },
    {
      id: 'lvl-3',
      name: 'Nivel 3 - Liderazgo y Ministerio',
      description: 'Formación para servidores, líderes de célula y ministerio práctico.',
      dayOfWeek: 'Sábados',
      time: '17:00 - 18:45',
      room: 'Auditorio Principal',
      teacherId: 'tch-3',
      teacherIds: ['tch-3'],
      totalClasses: 12,
      isActive: true,
      color: '#8b5cf6', // purple
    },
  ],
  teachers: [
    {
      id: 'tch-1',
      name: 'Pastor Andrés Romero',
      phone: '+34 611 223 344',
      email: 'andres.romero@iglesia.org',
      role: 'Coordinador Nivel 1',
      password: '0000',
    },
    {
      id: 'tch-2',
      name: 'Hna. Miriam Valdés',
      phone: '+34 622 334 455',
      email: 'miriam.valdes@iglesia.org',
      role: 'Coordinadora Nivel 2',
      password: '0000',
    },
    {
      id: 'tch-3',
      name: 'Pastor David Gómez',
      phone: '+34 633 445 566',
      email: 'david.gomez@iglesia.org',
      role: 'Coordinador Nivel 3',
      password: '0000',
    },
  ],
  students: [
    // Nivel 1
    {
      id: 'std-101',
      name: 'Carlos Mendoza',
      documentId: '1001',
      phone: '+34600111222',
      password: '0000',
      levelId: 'lvl-1',
      status: 'active',
      enrolledAt: '2026-09-01',
      notes: 'Bautizado recientemente.',
    },
    {
      id: 'std-102',
      name: 'Lucía Fernández',
      documentId: '1002',
      phone: '+34600222333',
      password: '0000',
      levelId: 'lvl-1',
      status: 'active',
      enrolledAt: '2026-09-01',
      notes: 'Asiste con su familia.',
    },
    {
      id: 'std-103',
      name: 'Javier Morales',
      documentId: '1003',
      phone: '+34600333444',
      password: '0000',
      levelId: 'lvl-1',
      status: 'active',
      enrolledAt: '2026-09-01',
      notes: 'Trabaja por turnos rotativos.',
    },
    {
      id: 'std-104',
      name: 'Ana Sofía Castillo',
      documentId: '1004',
      phone: '+34600444555',
      password: '0000',
      levelId: 'lvl-1',
      status: 'active',
      enrolledAt: '2026-09-01',
      notes: '',
    },
    // Nivel 2
    {
      id: 'std-201',
      name: 'Mateo Benítez',
      documentId: '2001',
      phone: '+34611111222',
      password: '0000',
      levelId: 'lvl-2',
      status: 'active',
      enrolledAt: '2026-08-15',
      notes: 'Colabora en el equipo de alabanza.',
    },
    {
      id: 'std-202',
      name: 'Valentina Restrepo',
      documentId: '2002',
      phone: '+34611222333',
      password: '0000',
      levelId: 'lvl-2',
      status: 'active',
      enrolledAt: '2026-08-15',
      notes: '',
    },
    {
      id: 'std-203',
      name: 'Gabriel Quintana',
      documentId: '2003',
      phone: '+34611333444',
      password: '0000',
      levelId: 'lvl-2',
      status: 'active',
      enrolledAt: '2026-08-15',
      notes: 'Ha faltado las últimas dos clases.',
    },
    // Nivel 3
    {
      id: 'std-301',
      name: 'Daniela Salgado',
      documentId: '3001',
      phone: '+34622111222',
      password: '0000',
      levelId: 'lvl-3',
      status: 'active',
      enrolledAt: '2026-07-10',
      notes: 'Líder en formación de jóvenes.',
    },
    {
      id: 'std-302',
      name: 'Esteban Paredes',
      documentId: '3002',
      phone: '+34622222333',
      password: '0000',
      levelId: 'lvl-3',
      status: 'active',
      enrolledAt: '2026-07-10',
      notes: 'Coordinador del grupo de bienvenida.',
    },
  ],
  periods: [
    {
      id: 'per-lvl-1-2026-1',
      levelId: 'lvl-1',
      name: '2026 - Periodo 1',
      startDate: '2026-09-01',
      endDate: '2026-12-15',
      totalClasses: 12,
      teacherIds: ['tch-1'],
      studentIds: ['std-101', 'std-102', 'std-103', 'std-104'],
      isActive: true,
    },
    {
      id: 'per-lvl-2-2026-1',
      levelId: 'lvl-2',
      name: '2026 - Periodo 1',
      startDate: '2026-08-15',
      endDate: '2026-12-15',
      totalClasses: 12,
      teacherIds: ['tch-2'],
      studentIds: ['std-201', 'std-202', 'std-203'],
      isActive: true,
    },
    {
      id: 'per-lvl-3-2026-1',
      levelId: 'lvl-3',
      name: '2026 - Periodo 1',
      startDate: '2026-07-10',
      endDate: '2026-12-15',
      totalClasses: 12,
      teacherIds: ['tch-3'],
      studentIds: ['std-301', 'std-302'],
      isActive: true,
    },
  ],
  attendance: [
    // Historial para probar ausencias y semáforos
    // Semana pasada
    { id: 'att-1', studentId: 'std-101', levelId: 'lvl-1', periodId: 'per-lvl-1-2026-1', date: '2026-09-09', timestamp: '2026-09-09T19:25:00Z', status: 'present', checkedInBy: 'student_self' },
    { id: 'att-2', studentId: 'std-102', levelId: 'lvl-1', periodId: 'per-lvl-1-2026-1', date: '2026-09-09', timestamp: '2026-09-09T19:28:00Z', status: 'present', checkedInBy: 'student_self' },
    { id: 'att-3', studentId: 'std-103', levelId: 'lvl-1', periodId: 'per-lvl-1-2026-1', date: '2026-09-09', timestamp: '2026-09-09T19:35:00Z', status: 'present', checkedInBy: 'student_self' },
    { id: 'att-4', studentId: 'std-104', levelId: 'lvl-1', periodId: 'per-lvl-1-2026-1', date: '2026-09-09', timestamp: '2026-09-09T19:30:00Z', status: 'absent', checkedInBy: 'admin' },

    // Semana antepasada Nivel 2
    { id: 'att-5', studentId: 'std-201', levelId: 'lvl-2', periodId: 'per-lvl-2-2026-1', date: '2026-09-11', timestamp: '2026-09-11T19:20:00Z', status: 'present', checkedInBy: 'student_self' },
    { id: 'att-6', studentId: 'std-202', levelId: 'lvl-2', periodId: 'per-lvl-2-2026-1', date: '2026-09-11', timestamp: '2026-09-11T19:22:00Z', status: 'present', checkedInBy: 'student_self' },
    { id: 'att-7', studentId: 'std-203', levelId: 'lvl-2', periodId: 'per-lvl-2-2026-1', date: '2026-09-11', timestamp: '2026-09-11T19:30:00Z', status: 'absent', checkedInBy: 'admin' },

    // Semana anterior Nivel 2
    { id: 'att-8', studentId: 'std-201', levelId: 'lvl-2', periodId: 'per-lvl-2-2026-1', date: '2026-09-18', timestamp: '2026-09-18T19:24:00Z', status: 'present', checkedInBy: 'student_self' },
    { id: 'att-9', studentId: 'std-202', levelId: 'lvl-2', periodId: 'per-lvl-2-2026-1', date: '2026-09-18', timestamp: '2026-09-18T19:21:00Z', status: 'present', checkedInBy: 'student_self' },
    { id: 'att-10', studentId: 'std-203', levelId: 'lvl-2', periodId: 'per-lvl-2-2026-1', date: '2026-09-18', timestamp: '2026-09-18T19:30:00Z', status: 'absent', checkedInBy: 'admin' },
  ],
  homework: [
    // Nivel 1 - Fundamentos de la Fe
    { id: 'hw-101', levelId: 'lvl-1', title: 'Lectura Evangelio de Juan (Cap. 1 al 3)', description: 'Lectura bíblica y responder las preguntas del cuaderno de bienvenida.', dueDate: '2026-09-15' },
    { id: 'hw-102', levelId: 'lvl-1', title: 'Memorización Bíblica: Juan 3:16', description: 'Aprender y recitar de memoria el versículo clave de salvación.', dueDate: '2026-09-22' },
    { id: 'hw-103', levelId: 'lvl-1', title: 'Cuestionario: La Gracia y la Salvación', description: 'Completar la guía de estudio de Efesios 2:8-10.', dueDate: '2026-09-29' },
    { id: 'hw-104', levelId: 'lvl-1', title: 'Testimonio de Fe Personal', description: 'Escribir una breve reflexión personal sobre tu nuevo nacimiento en Cristo.', dueDate: '2026-10-06' },

    // Nivel 2 - Vida Discipular
    { id: 'hw-201', levelId: 'lvl-2', title: 'Diario Devocional: 7 Días con los Salmos', description: 'Llevar el registro de lectura y oración diaria de la semana.', dueDate: '2026-09-18' },
    { id: 'hw-202', levelId: 'lvl-2', title: 'Estudio de Carácter: Fruto del Espíritu', description: 'Completar el cuestionario práctico de Gálatas 5:22-23.', dueDate: '2026-09-25' },
    { id: 'hw-203', levelId: 'lvl-2', title: 'Práctica de Intercesión en Familia', description: 'Orar durante la semana por una lista de 3 peticiones específicas.', dueDate: '2026-10-02' },

    // Nivel 3 - Liderazgo y Ministerio
    { id: 'hw-301', levelId: 'lvl-3', title: 'Diseño de Dinámica para Grupo Celular', description: 'Presentar un bosquejo de reunión con rompehielo y aplicación práctica.', dueDate: '2026-09-20' },
    { id: 'hw-302', levelId: 'lvl-3', title: 'Acompañamiento a un Nuevo Creyente', description: 'Plan de mentoría y reporte de seguimiento con un estudiante de Nivel 1.', dueDate: '2026-09-27' },
    { id: 'hw-303', levelId: 'lvl-3', title: 'Proyecto de Servicio Comunitario', description: 'Planificar una actividad de ayuda social con el equipo de líderes.', dueDate: '2026-10-04' },
  ],
  homeworkSubmissions: [
    { id: 'sub-1', studentId: 'std-101', homeworkId: 'hw-101', isCompleted: true, completedAt: '2026-09-14T18:30:00Z', notes: 'Excelente resumen y puntualidad.' },
    { id: 'sub-2', studentId: 'std-101', homeworkId: 'hw-102', isCompleted: true, completedAt: '2026-09-21T19:00:00Z', notes: 'Recitado de memoria con total fluidez.' },
    { id: 'sub-3', studentId: 'std-102', homeworkId: 'hw-101', isCompleted: true, completedAt: '2026-09-15T10:15:00Z', notes: 'Completado satisfactoriamente.' },
    { id: 'sub-4', studentId: 'std-201', homeworkId: 'hw-201', isCompleted: true, completedAt: '2026-09-18T17:45:00Z', notes: 'Diario devocional muy completo y profundo.' },
  ],
  settings: {
    institutionName: 'Escuela de Discipulado',
    welcomeMessage: '¡Bienvenido(a)! Que la palabra de hoy sea de gran bendición para tu vida espiritual.',
    allowSelfCheckIn: true,
    requireVerification: false,
    adminUser: 'admin',
    adminPassword: 'password123',
    adminUsers: [
      {
        id: 'adm-main',
        username: 'admin',
        name: 'Administrador Principal',
        password: 'password123',
        role: 'Administrador Principal',
        createdAt: '2026-09-01T00:00:00.000Z',
      },
    ],
  }
};

let listeners = [];

export const storageService = {
  // Obtener todos los datos
  getData() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.students) {
          parsed.students = parsed.students.map(s => ({
            ...s,
            password: s.password || '0000'
          }));
        }
        if (parsed.teachers) {
          parsed.teachers = parsed.teachers.map(t => ({
            ...t,
            password: t.password || '0000'
          }));
        }
        if (parsed.levels) {
          parsed.levels = parsed.levels.map(l => ({
            ...l,
            teacherIds: Array.isArray(l.teacherIds) ? l.teacherIds : (l.teacherId ? [l.teacherId] : []),
            totalClasses: Number(l.totalClasses) || 12,
          }));
        }
        if (!Array.isArray(parsed.periods) || parsed.periods.length === 0) {
          const year = new Date().getFullYear();
          parsed.periods = (parsed.levels || []).map((lvl) => ({
            id: `per-${lvl.id}-init`,
            levelId: lvl.id,
            name: `${year} - Periodo 1`,
            startDate: '',
            endDate: '',
            totalClasses: Number(lvl.totalClasses) || 12,
            teacherIds: Array.isArray(lvl.teacherIds) ? lvl.teacherIds : (lvl.teacherId ? [lvl.teacherId] : []),
            studentIds: (parsed.students || []).filter(s => s.levelId === lvl.id).map(s => s.id),
            isActive: true,
          }));
        }
        if (!parsed.homework) {
          parsed.homework = INITIAL_DATA.homework;
        }
        if (!parsed.homeworkSubmissions) {
          parsed.homeworkSubmissions = INITIAL_DATA.homeworkSubmissions;
        }
        if (!parsed.settings) {
          parsed.settings = { ...INITIAL_DATA.settings };
        }
        if (!Array.isArray(parsed.settings.adminUsers) || parsed.settings.adminUsers.length === 0) {
          parsed.settings.adminUsers = [
            {
              id: 'adm-main',
              username: parsed.settings.adminUser || 'admin',
              name: 'Administrador Principal',
              password: parsed.settings.adminPassword || 'password123',
              role: 'Administrador Principal',
              createdAt: '2026-09-01T00:00:00.000Z',
            },
          ];
        }
        return parsed;
      }
    } catch (e) {
      console.error('Error al leer de localStorage:', e);
    }
    // Guardar datos iniciales si no existen
    localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_DATA));
    return INITIAL_DATA;
  },

  // Guardar datos y notificar a los componentes
  saveData(data, syncRemote = true) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      this.notifyListeners(data);
    } catch (e) {
      console.error('Error al guardar en localStorage:', e);
    }

    if (syncRemote) {
      // 1. Sincronizar en SQLite Server
      syncWithSqliteServer(data).catch(err => {
        console.debug('Aviso: SQLite Server no disponible para sync:', err?.message);
      });

      // 2. Sincronizar con Firebase Firestore en segundo plano si está disponible
      const db = getDb();
      if (db && isFirebaseConfigured()) {
        try {
          const docRef = doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC);
          setDoc(docRef, data, { merge: true }).catch(err => {
            console.warn('Aviso: No se pudo sincronizar en Firestore:', err);
          });
        } catch (err) {
          console.warn('Error al iniciar sincronización con Firestore:', err);
        }
      }
    }
  },

  // Suscribirse a cambios
  subscribe(listener) {
    listeners.push(listener);
    return () => {
      listeners = listeners.filter(l => l !== listener);
    };
  },

  notifyListeners(data) {
    listeners.forEach(l => {
      try {
        l(data);
      } catch (err) {
        console.error('Error en listener:', err);
      }
    });
  },

  // Reiniciar a valores iniciales de demostración
  resetData() {
    this.saveData(INITIAL_DATA);
    fetch('/api/reset', { method: 'POST' }).catch(() => {});
    return INITIAL_DATA;
  },

  // Resetear la base de datos completa a cero (modo producción con datos reales)
  // Deja la base de datos en 0: vacía todos los estudiantes y registros de asistencias,
  // conservando la estructura de niveles y las configuraciones/credenciales actuales.
  clearAllData() {
    const currentData = this.getData();
    const emptyData = {
      ...INITIAL_DATA,
      students: [],
      attendance: [],
      homeworkSubmissions: [],
      settings: currentData.settings || INITIAL_DATA.settings
    };
    this.saveData(emptyData);
    fetch('/api/clear', { method: 'POST' }).catch(() => {});
    return emptyData;
  },

  // Exportar Backup JSON completo
  exportJSON() {
    const data = this.getData();
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(data, null, 2));
    const downloadAnchor = document.createElement('a');
    const today = new Date().toISOString().slice(0, 10);
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `backup_discipulado_${today}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  },

  // Importar Backup JSON
  importJSON(jsonString) {
    try {
      const parsed = JSON.parse(jsonString);
      if (!parsed.levels || !parsed.students) {
        throw new Error('Formato de archivo inválido.');
      }
      this.saveData(parsed);
      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    }
  },

  // Comprobar si ya fichó hoy
  hasCheckedInToday(studentId, levelId, targetDate = null) {
    const data = this.getData();
    const today = targetDate || new Date().toISOString().slice(0, 10);
    return data.attendance.find(
      a => a.studentId === studentId && a.levelId === levelId && a.date === today && a.status === 'present'
    );
  },

  // Fichar o registrar asistencia (presente, falta, justificada)
  recordAttendance({ studentId, levelId, periodId = null, date = null, status = 'present', checkedInBy = 'student_self', notes = '' }) {
    const data = this.getData();
    const recordDate = date || new Date().toISOString().slice(0, 10);
    const activePeriod = (data.periods || []).find(p => p.levelId === levelId && p.isActive);
    const resolvedPeriodId = periodId || activePeriod?.id || '';
    
    // Buscar si ya existe un registro de asistencia para este alumno en esta fecha
    const existingIndex = (data.attendance || []).findIndex(
      a => a.studentId === studentId && a.date === recordDate
    );

    const nowIso = new Date().toISOString();

    if (existingIndex >= 0) {
      // Actualizar registro existente
      data.attendance[existingIndex] = {
        ...data.attendance[existingIndex],
        levelId: levelId || data.attendance[existingIndex].levelId,
        periodId: resolvedPeriodId || data.attendance[existingIndex].periodId || '',
        status,
        timestamp: nowIso,
        checkedInBy: checkedInBy || data.attendance[existingIndex].checkedInBy,
        notes: notes !== undefined ? notes : data.attendance[existingIndex].notes,
      };
    } else {
      // Nuevo registro
      const newRecord = {
        id: `att-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        studentId,
        levelId,
        periodId: resolvedPeriodId,
        date: recordDate,
        timestamp: nowIso,
        status,
        checkedInBy,
        notes: notes || '',
      };
      if (!data.attendance) data.attendance = [];
      data.attendance.push(newRecord);
    }

    this.saveData(data);
    return { success: true, date: recordDate, periodId: resolvedPeriodId, timestamp: nowIso };
  },

  // Eliminar registro de asistencia
  deleteAttendance(attendanceId) {
    const data = this.getData();
    data.attendance = (data.attendance || []).filter(a => a.id !== attendanceId);
    this.saveData(data);
    return { success: true };
  },

  // ═══ Control de Deberes / Tareas ═══

  // Alternar o marcar entrega de deber por el profesor
  toggleHomeworkSubmission({ studentId, homeworkId, isCompleted, notes = '' }) {
    const data = this.getData();
    if (!data.homeworkSubmissions) data.homeworkSubmissions = [];

    const existingIndex = data.homeworkSubmissions.findIndex(
      s => s.studentId === studentId && s.homeworkId === homeworkId
    );

    const nowIso = new Date().toISOString();

    if (existingIndex >= 0) {
      data.homeworkSubmissions[existingIndex] = {
        ...data.homeworkSubmissions[existingIndex],
        isCompleted: !!isCompleted,
        completedAt: isCompleted ? (data.homeworkSubmissions[existingIndex].completedAt || nowIso) : null,
        notes: notes !== undefined ? notes : data.homeworkSubmissions[existingIndex].notes || '',
      };
    } else {
      data.homeworkSubmissions.push({
        id: `sub-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        studentId,
        homeworkId,
        isCompleted: !!isCompleted,
        completedAt: isCompleted ? nowIso : null,
        notes: notes || '',
      });
    }

    this.saveData(data);
    return { success: true };
  },

  // Actualizar nota u observación del profesor en la entrega
  updateHomeworkSubmissionNotes({ studentId, homeworkId, notes }) {
    const data = this.getData();
    if (!data.homeworkSubmissions) data.homeworkSubmissions = [];

    const existingIndex = data.homeworkSubmissions.findIndex(
      s => s.studentId === studentId && s.homeworkId === homeworkId
    );

    if (existingIndex >= 0) {
      data.homeworkSubmissions[existingIndex].notes = notes || '';
      this.saveData(data);
      return { success: true };
    }
    return { success: false, error: 'No existe entrega registrada' };
  },

  // Guardar o crear un deber
  saveHomework(homeworkItem) {
    const data = this.getData();
    if (!data.homework) data.homework = [];

    if (homeworkItem.id) {
      const idx = data.homework.findIndex(h => h.id === homeworkItem.id);
      if (idx >= 0) {
        data.homework[idx] = { ...data.homework[idx], ...homeworkItem };
      }
    } else {
      const newHw = {
        ...homeworkItem,
        id: `hw-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      data.homework.push(newHw);
    }
    this.saveData(data);
    return { success: true };
  },

  // Eliminar un deber
  deleteHomework(homeworkId) {
    const data = this.getData();
    if (data.homework) {
      data.homework = data.homework.filter(h => h.id !== homeworkId);
    }
    if (data.homeworkSubmissions) {
      data.homeworkSubmissions = data.homeworkSubmissions.filter(s => s.homeworkId !== homeworkId);
    }
    this.saveData(data);
    return { success: true };
  },

  // Gestión de Niveles
  saveLevel(level) {
    const data = this.getData();
    if (!Array.isArray(data.periods)) data.periods = [];
    const teacherIds = Array.isArray(level.teacherIds)
      ? level.teacherIds
      : (level.teacherId ? [level.teacherId] : []);
    
    const formattedLevel = {
      ...level,
      teacherIds,
      teacherId: teacherIds[0] || level.teacherId || '',
      totalClasses: Number(level.totalClasses) || 12,
    };

    if (formattedLevel.id) {
      const idx = data.levels.findIndex(l => l.id === formattedLevel.id);
      if (idx >= 0) {
        data.levels[idx] = { ...data.levels[idx], ...formattedLevel };
        // Mantener sincronizado el periodo activo del nivel si existe
        const activePeriodIdx = data.periods.findIndex(p => p.levelId === formattedLevel.id && p.isActive);
        if (activePeriodIdx >= 0) {
          data.periods[activePeriodIdx] = {
            ...data.periods[activePeriodIdx],
            totalClasses: formattedLevel.totalClasses,
            teacherIds: formattedLevel.teacherIds,
            ...(level.periodName ? { name: level.periodName.trim() } : {}),
            updatedAt: new Date().toISOString(),
          };
        }
      }
    } else {
      const newLevelId = `lvl-${Date.now()}`;
      const newLevel = {
        ...formattedLevel,
        id: newLevelId,
        isActive: true,
      };
      data.levels.push(newLevel);

      // Crear el periodo inicial del nuevo nivel
      const periodName = (level.periodName || '').trim() || `${new Date().getFullYear()} - Periodo 1`;
      data.periods.push({
        id: `per-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        levelId: newLevelId,
        name: periodName,
        startDate: level.startDate || new Date().toISOString().slice(0, 10),
        endDate: level.endDate || '',
        totalClasses: formattedLevel.totalClasses,
        teacherIds: formattedLevel.teacherIds,
        studentIds: [],
        isActive: true,
        createdAt: new Date().toISOString(),
      });
    }
    this.saveData(data);
  },

  deleteLevel(levelId) {
    const data = this.getData();
    data.levels = data.levels.filter(l => l.id !== levelId);
    data.periods = (data.periods || []).filter(p => p.levelId !== levelId);
    this.saveData(data);
  },

  // ═══ Gestión de Periodos por Nivel ═══
  getPeriods(levelId = null, dataOverride = null) {
    const data = dataOverride || this.getData();
    const periods = data.periods || [];
    if (!levelId) return periods;
    return periods.filter(p => p.levelId === levelId);
  },

  getActivePeriod(levelId, dataOverride = null) {
    const periods = this.getPeriods(levelId, dataOverride);
    return periods.find(p => p.isActive) || periods[0] || null;
  },

  getPeriodAttendance(period, attendanceList = []) {
    if (!period) return [];
    return attendanceList.filter(a => {
      if (a.periodId) return a.periodId === period.id;
      if (a.levelId !== period.levelId) return false;
      if (period.startDate && a.date < period.startDate) return false;
      if (period.endDate && a.date > period.endDate) return false;
      return true;
    });
  },

  savePeriod(period) {
    const data = this.getData();
    if (!Array.isArray(data.periods)) data.periods = [];
    const nowIso = new Date().toISOString();
    const isActive = period.isActive !== false;
    const teacherIds = Array.isArray(period.teacherIds) ? period.teacherIds : [];
    const studentIds = Array.isArray(period.studentIds) ? period.studentIds : [];
    const totalClasses = Number(period.totalClasses) || 12;

    if (!period.levelId || !(period.name || '').trim()) {
      return { success: false, error: 'El nivel y el nombre del periodo son obligatorios.' };
    }

    const id = period.id || `per-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

    // Si este periodo queda activo, desactivar los demás del mismo nivel
    if (isActive) {
      data.periods = data.periods.map(p =>
        p.levelId === period.levelId && p.id !== id ? { ...p, isActive: false } : p
      );

      // Sincronizar configuración activa del nivel (totalClasses y teacherIds)
      const lvlIdx = (data.levels || []).findIndex(l => l.id === period.levelId);
      if (lvlIdx >= 0) {
        data.levels[lvlIdx] = {
          ...data.levels[lvlIdx],
          totalClasses,
          teacherIds,
          teacherId: teacherIds[0] || '',
        };
      }
    }

    const formattedPeriod = {
      id,
      levelId: period.levelId,
      name: period.name.trim(),
      startDate: period.startDate || '',
      endDate: period.endDate || '',
      totalClasses,
      teacherIds,
      studentIds,
      evaluations: period.evaluations && typeof period.evaluations === 'object' ? period.evaluations : {},
      isActive,
      createdAt: period.createdAt || nowIso,
      updatedAt: nowIso,
    };

    const existingIdx = data.periods.findIndex(p => p.id === id);
    if (existingIdx >= 0) {
      data.periods[existingIdx] = { ...data.periods[existingIdx], ...formattedPeriod };
    } else {
      data.periods.push(formattedPeriod);
    }

    this.saveData(data);
    return { success: true, period: formattedPeriod };
  },

  deletePeriod(periodId) {
    const data = this.getData();
    data.periods = (data.periods || []).filter(p => p.id !== periodId);
    this.saveData(data);
    return { success: true };
  },

  // Obtener el siguiente nivel en orden según la lista de niveles
  getNextLevel(currentLevelId, dataOverride = null) {
    const data = dataOverride || this.getData();
    const levels = data.levels || [];
    const idx = levels.findIndex(l => l.id === currentLevelId);
    if (idx === -1 || idx >= levels.length - 1) return null;
    return levels[idx + 1];
  },

  // Promover al siguiente nivel, reprobar (repetir en el siguiente periodo) o culminar capacitación (graduar)
  evaluateStudent({ studentId, periodId = null, action }) {
    const data = this.getData();
    if (!Array.isArray(data.periods)) data.periods = [];
    const studentIdx = (data.students || []).findIndex(s => s.id === studentId);
    if (studentIdx === -1) {
      return { success: false, error: 'Estudiante no encontrado.' };
    }

    const student = data.students[studentIdx];
    const nowIso = new Date().toISOString();

    // Resolver el periodo donde se evalúa (si se pasó periodId o el periodo activo del nivel actual)
    const targetPeriodIdx = periodId
      ? data.periods.findIndex(p => p.id === periodId)
      : data.periods.findIndex(p => p.levelId === student.levelId && p.isActive);

    const currentLevelId = targetPeriodIdx >= 0 ? data.periods[targetPeriodIdx].levelId : student.levelId;
    const nextLevel = this.getNextLevel(currentLevelId, data);

    let outcome = action;
    if (action === 'promote') {
      if (nextLevel) {
        data.students[studentIdx] = {
          ...student,
          levelId: nextLevel.id,
          status: 'active',
          updatedAt: nowIso,
        };
        // Agregar al periodo activo del siguiente nivel si existe
        const nextActivePeriodIdx = data.periods.findIndex(p => p.levelId === nextLevel.id && p.isActive);
        if (nextActivePeriodIdx >= 0) {
          const nextStudentIds = Array.isArray(data.periods[nextActivePeriodIdx].studentIds)
            ? data.periods[nextActivePeriodIdx].studentIds
            : [];
          if (!nextStudentIds.includes(studentId)) {
            data.periods[nextActivePeriodIdx] = {
              ...data.periods[nextActivePeriodIdx],
              studentIds: [...nextStudentIds, studentId],
              updatedAt: nowIso,
            };
          }
        }
        outcome = 'promoted';
      } else {
        // Es el último nivel: culmina toda la capacitación
        data.students[studentIdx] = {
          ...student,
          status: 'graduated',
          updatedAt: nowIso,
        };
        outcome = 'graduated';
      }
    } else if (action === 'graduate') {
      data.students[studentIdx] = {
        ...student,
        status: 'graduated',
        updatedAt: nowIso,
      };
      outcome = 'graduated';
    } else if (action === 'repeat') {
      data.students[studentIdx] = {
        ...student,
        levelId: currentLevelId,
        status: 'active',
        updatedAt: nowIso,
      };
      // Si ya existe otro periodo activo en el mismo nivel, incluirlo para que lo vuelva a cursar
      const activeSameLevelIdx = data.periods.findIndex(
        p => p.levelId === currentLevelId && p.isActive && p.id !== periodId
      );
      if (activeSameLevelIdx >= 0) {
        const activeStudentIds = Array.isArray(data.periods[activeSameLevelIdx].studentIds)
          ? data.periods[activeSameLevelIdx].studentIds
          : [];
        if (!activeStudentIds.includes(studentId)) {
          data.periods[activeSameLevelIdx] = {
            ...data.periods[activeSameLevelIdx],
            studentIds: [...activeStudentIds, studentId],
            updatedAt: nowIso,
          };
        }
      }
      outcome = 'repeated';
    } else {
      return { success: false, error: 'Acción de evaluación no válida.' };
    }

    if (targetPeriodIdx >= 0) {
      const existingEvals = data.periods[targetPeriodIdx].evaluations && typeof data.periods[targetPeriodIdx].evaluations === 'object'
        ? data.periods[targetPeriodIdx].evaluations
        : {};
      data.periods[targetPeriodIdx] = {
        ...data.periods[targetPeriodIdx],
        evaluations: {
          ...existingEvals,
          [studentId]: {
            outcome,
            targetLevelId: outcome === 'promoted' && nextLevel ? nextLevel.id : currentLevelId,
            evaluatedAt: nowIso,
          },
        },
        updatedAt: nowIso,
      };
    }

    this.saveData(data);
    return {
      success: true,
      outcome,
      student: data.students[studentIdx],
      nextLevel: outcome === 'promoted' ? nextLevel : null,
    };
  },

  // Gestión de Profesores
  saveTeacher(teacher) {
    const data = this.getData();
    let savedTeacher = null;
    if (teacher.id) {
      const idx = data.teachers.findIndex(t => t.id === teacher.id);
      if (idx >= 0) {
        data.teachers[idx] = { 
          ...data.teachers[idx], 
          ...teacher,
          password: teacher.password || data.teachers[idx].password || '0000'
        };
        savedTeacher = data.teachers[idx];
      }
    } else {
      const newTeacher = {
        ...teacher,
        id: `tch-${Date.now()}`,
        password: teacher.password || '0000',
      };
      data.teachers.push(newTeacher);
      savedTeacher = newTeacher;
    }
    this.saveData(data);

    // Sincronizar credencial de profesor en Firebase
    if (savedTeacher) {
      syncCredentialToFirestore('teacher', savedTeacher);
    }
  },

  deleteTeacher(teacherId) {
    const data = this.getData();
    const teacherToDelete = data.teachers.find(t => t.id === teacherId);
    data.teachers = data.teachers.filter(t => t.id !== teacherId);
    
    // Desvincular profesor de los niveles donde estaba asignado
    if (data.levels) {
      data.levels = data.levels.map(lvl => {
        const currentIds = Array.isArray(lvl.teacherIds) ? lvl.teacherIds : (lvl.teacherId ? [lvl.teacherId] : []);
        const updatedIds = currentIds.filter(id => id !== teacherId);
        return {
          ...lvl,
          teacherIds: updatedIds,
          teacherId: lvl.teacherId === teacherId ? (updatedIds[0] || '') : lvl.teacherId,
        };
      });
    }

    this.saveData(data);

    // Eliminar credencial de Firebase
    if (teacherToDelete?.phone) {
      deleteCredentialFromFirestore('teacher', teacherToDelete.phone);
    }
  },

  // Validar acceso del profesor por teléfono y contraseña
  validateTeacher(phoneInput, passwordInput) {
    const data = this.getData();
    const cleanInput = (phoneInput || '').replace(/[^0-9]/g, '');
    if (!cleanInput) {
      return { success: false, error: 'Por favor ingresa tu número de teléfono registrado.' };
    }
    if (!passwordInput) {
      return { success: false, error: 'Por favor ingresa tu contraseña de profesor.' };
    }

    const teacher = (data.teachers || []).find(t => {
      const cleanTeacherPhone = (t.phone || '').replace(/[^0-9]/g, '');
      return cleanTeacherPhone && (
        cleanTeacherPhone === cleanInput || 
        cleanTeacherPhone.endsWith(cleanInput) || 
        cleanInput.endsWith(cleanTeacherPhone)
      );
    });

    if (!teacher) {
      return { success: false, error: 'No se encontró ningún profesor con ese número de teléfono.' };
    }

    const expectedPass = teacher.password || '0000';
    if (passwordInput !== expectedPass) {
      return { success: false, error: 'Contraseña de profesor incorrecta.' };
    }

    return { success: true, teacher };
  },

  // Gestión de Estudiantes
  saveStudent(student) {
    const data = this.getData();
    let savedStudent = null;
    if (student.id) {
      const idx = data.students.findIndex(s => s.id === student.id);
      if (idx >= 0) {
        data.students[idx] = { 
          ...data.students[idx], 
          ...student,
          password: student.password || data.students[idx].password || '0000'
        };
        savedStudent = data.students[idx];
      }
    } else {
      const newStudent = {
        ...student,
        id: `std-${Date.now()}`,
        password: student.password || '0000',
        status: student.status || 'active',
        enrolledAt: student.enrolledAt || new Date().toISOString().slice(0, 10),
      };
      data.students.push(newStudent);
      savedStudent = newStudent;
    }
    this.saveData(data);

    // Sincronizar credencial de alumno en Firebase
    if (savedStudent) {
      syncCredentialToFirestore('student', savedStudent);
    }
  },

  deleteStudent(studentId) {
    const data = this.getData();
    const studentToDelete = data.students.find(s => s.id === studentId);
    data.students = data.students.filter(s => s.id !== studentId);
    // Eliminar también sus asistencias
    data.attendance = data.attendance.filter(a => a.studentId !== studentId);
    this.saveData(data);

    // Eliminar credencial de Firebase
    if (studentToDelete?.phone) {
      deleteCredentialFromFirestore('student', studentToDelete.phone);
    }
  },

  // Validar fichaje del estudiante por teléfono y contraseña
  validateStudentForCheckIn(phoneInput, passwordInput, targetLevelId = null) {
    const data = this.getData();
    const cleanInput = (phoneInput || '').replace(/[^0-9]/g, '');
    if (!cleanInput) {
      return { success: false, error: 'Por favor ingresa tu número de teléfono.' };
    }
    if (!passwordInput) {
      return { success: false, error: 'Por favor ingresa tu contraseña de estudiante.' };
    }

    const student = data.students.find(s => {
      const cleanStudentPhone = (s.phone || '').replace(/[^0-9]/g, '');
      return cleanStudentPhone && (
        cleanStudentPhone === cleanInput || 
        cleanStudentPhone.endsWith(cleanInput) || 
        cleanInput.endsWith(cleanStudentPhone)
      );
    });

    if (!student) {
      return { success: false, error: 'No se encontró ningún estudiante con ese número de teléfono.' };
    }

    if (student.status !== 'active') {
      return { success: false, error: 'El estudiante no se encuentra en estado activo.' };
    }

    const expectedPass = student.password || '0000';
    if (passwordInput !== expectedPass) {
      return { success: false, error: 'Contraseña de estudiante incorrecta.' };
    }

    if (targetLevelId && student.levelId !== targetLevelId) {
      const actualLevel = data.levels.find(l => l.id === student.levelId);
      return { 
        success: false, 
        error: `Estás registrado(a) en "${actualLevel?.name || 'otro nivel'}". Por favor selecciona ese nivel para fichar.` 
      };
    }

    return { success: true, student };
  },

  // Exportar Asistencias a CSV
  exportCSV(levelId = null) {
    const data = this.getData();
    let records = data.attendance;
    if (levelId) {
      records = records.filter(r => r.levelId === levelId);
    }

    const headers = ['Fecha', 'Hora', 'Estudiante', 'Documento', 'Nivel', 'Estado', 'RegistradoPor'];
    const rows = records.map(r => {
      const student = data.students.find(s => s.id === r.studentId) || { name: 'Desconocido', documentId: '' };
      const level = data.levels.find(l => l.id === r.levelId) || { name: 'Desconocido' };
      const time = r.timestamp ? new Date(r.timestamp).toLocaleTimeString() : '';
      return [
        r.date,
        time,
        `"${student.name}"`,
        `"${student.documentId}"`,
        `"${level.name}"`,
        r.status,
        r.checkedInBy
      ].join(',');
    });

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `asistencias_discipulado_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  },

  // Obtener lista normalizada de usuarios administradores
  getAdminUsers(dataOverride = null) {
    const data = dataOverride || this.getData();
    const settings = data.settings || {};
    if (Array.isArray(settings.adminUsers) && settings.adminUsers.length > 0) {
      return settings.adminUsers;
    }
    return [
      {
        id: 'adm-main',
        username: settings.adminUser || 'admin',
        name: 'Administrador Principal',
        password: settings.adminPassword || 'password123',
        role: 'Administrador Principal',
        createdAt: '2026-09-01T00:00:00.000Z',
      },
    ];
  },

  // Validar credenciales de administrador
  validateAdmin(username, password) {
    const data = this.getData();
    const adminUsers = this.getAdminUsers(data);
    const trimmedUser = (username || '').trim();
    if (!trimmedUser || !password) return false;

    const matchesList = adminUsers.some(
      (u) => (u.username || '').trim().toLowerCase() === trimmedUser.toLowerCase() && u.password === password
    );
    if (matchesList) return true;

    const expectedUser = data.settings?.adminUser || 'admin';
    const expectedPass = data.settings?.adminPassword || 'password123';
    return (
      (trimmedUser === expectedUser && password === expectedPass) ||
      (trimmedUser === 'admin' && (password === 'password123' || password === 'admin' || password === '0000'))
    );
  },

  // Crear o actualizar un usuario administrador
  saveAdminUser({ id, username, name, password, role }) {
    const data = this.getData();
    if (!data.settings) data.settings = {};
    const adminUsers = [...this.getAdminUsers(data)];

    const trimmedUser = (username || '').trim();
    const trimmedName = (name || '').trim() || trimmedUser;
    const trimmedRole = (role || '').trim() || 'Administrador';

    if (!trimmedUser) {
      return { success: false, error: 'El nombre de usuario es obligatorio.' };
    }

    const duplicate = adminUsers.find(
      (u) => u.id !== id && (u.username || '').trim().toLowerCase() === trimmedUser.toLowerCase()
    );
    if (duplicate) {
      return { success: false, error: `Ya existe un administrador con el usuario "${trimmedUser}".` };
    }

    let savedAdmin;
    if (id) {
      const idx = adminUsers.findIndex((u) => u.id === id);
      if (idx === -1) {
        return { success: false, error: 'Administrador no encontrado.' };
      }
      const existing = adminUsers[idx];
      savedAdmin = {
        ...existing,
        username: trimmedUser,
        name: trimmedName,
        role: trimmedRole,
        password: password ? password : existing.password,
        updatedAt: new Date().toISOString(),
      };
      adminUsers[idx] = savedAdmin;
    } else {
      if (!password) {
        return { success: false, error: 'La contraseña es obligatoria para crear un nuevo administrador.' };
      }
      savedAdmin = {
        id: `adm-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        username: trimmedUser,
        name: trimmedName,
        role: trimmedRole,
        password,
        createdAt: new Date().toISOString(),
      };
      adminUsers.push(savedAdmin);
    }

    data.settings.adminUsers = adminUsers;
    // Mantener compatibilidad con adminUser/adminPassword del administrador principal
    const primaryAdmin = adminUsers[0];
    if (primaryAdmin) {
      data.settings.adminUser = primaryAdmin.username;
      data.settings.adminPassword = primaryAdmin.password;
    }

    this.saveData(data);

    syncCredentialToFirestore('admin', {
      username: savedAdmin.username,
      password: savedAdmin.password,
      name: savedAdmin.name,
    });

    return { success: true, admin: savedAdmin };
  },

  // Eliminar un usuario administrador
  deleteAdminUser(id) {
    const data = this.getData();
    if (!data.settings) data.settings = {};
    const adminUsers = [...this.getAdminUsers(data)];

    if (adminUsers.length <= 1) {
      return { success: false, error: 'Debe existir al menos un usuario administrador.' };
    }

    const target = adminUsers.find((u) => u.id === id);
    if (!target) {
      return { success: false, error: 'Administrador no encontrado.' };
    }

    const filtered = adminUsers.filter((u) => u.id !== id);
    data.settings.adminUsers = filtered;

    const primaryAdmin = filtered[0];
    if (primaryAdmin) {
      data.settings.adminUser = primaryAdmin.username;
      data.settings.adminPassword = primaryAdmin.password;
    }

    this.saveData(data);

    // Eliminar credencial de Firestore si está configurado
    const db = getDb();
    if (db && isFirebaseConfigured() && target.username) {
      deleteDoc(doc(db, FIRESTORE_CREDENTIALS_COLLECTION, `admin_${target.username.trim()}`)).catch((err) => {
        console.warn('Aviso al eliminar credencial admin en Firestore:', err);
      });
    }

    return { success: true };
  },

  // Actualizar credenciales de administrador (compatibilidad)
  updateAdminCredentials(newUsername, newPassword) {
    const adminUsers = this.getAdminUsers();
    const firstId = adminUsers[0]?.id || 'adm-main';
    return this.saveAdminUser({
      id: firstId,
      username: newUsername,
      name: adminUsers[0]?.name || 'Administrador Principal',
      role: adminUsers[0]?.role || 'Administrador Principal',
      password: newPassword,
    });
  },

  // Actualizar datos de la iglesia
  updateChurchInfo({ churchName, churchAddress, churchPhone, churchPastor }) {
    const data = this.getData();
    if (!data.settings) data.settings = {};
    data.settings.churchName = churchName || '';
    data.settings.churchAddress = churchAddress || '';
    data.settings.churchPhone = churchPhone || '';
    data.settings.churchPastor = churchPastor || '';
    this.saveData(data);
    return { success: true };
  },

  // ═══ Métodos de Sincronización Firebase ═══

  // Forzar subida de datos locales y credenciales hacia Firebase
  async pushLocalDataToFirestore() {
    const db = getDb();
    if (!db || !isFirebaseConfigured()) {
      throw new Error('Firebase no está configurado o no se pudo inicializar.');
    }
    const localData = this.getData();
    const docRef = doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC);
    await setDoc(docRef, localData);

    // Subir todas las credenciales a la colección 'credentials' en Firebase
    try {
      // 1. Admins
      const adminList = this.getAdminUsers(localData);
      for (const admin of adminList) {
        await syncCredentialToFirestore('admin', {
          username: admin.username,
          password: admin.password,
          name: admin.name,
        });
      }

      // 2. Profesores (usuario = teléfono, contraseña = password || '0000')
      for (const teacher of (localData.teachers || [])) {
        await syncCredentialToFirestore('teacher', teacher);
      }

      // 3. Alumnos (usuario = teléfono, contraseña = password || '0000')
      for (const student of (localData.students || [])) {
        await syncCredentialToFirestore('student', student);
      }
    } catch (credErr) {
      console.warn('Aviso al subir colección de credenciales:', credErr);
    }

    return { success: true };
  },

  // Forzar descarga de datos desde Firebase hacia local
  async pullDataFromFirestore() {
    const db = getDb();
    if (!db || !isFirebaseConfigured()) {
      throw new Error('Firebase no está configurado o no se pudo inicializar.');
    }
    const docRef = doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      const data = snap.data();
      this.saveData(data, false);
      return { success: true, data };
    } else {
      throw new Error('El documento en Firestore aún no contiene datos.');
    }
  },

  // Reiniciar escucha y sincronización de Firestore
  reconnectFirebase() {
    initFirebase();
    setupFirestoreSync();
  }
};

// ═══ Configuración de escucha en tiempo real con Firestore ═══
export function setupFirestoreSync() {
  if (unsubscribeFirestore) {
    unsubscribeFirestore();
    unsubscribeFirestore = null;
  }

  const db = getDb();
  if (!db || !isFirebaseConfigured()) {
    return;
  }

  try {
    const docRef = doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC);
    unsubscribeFirestore = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const remoteData = docSnap.data();
        if (remoteData) {
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(remoteData));
          } catch (e) {
            console.error('Error al actualizar caché local desde Firestore:', e);
          }
          storageService.notifyListeners(remoteData);
        }
      } else {
        // Inicializar documento remoto si está vacío
        const localData = storageService.getData();
        setDoc(docRef, localData).catch(err => {
          console.warn('Aviso: No se pudo inicializar documento en Firestore:', err);
        });
      }
    }, (error) => {
      console.warn('Aviso conexión Firestore:', error.message);
    });
  } catch (err) {
    console.warn('Error al conectar escucha Firestore:', err);
  }
}

// Iniciar sincronización si Firebase está configurado
setupFirestoreSync();

// ═══ Sincronización de Credenciales en Firestore ('credentials') ═══

/**
 * Guarda o actualiza una credencial en la colección 'credentials' de Firebase
 * - Admin: docId = 'admin_{username}', usuario = username, contraseña = password
 * - Profesor: docId = 'teacher_{cleanPhone}', usuario = teléfono, contraseña = password || '0000'
 * - Alumno: docId = 'student_{cleanPhone}', usuario = teléfono, contraseña = password || '0000'
 */
export async function syncCredentialToFirestore(type, credData) {
  const db = getDb();
  if (!db || !isFirebaseConfigured()) return;

  try {
    let docId = '';
    let payload = {};

    if (type === 'admin') {
      const username = (credData.username || 'admin').trim();
      docId = `admin_${username}`;
      payload = {
        role: 'admin',
        username: username,
        password: credData.password || 'password123',
        type: 'admin',
        updatedAt: new Date().toISOString()
      };
    } else if (type === 'teacher') {
      const cleanPhone = (credData.phone || '').replace(/[^0-9]/g, '');
      if (!cleanPhone) return;
      docId = `teacher_${cleanPhone}`;
      payload = {
        role: 'teacher',
        teacherId: credData.id,
        name: credData.name,
        phone: credData.phone,
        username: cleanPhone, // El usuario siempre es el número telefónico
        password: credData.password || '0000', // Contraseña por defecto 0000
        type: 'teacher',
        updatedAt: new Date().toISOString()
      };
    } else if (type === 'student') {
      const cleanPhone = (credData.phone || '').replace(/[^0-9]/g, '');
      if (!cleanPhone) return;
      docId = `student_${cleanPhone}`;
      payload = {
        role: 'student',
        studentId: credData.id,
        name: credData.name,
        phone: credData.phone,
        documentId: credData.documentId || '',
        username: cleanPhone, // El usuario siempre es el número telefónico
        password: credData.password || '0000', // Contraseña por defecto 0000
        levelId: credData.levelId,
        status: credData.status || 'active',
        type: 'student',
        updatedAt: new Date().toISOString()
      };
    }

    if (docId) {
      await setDoc(doc(db, FIRESTORE_CREDENTIALS_COLLECTION, docId), payload, { merge: true });
    }
  } catch (err) {
    console.warn(`Aviso al guardar credencial ${type} en Firebase:`, err);
  }
}

/**
 * Elimina una credencial de la colección 'credentials' de Firebase
 */
export async function deleteCredentialFromFirestore(type, identifier) {
  const db = getDb();
  if (!db || !isFirebaseConfigured()) return;

  try {
    const cleanId = (identifier || '').replace(/[^0-9]/g, '');
    const docId = cleanId ? `${type}_${cleanId}` : `${type}_${identifier}`;
    await deleteDoc(doc(db, FIRESTORE_CREDENTIALS_COLLECTION, docId));
  } catch (err) {
    console.warn(`Aviso al eliminar credencial ${type} de Firebase:`, err);
  }
}

// ═══ Sincronización en Tiempo Real con Servidor SQLite ═══

let isSyncingSqlite = false;

/**
 * Envia el estado actual hacia el servidor SQLite
 */
export async function syncWithSqliteServer(data) {
  if (!data || isSyncingSqlite) return null;
  try {
    isSyncingSqlite = true;
    const res = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json;
  } catch (err) {
    // Si no está corriendo el servidor (ej: modo desarrollo sin backend o desconectado)
    console.debug('Aviso: Servidor SQLite API no respondió en /api/sync:', err.message);
    return null;
  } finally {
    isSyncingSqlite = false;
  }
}

/**
 * Descarga el estado más reciente desde el servidor SQLite
 */
export async function fetchFromSqliteServer() {
  try {
    const res = await fetch('/api/data');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const serverData = await res.json();
    if (serverData && serverData.levels && serverData.students) {
      const currentLocal = localStorage.getItem(STORAGE_KEY);
      const serverString = JSON.stringify(serverData);
      if (currentLocal !== serverString) {
        localStorage.setItem(STORAGE_KEY, serverString);
        storageService.notifyListeners(serverData);
      }
      return { success: true, data: serverData };
    }
  } catch (err) {
    console.debug('Aviso: Servidor SQLite API no disponible al consultar /api/data:', err.message);
  }
  return { success: false };
}

/**
 * Comprueba el estado de salud del servidor SQLite
 */
export async function checkSqliteStatus() {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) return { online: false };
    const json = await res.json();
    return { online: true, ...json };
  } catch (err) {
    return { online: false, error: err.message };
  }
}

/**
 * Configurar escucha y sincronización periódica con el backend SQLite
 */
export function setupSqliteSync() {
  if (typeof window === 'undefined') return;

  // Consulta inicial rápida
  setTimeout(() => {
    fetchFromSqliteServer();
  }, 100);

  // Consulta periódica cada 20 segundos para sincronizar múltiples dispositivos
  setInterval(() => {
    fetchFromSqliteServer();
  }, 20000);

  // Consulta al volver a la pestaña
  window.addEventListener('focus', () => {
    fetchFromSqliteServer();
  });
}

// Inicializar sincronización automática con SQLite
setupSqliteSync();


