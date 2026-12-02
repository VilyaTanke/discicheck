// server/db.js
// Gestor de Base de Datos SQLite para Discipulado Check-in
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Directorio y ruta de la base de datos SQLite
const DATA_DIR = process.env.DISCICHECK_DATA_DIR || path.resolve(__dirname, '../data');
const DB_PATH = process.env.DISCICHECK_DB_PATH || path.join(DATA_DIR, 'discicheck.sqlite');

// Asegurar que el directorio de datos existe
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export const db = new Database(DB_PATH);

// Configuración recomendada para máxima velocidad y fiabilidad
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('synchronous = NORMAL');

// Inicialización de esquemas de tablas
export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS levels (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      dayOfWeek TEXT DEFAULT '',
      time TEXT DEFAULT '',
      room TEXT DEFAULT '',
      teacherId TEXT DEFAULT '',
      teacherIds TEXT DEFAULT '[]',
      totalClasses INTEGER DEFAULT 12,
      isActive INTEGER DEFAULT 1,
      color TEXT DEFAULT '#3b82f6',
      createdAt TEXT,
      updatedAt TEXT
    );

    CREATE TABLE IF NOT EXISTS teachers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      phone TEXT DEFAULT '',
      email TEXT DEFAULT '',
      role TEXT DEFAULT '',
      password TEXT DEFAULT '0000',
      createdAt TEXT,
      updatedAt TEXT
    );

    CREATE TABLE IF NOT EXISTS students (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      documentId TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      password TEXT DEFAULT '0000',
      levelId TEXT,
      status TEXT DEFAULT 'active',
      enrolledAt TEXT,
      notes TEXT DEFAULT '',
      createdAt TEXT,
      updatedAt TEXT
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id TEXT PRIMARY KEY,
      studentId TEXT NOT NULL,
      levelId TEXT NOT NULL,
      periodId TEXT DEFAULT '',
      date TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      status TEXT DEFAULT 'present',
      checkedInBy TEXT DEFAULT 'student_self',
      notes TEXT DEFAULT '',
      createdAt TEXT
    );

    CREATE TABLE IF NOT EXISTS periods (
      id TEXT PRIMARY KEY,
      levelId TEXT NOT NULL,
      name TEXT NOT NULL,
      startDate TEXT DEFAULT '',
      endDate TEXT DEFAULT '',
      totalClasses INTEGER DEFAULT 12,
      teacherIds TEXT DEFAULT '[]',
      studentIds TEXT DEFAULT '[]',
      evaluations TEXT DEFAULT '{}',
      isActive INTEGER DEFAULT 1,
      createdAt TEXT,
      updatedAt TEXT
    );

    CREATE TABLE IF NOT EXISTS homework (
      id TEXT PRIMARY KEY,
      levelId TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      dueDate TEXT,
      createdAt TEXT
    );

    CREATE TABLE IF NOT EXISTS homework_submissions (
      id TEXT PRIMARY KEY,
      studentId TEXT NOT NULL,
      homeworkId TEXT NOT NULL,
      isCompleted INTEGER DEFAULT 0,
      completedAt TEXT,
      notes TEXT DEFAULT '',
      updatedAt TEXT
    );

    -- Índices para búsquedas rápidas
    CREATE INDEX IF NOT EXISTS idx_attendance_student_date ON attendance(studentId, date);
    CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date);
    CREATE INDEX IF NOT EXISTS idx_attendance_level ON attendance(levelId);
    CREATE INDEX IF NOT EXISTS idx_periods_level ON periods(levelId);
    CREATE INDEX IF NOT EXISTS idx_students_level ON students(levelId);
    CREATE INDEX IF NOT EXISTS idx_students_phone ON students(phone);
    CREATE INDEX IF NOT EXISTS idx_teachers_phone ON teachers(phone);
    CREATE INDEX IF NOT EXISTS idx_hw_level ON homework(levelId);
    CREATE INDEX IF NOT EXISTS idx_hw_sub_student_hw ON homework_submissions(studentId, homeworkId);
  `);

  // Migración segura para bases de datos existentes sin columna periodId en attendance
  const attCols = db.prepare('PRAGMA table_info(attendance)').all();
  if (!attCols.some(c => c.name === 'periodId')) {
    db.exec(`ALTER TABLE attendance ADD COLUMN periodId TEXT DEFAULT ''`);
  }
  const perCols = db.prepare('PRAGMA table_info(periods)').all();
  if (!perCols.some(c => c.name === 'evaluations')) {
    db.exec(`ALTER TABLE periods ADD COLUMN evaluations TEXT DEFAULT '{}'`);
  }
  db.exec(`CREATE INDEX IF NOT EXISTS idx_attendance_period ON attendance(periodId);`);

  // Semilla inicial si la base de datos está vacía
  const countLevels = db.prepare('SELECT COUNT(*) as count FROM levels').get().count;
  if (countLevels === 0) {
    seedInitialData();
  }
}

// Datos iniciales de demostración
const INITIAL_LEVELS = [
  {
    id: 'lvl-1',
    name: 'Nivel 1 - Fundamentos de la Fe',
    description: 'Principios básicos de la vida cristiana y doctrinas fundamentales.',
    dayOfWeek: 'Martes',
    time: '19:30 - 21:00',
    room: 'Aula 1 - Planta Baja',
    teacherId: 'tch-1',
    teacherIds: JSON.stringify(['tch-1']),
    totalClasses: 12,
    isActive: 1,
    color: '#3b82f6',
  },
  {
    id: 'lvl-2',
    name: 'Nivel 2 - Vida Discipular',
    description: 'Crecimiento espiritual, carácter, oración y estudio bíblico aplicado.',
    dayOfWeek: 'Jueves',
    time: '19:30 - 21:00',
    room: 'Aula 2 - Primer Piso',
    teacherId: 'tch-2',
    teacherIds: JSON.stringify(['tch-2']),
    totalClasses: 12,
    isActive: 1,
    color: '#10b981',
  },
  {
    id: 'lvl-3',
    name: 'Nivel 3 - Liderazgo y Ministerio',
    description: 'Formación para servidores, líderes de célula y ministerio práctico.',
    dayOfWeek: 'Sábados',
    time: '17:00 - 18:45',
    room: 'Auditorio Principal',
    teacherId: 'tch-3',
    teacherIds: JSON.stringify(['tch-3']),
    totalClasses: 12,
    isActive: 1,
    color: '#8b5cf6',
  },
];

const INITIAL_TEACHERS = [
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
];

const INITIAL_STUDENTS = [
  { id: 'std-101', name: 'Carlos Mendoza', documentId: '1001', phone: '+34600111222', password: '0000', levelId: 'lvl-1', status: 'active', enrolledAt: '2026-09-01', notes: 'Bautizado recientemente.' },
  { id: 'std-102', name: 'Lucía Fernández', documentId: '1002', phone: '+34600222333', password: '0000', levelId: 'lvl-1', status: 'active', enrolledAt: '2026-09-01', notes: 'Asiste con su familia.' },
  { id: 'std-103', name: 'Javier Morales', documentId: '1003', phone: '+34600333444', password: '0000', levelId: 'lvl-1', status: 'active', enrolledAt: '2026-09-01', notes: 'Trabaja por turnos rotativos.' },
  { id: 'std-104', name: 'Ana Sofía Castillo', documentId: '1004', phone: '+34600444555', password: '0000', levelId: 'lvl-1', status: 'active', enrolledAt: '2026-09-01', notes: '' },
  { id: 'std-201', name: 'Mateo Benítez', documentId: '2001', phone: '+34611111222', password: '0000', levelId: 'lvl-2', status: 'active', enrolledAt: '2026-08-15', notes: 'Colabora en el equipo de alabanza.' },
  { id: 'std-202', name: 'Valentina Restrepo', documentId: '2002', phone: '+34611222333', password: '0000', levelId: 'lvl-2', status: 'active', enrolledAt: '2026-08-15', notes: '' },
  { id: 'std-203', name: 'Gabriel Quintana', documentId: '2003', phone: '+34611333444', password: '0000', levelId: 'lvl-2', status: 'active', enrolledAt: '2026-08-15', notes: 'Ha faltado las últimas dos clases.' },
  { id: 'std-301', name: 'Daniela Salgado', documentId: '3001', phone: '+34622111222', password: '0000', levelId: 'lvl-3', status: 'active', enrolledAt: '2026-07-10', notes: 'Líder en formación de jóvenes.' },
  { id: 'std-302', name: 'Esteban Paredes', documentId: '3002', phone: '+34622222333', password: '0000', levelId: 'lvl-3', status: 'active', enrolledAt: '2026-07-10', notes: 'Coordinador del grupo de bienvenida.' },
];

const INITIAL_PERIODS = [
  {
    id: 'per-lvl-1-2026-1',
    levelId: 'lvl-1',
    name: '2026 - Periodo 1',
    startDate: '2026-09-01',
    endDate: '2026-12-15',
    totalClasses: 12,
    teacherIds: JSON.stringify(['tch-1']),
    studentIds: JSON.stringify(['std-101', 'std-102', 'std-103', 'std-104']),
    isActive: 1,
  },
  {
    id: 'per-lvl-2-2026-1',
    levelId: 'lvl-2',
    name: '2026 - Periodo 1',
    startDate: '2026-08-15',
    endDate: '2026-12-15',
    totalClasses: 12,
    teacherIds: JSON.stringify(['tch-2']),
    studentIds: JSON.stringify(['std-201', 'std-202', 'std-203']),
    isActive: 1,
  },
  {
    id: 'per-lvl-3-2026-1',
    levelId: 'lvl-3',
    name: '2026 - Periodo 1',
    startDate: '2026-07-10',
    endDate: '2026-12-15',
    totalClasses: 12,
    teacherIds: JSON.stringify(['tch-3']),
    studentIds: JSON.stringify(['std-301', 'std-302']),
    isActive: 1,
  },
];

const INITIAL_ATTENDANCE = [
  { id: 'att-1', studentId: 'std-101', levelId: 'lvl-1', periodId: 'per-lvl-1-2026-1', date: '2026-09-09', timestamp: '2026-09-09T19:25:00Z', status: 'present', checkedInBy: 'student_self', notes: '' },
  { id: 'att-2', studentId: 'std-102', levelId: 'lvl-1', periodId: 'per-lvl-1-2026-1', date: '2026-09-09', timestamp: '2026-09-09T19:28:00Z', status: 'present', checkedInBy: 'student_self', notes: '' },
  { id: 'att-3', studentId: 'std-103', levelId: 'lvl-1', periodId: 'per-lvl-1-2026-1', date: '2026-09-09', timestamp: '2026-09-09T19:35:00Z', status: 'present', checkedInBy: 'student_self', notes: '' },
  { id: 'att-4', studentId: 'std-104', levelId: 'lvl-1', periodId: 'per-lvl-1-2026-1', date: '2026-09-09', timestamp: '2026-09-09T19:30:00Z', status: 'absent', checkedInBy: 'admin', notes: '' },
  { id: 'att-5', studentId: 'std-201', levelId: 'lvl-2', periodId: 'per-lvl-2-2026-1', date: '2026-09-11', timestamp: '2026-09-11T19:20:00Z', status: 'present', checkedInBy: 'student_self', notes: '' },
  { id: 'att-6', studentId: 'std-202', levelId: 'lvl-2', periodId: 'per-lvl-2-2026-1', date: '2026-09-11', timestamp: '2026-09-11T19:22:00Z', status: 'present', checkedInBy: 'student_self', notes: '' },
  { id: 'att-7', studentId: 'std-203', levelId: 'lvl-2', periodId: 'per-lvl-2-2026-1', date: '2026-09-11', timestamp: '2026-09-11T19:30:00Z', status: 'absent', checkedInBy: 'admin', notes: '' },
  { id: 'att-8', studentId: 'std-201', levelId: 'lvl-2', periodId: 'per-lvl-2-2026-1', date: '2026-09-18', timestamp: '2026-09-18T19:24:00Z', status: 'present', checkedInBy: 'student_self', notes: '' },
  { id: 'att-9', studentId: 'std-202', levelId: 'lvl-2', periodId: 'per-lvl-2-2026-1', date: '2026-09-18', timestamp: '2026-09-18T19:21:00Z', status: 'present', checkedInBy: 'student_self', notes: '' },
  { id: 'att-10', studentId: 'std-203', levelId: 'lvl-2', periodId: 'per-lvl-2-2026-1', date: '2026-09-18', timestamp: '2026-09-18T19:30:00Z', status: 'absent', checkedInBy: 'admin', notes: '' },
];

const INITIAL_HOMEWORK = [
  { id: 'hw-101', levelId: 'lvl-1', title: 'Lectura Evangelio de Juan (Cap. 1 al 3)', description: 'Lectura bíblica y responder las preguntas del cuaderno de bienvenida.', dueDate: '2026-09-15' },
  { id: 'hw-102', levelId: 'lvl-1', title: 'Memorización Bíblica: Juan 3:16', description: 'Aprender y recitar de memoria el versículo clave de salvación.', dueDate: '2026-09-22' },
  { id: 'hw-103', levelId: 'lvl-1', title: 'Cuestionario: La Gracia y la Salvación', description: 'Completar la guía de estudio de Efesios 2:8-10.', dueDate: '2026-09-29' },
  { id: 'hw-104', levelId: 'lvl-1', title: 'Testimonio de Fe Personal', description: 'Escribir una breve reflexión personal sobre tu nuevo nacimiento en Cristo.', dueDate: '2026-10-06' },
  { id: 'hw-201', levelId: 'lvl-2', title: 'Diario Devocional: 7 Días con los Salmos', description: 'Llevar el registro de lectura y oración diaria de la semana.', dueDate: '2026-09-18' },
  { id: 'hw-202', levelId: 'lvl-2', title: 'Estudio de Carácter: Fruto del Espíritu', description: 'Completar el cuestionario práctico de Gálatas 5:22-23.', dueDate: '2026-09-25' },
  { id: 'hw-203', levelId: 'lvl-2', title: 'Práctica de Intercesión en Familia', description: 'Orar durante la semana por una lista de 3 peticiones específicas.', dueDate: '2026-10-02' },
  { id: 'hw-301', levelId: 'lvl-3', title: 'Diseño de Dinámica para Grupo Celular', description: 'Presentar un bosquejo de reunión con rompehielo y aplicación práctica.', dueDate: '2026-09-20' },
  { id: 'hw-302', levelId: 'lvl-3', title: 'Acompañamiento a un Nuevo Creyente', description: 'Plan de mentoría y reporte de seguimiento con un estudiante de Nivel 1.', dueDate: '2026-09-27' },
  { id: 'hw-303', levelId: 'lvl-3', title: 'Proyecto de Servicio Comunitario', description: 'Planificar una actividad de ayuda social con el equipo de líderes.', dueDate: '2026-10-04' },
];

const INITIAL_SUBMISSIONS = [
  { id: 'sub-1', studentId: 'std-101', homeworkId: 'hw-101', isCompleted: 1, completedAt: '2026-09-14T18:30:00Z', notes: 'Excelente resumen y puntualidad.' },
  { id: 'sub-2', studentId: 'std-101', homeworkId: 'hw-102', isCompleted: 1, completedAt: '2026-09-21T19:00:00Z', notes: 'Recitado de memoria con total fluidez.' },
  { id: 'sub-3', studentId: 'std-102', homeworkId: 'hw-101', isCompleted: 1, completedAt: '2026-09-15T10:15:00Z', notes: 'Completado satisfactoriamente.' },
  { id: 'sub-4', studentId: 'std-201', homeworkId: 'hw-201', isCompleted: 1, completedAt: '2026-09-18T17:45:00Z', notes: 'Diario devocional muy completo y profundo.' },
];

const INITIAL_SETTINGS = {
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
  churchName: '',
  churchAddress: '',
  churchPhone: '',
  churchPastor: '',
};

export function seedInitialData() {
  const insertLevel = db.prepare(`
    INSERT OR REPLACE INTO levels (id, name, description, dayOfWeek, time, room, teacherId, teacherIds, totalClasses, isActive, color)
    VALUES (@id, @name, @description, @dayOfWeek, @time, @room, @teacherId, @teacherIds, @totalClasses, @isActive, @color)
  `);

  const insertTeacher = db.prepare(`
    INSERT OR REPLACE INTO teachers (id, name, phone, email, role, password)
    VALUES (@id, @name, @phone, @email, @role, @password)
  `);

  const insertStudent = db.prepare(`
    INSERT OR REPLACE INTO students (id, name, documentId, phone, password, levelId, status, enrolledAt, notes)
    VALUES (@id, @name, @documentId, @phone, @password, @levelId, @status, @enrolledAt, @notes)
  `);

  const insertAttendance = db.prepare(`
    INSERT OR REPLACE INTO attendance (id, studentId, levelId, periodId, date, timestamp, status, checkedInBy, notes)
    VALUES (@id, @studentId, @levelId, @periodId, @date, @timestamp, @status, @checkedInBy, @notes)
  `);

  const insertPeriod = db.prepare(`
    INSERT OR REPLACE INTO periods (id, levelId, name, startDate, endDate, totalClasses, teacherIds, studentIds, evaluations, isActive, createdAt, updatedAt)
    VALUES (@id, @levelId, @name, @startDate, @endDate, @totalClasses, @teacherIds, @studentIds, @evaluations, @isActive, @createdAt, @updatedAt)
  `);

  const insertHomework = db.prepare(`
    INSERT OR REPLACE INTO homework (id, levelId, title, description, dueDate, createdAt)
    VALUES (@id, @levelId, @title, @description, @dueDate, @createdAt)
  `);

  const insertSub = db.prepare(`
    INSERT OR REPLACE INTO homework_submissions (id, studentId, homeworkId, isCompleted, completedAt, notes)
    VALUES (@id, @studentId, @homeworkId, @isCompleted, @completedAt, @notes)
  `);

  const insertSetting = db.prepare(`
    INSERT OR REPLACE INTO settings (key, value)
    VALUES (?, ?)
  `);

  const transaction = db.transaction(() => {
    const nowIso = new Date().toISOString();
    for (const lvl of INITIAL_LEVELS) insertLevel.run(lvl);
    for (const tch of INITIAL_TEACHERS) insertTeacher.run(tch);
    for (const std of INITIAL_STUDENTS) insertStudent.run(std);
    for (const per of INITIAL_PERIODS) insertPeriod.run({ ...per, evaluations: '{}', createdAt: nowIso, updatedAt: nowIso });
    for (const att of INITIAL_ATTENDANCE) insertAttendance.run(att);
    for (const hw of INITIAL_HOMEWORK) insertHomework.run({ ...hw, createdAt: nowIso });
    for (const sub of INITIAL_SUBMISSIONS) insertSub.run(sub);
    for (const [key, val] of Object.entries(INITIAL_SETTINGS)) {
      insertSetting.run(key, typeof val === 'object' ? JSON.stringify(val) : String(val));
    }
  });

  transaction();
}

// Obtener todos los datos consolidados para la aplicación
export function getAllData() {
  const levelsRaw = db.prepare('SELECT * FROM levels').all();
  const levels = levelsRaw.map(l => ({
    ...l,
    teacherIds: l.teacherIds ? JSON.parse(l.teacherIds) : (l.teacherId ? [l.teacherId] : []),
    isActive: Boolean(l.isActive),
    totalClasses: Number(l.totalClasses) || 12,
  }));

  const teachers = db.prepare('SELECT * FROM teachers').all();
  const students = db.prepare('SELECT * FROM students').all();
  const periodsRaw = db.prepare('SELECT * FROM periods ORDER BY isActive DESC, startDate DESC, createdAt DESC').all();
  const periods = periodsRaw.map(p => ({
    ...p,
    teacherIds: p.teacherIds ? JSON.parse(p.teacherIds) : [],
    studentIds: p.studentIds ? JSON.parse(p.studentIds) : [],
    evaluations: p.evaluations ? JSON.parse(p.evaluations) : {},
    isActive: Boolean(p.isActive),
    totalClasses: Number(p.totalClasses) || 12,
  }));
  const attendance = db.prepare('SELECT * FROM attendance ORDER BY date DESC, timestamp DESC').all();
  const homework = db.prepare('SELECT * FROM homework ORDER BY dueDate ASC').all();
  
  const subsRaw = db.prepare('SELECT * FROM homework_submissions').all();
  const homeworkSubmissions = subsRaw.map(s => ({
    ...s,
    isCompleted: Boolean(s.isCompleted),
  }));

  const settingsRows = db.prepare('SELECT key, value FROM settings').all();
  const settings = { ...INITIAL_SETTINGS };
  for (const row of settingsRows) {
    if (row.value === 'true') settings[row.key] = true;
    else if (row.value === 'false') settings[row.key] = false;
    else if (!isNaN(Number(row.value)) && row.value.trim() !== '') settings[row.key] = Number(row.value);
    else {
      try {
        settings[row.key] = JSON.parse(row.value);
      } catch {
        settings[row.key] = row.value;
      }
    }
  }

  return {
    levels,
    periods,
    teachers,
    students,
    attendance,
    homework,
    homeworkSubmissions,
    settings,
  };
}

// Sincronización o guardado completo (transacción atómica)
export function saveAllData(data) {
  if (!data) return false;

  const insertLevel = db.prepare(`
    INSERT OR REPLACE INTO levels (id, name, description, dayOfWeek, time, room, teacherId, teacherIds, totalClasses, isActive, color)
    VALUES (@id, @name, @description, @dayOfWeek, @time, @room, @teacherId, @teacherIds, @totalClasses, @isActive, @color)
  `);

  const insertTeacher = db.prepare(`
    INSERT OR REPLACE INTO teachers (id, name, phone, email, role, password)
    VALUES (@id, @name, @phone, @email, @role, @password)
  `);

  const insertStudent = db.prepare(`
    INSERT OR REPLACE INTO students (id, name, documentId, phone, password, levelId, status, enrolledAt, notes)
    VALUES (@id, @name, @documentId, @phone, @password, @levelId, @status, @enrolledAt, @notes)
  `);

  const insertAttendance = db.prepare(`
    INSERT OR REPLACE INTO attendance (id, studentId, levelId, periodId, date, timestamp, status, checkedInBy, notes)
    VALUES (@id, @studentId, @levelId, @periodId, @date, @timestamp, @status, @checkedInBy, @notes)
  `);

  const insertPeriod = db.prepare(`
    INSERT OR REPLACE INTO periods (id, levelId, name, startDate, endDate, totalClasses, teacherIds, studentIds, evaluations, isActive, createdAt, updatedAt)
    VALUES (@id, @levelId, @name, @startDate, @endDate, @totalClasses, @teacherIds, @studentIds, @evaluations, @isActive, @createdAt, @updatedAt)
  `);

  const insertHomework = db.prepare(`
    INSERT OR REPLACE INTO homework (id, levelId, title, description, dueDate, createdAt)
    VALUES (@id, @levelId, @title, @description, @dueDate, @createdAt)
  `);

  const insertSub = db.prepare(`
    INSERT OR REPLACE INTO homework_submissions (id, studentId, homeworkId, isCompleted, completedAt, notes)
    VALUES (@id, @studentId, @homeworkId, @isCompleted, @completedAt, @notes)
  `);

  const insertSetting = db.prepare(`
    INSERT OR REPLACE INTO settings (key, value)
    VALUES (?, ?)
  `);

  const transaction = db.transaction(() => {
    // Si viene lista completa, limpiamos y reinsertamos ordenadamente
    if (Array.isArray(data.levels)) {
      db.prepare('DELETE FROM levels').run();
      for (const l of data.levels) {
        insertLevel.run({
          ...l,
          teacherIds: JSON.stringify(Array.isArray(l.teacherIds) ? l.teacherIds : (l.teacherId ? [l.teacherId] : [])),
          isActive: l.isActive !== false ? 1 : 0,
          totalClasses: Number(l.totalClasses) || 12,
        });
      }
    }

    if (Array.isArray(data.teachers)) {
      db.prepare('DELETE FROM teachers').run();
      for (const t of data.teachers) {
        insertTeacher.run({
          ...t,
          password: t.password || '0000',
        });
      }
    }

    if (Array.isArray(data.students)) {
      db.prepare('DELETE FROM students').run();
      for (const s of data.students) {
        insertStudent.run({
          ...s,
          password: s.password || '0000',
          status: s.status || 'active',
        });
      }
    }

    if (Array.isArray(data.periods)) {
      db.prepare('DELETE FROM periods').run();
      for (const p of data.periods) {
        insertPeriod.run({
          id: p.id,
          levelId: p.levelId,
          name: p.name,
          startDate: p.startDate || '',
          endDate: p.endDate || '',
          totalClasses: Number(p.totalClasses) || 12,
          teacherIds: JSON.stringify(Array.isArray(p.teacherIds) ? p.teacherIds : []),
          studentIds: JSON.stringify(Array.isArray(p.studentIds) ? p.studentIds : []),
          evaluations: JSON.stringify(p.evaluations && typeof p.evaluations === 'object' ? p.evaluations : {}),
          isActive: p.isActive !== false ? 1 : 0,
          createdAt: p.createdAt || new Date().toISOString(),
          updatedAt: p.updatedAt || new Date().toISOString(),
        });
      }
    }

    if (Array.isArray(data.attendance)) {
      db.prepare('DELETE FROM attendance').run();
      for (const a of data.attendance) {
        insertAttendance.run({
          ...a,
          periodId: a.periodId || '',
          status: a.status || 'present',
          checkedInBy: a.checkedInBy || 'student_self',
          notes: a.notes || '',
        });
      }
    }

    if (Array.isArray(data.homework)) {
      db.prepare('DELETE FROM homework').run();
      for (const h of data.homework) {
        insertHomework.run({
          ...h,
          description: h.description || '',
          createdAt: h.createdAt || new Date().toISOString(),
        });
      }
    }

    if (Array.isArray(data.homeworkSubmissions)) {
      db.prepare('DELETE FROM homework_submissions').run();
      for (const sub of data.homeworkSubmissions) {
        insertSub.run({
          ...sub,
          isCompleted: sub.isCompleted ? 1 : 0,
          notes: sub.notes || '',
        });
      }
    }

    if (data.settings && typeof data.settings === 'object') {
      for (const [key, val] of Object.entries(data.settings)) {
        insertSetting.run(key, typeof val === 'object' ? JSON.stringify(val) : String(val));
      }
    }
  });

  transaction();
  return true;
}

// Métodos granulares para operaciones rápidas
export function recordAttendanceRecord({ studentId, levelId, periodId = '', date, status = 'present', checkedInBy = 'student_self', notes = '' }) {
  const recordDate = date || new Date().toISOString().slice(0, 10);
  const nowIso = new Date().toISOString();

  // Resolver periodId activo del nivel si no se envió explícitamente
  let resolvedPeriodId = periodId || '';
  if (!resolvedPeriodId && levelId) {
    const activePeriod = db.prepare('SELECT id FROM periods WHERE levelId = ? AND isActive = 1 LIMIT 1').get(levelId);
    if (activePeriod) resolvedPeriodId = activePeriod.id;
  }

  // Buscar si ya existe registro para este alumno en esa fecha
  const existing = db.prepare('SELECT id FROM attendance WHERE studentId = ? AND date = ?').get(studentId, recordDate);

  if (existing) {
    db.prepare(`
      UPDATE attendance
      SET levelId = ?, periodId = ?, status = ?, timestamp = ?, checkedInBy = ?, notes = ?
      WHERE id = ?
    `).run(levelId, resolvedPeriodId, status, nowIso, checkedInBy, notes, existing.id);
    return { id: existing.id, date: recordDate, periodId: resolvedPeriodId, timestamp: nowIso, updated: true };
  } else {
    const id = `att-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    db.prepare(`
      INSERT INTO attendance (id, studentId, levelId, periodId, date, timestamp, status, checkedInBy, notes, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, studentId, levelId, resolvedPeriodId, recordDate, nowIso, status, checkedInBy, notes, nowIso);
    return { id, date: recordDate, periodId: resolvedPeriodId, timestamp: nowIso, created: true };
  }
}

export function deleteAttendanceRecord(id) {
  return db.prepare('DELETE FROM attendance WHERE id = ?').run(id);
}

export function saveStudentRecord(student) {
  const nowIso = new Date().toISOString();
  const id = student.id || `std-${Date.now()}`;
  db.prepare(`
    INSERT OR REPLACE INTO students (id, name, documentId, phone, password, levelId, status, enrolledAt, notes, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    student.name,
    student.documentId || '',
    student.phone || '',
    student.password || '0000',
    student.levelId || '',
    student.status || 'active',
    student.enrolledAt || nowIso.slice(0, 10),
    student.notes || '',
    nowIso
  );
  return { id, ...student };
}

export function deleteStudentRecord(id) {
  const transaction = db.transaction(() => {
    db.prepare('DELETE FROM attendance WHERE studentId = ?').run(id);
    db.prepare('DELETE FROM homework_submissions WHERE studentId = ?').run(id);
    db.prepare('DELETE FROM students WHERE id = ?').run(id);
  });
  transaction();
  return { success: true };
}

export function saveTeacherRecord(teacher) {
  const nowIso = new Date().toISOString();
  const id = teacher.id || `tch-${Date.now()}`;
  db.prepare(`
    INSERT OR REPLACE INTO teachers (id, name, phone, email, role, password, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    teacher.name,
    teacher.phone || '',
    teacher.email || '',
    teacher.role || '',
    teacher.password || '0000',
    nowIso
  );
  return { id, ...teacher };
}

export function deleteTeacherRecord(id) {
  const transaction = db.transaction(() => {
    // Desvincular de niveles
    const levels = db.prepare('SELECT id, teacherId, teacherIds FROM levels').all();
    for (const lvl of levels) {
      let ids = lvl.teacherIds ? JSON.parse(lvl.teacherIds) : (lvl.teacherId ? [lvl.teacherId] : []);
      if (ids.includes(id)) {
        ids = ids.filter(i => i !== id);
        db.prepare('UPDATE levels SET teacherIds = ?, teacherId = ? WHERE id = ?').run(
          JSON.stringify(ids),
          ids[0] || '',
          lvl.id
        );
      }
    }
    db.prepare('DELETE FROM teachers WHERE id = ?').run(id);
  });
  transaction();
  return { success: true };
}

export function savePeriodRecord(period) {
  const id = period.id || `per-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const nowIso = new Date().toISOString();
  const teacherIds = Array.isArray(period.teacherIds) ? period.teacherIds : [];
  const studentIds = Array.isArray(period.studentIds) ? period.studentIds : [];
  const evaluations = period.evaluations && typeof period.evaluations === 'object' ? period.evaluations : {};
  const isActive = period.isActive !== false ? 1 : 0;

  const transaction = db.transaction(() => {
    if (isActive && period.levelId) {
      db.prepare('UPDATE periods SET isActive = 0 WHERE levelId = ? AND id != ?').run(period.levelId, id);
    }
    db.prepare(`
      INSERT OR REPLACE INTO periods (id, levelId, name, startDate, endDate, totalClasses, teacherIds, studentIds, evaluations, isActive, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      period.levelId,
      period.name,
      period.startDate || '',
      period.endDate || '',
      Number(period.totalClasses) || 12,
      JSON.stringify(teacherIds),
      JSON.stringify(studentIds),
      JSON.stringify(evaluations),
      isActive,
      period.createdAt || nowIso,
      nowIso
    );
  });

  transaction();
  return { id, ...period };
}

export function deletePeriodRecord(id) {
  db.prepare('DELETE FROM periods WHERE id = ?').run(id);
  return { success: true };
}

export function saveLevelRecord(level) {
  const id = level.id || `lvl-${Date.now()}`;
  const teacherIds = Array.isArray(level.teacherIds) ? level.teacherIds : (level.teacherId ? [level.teacherId] : []);
  db.prepare(`
    INSERT OR REPLACE INTO levels (id, name, description, dayOfWeek, time, room, teacherId, teacherIds, totalClasses, isActive, color, updatedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    level.name,
    level.description || '',
    level.dayOfWeek || '',
    level.time || '',
    level.room || '',
    teacherIds[0] || level.teacherId || '',
    JSON.stringify(teacherIds),
    Number(level.totalClasses) || 12,
    level.isActive !== false ? 1 : 0,
    level.color || '#3b82f6',
    new Date().toISOString()
  );
  return { id, ...level };
}

export function deleteLevelRecord(id) {
  return db.prepare('DELETE FROM levels WHERE id = ?').run(id);
}

export function saveHomeworkRecord(hw) {
  const id = hw.id || `hw-${Date.now()}`;
  db.prepare(`
    INSERT OR REPLACE INTO homework (id, levelId, title, description, dueDate, createdAt)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    id,
    hw.levelId,
    hw.title,
    hw.description || '',
    hw.dueDate || '',
    hw.createdAt || new Date().toISOString()
  );
  return { id, ...hw };
}

export function deleteHomeworkRecord(id) {
  const transaction = db.transaction(() => {
    db.prepare('DELETE FROM homework_submissions WHERE homeworkId = ?').run(id);
    db.prepare('DELETE FROM homework WHERE id = ?').run(id);
  });
  transaction();
  return { success: true };
}

export function toggleSubmissionRecord({ studentId, homeworkId, isCompleted, notes }) {
  const nowIso = new Date().toISOString();
  const existing = db.prepare('SELECT id, completedAt, notes FROM homework_submissions WHERE studentId = ? AND homeworkId = ?').get(studentId, homeworkId);

  if (existing) {
    db.prepare(`
      UPDATE homework_submissions
      SET isCompleted = ?, completedAt = ?, notes = ?, updatedAt = ?
      WHERE id = ?
    `).run(
      isCompleted ? 1 : 0,
      isCompleted ? (existing.completedAt || nowIso) : null,
      notes !== undefined ? notes : existing.notes,
      nowIso,
      existing.id
    );
    return { id: existing.id, isCompleted };
  } else {
    const id = `sub-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    db.prepare(`
      INSERT INTO homework_submissions (id, studentId, homeworkId, isCompleted, completedAt, notes, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      id,
      studentId,
      homeworkId,
      isCompleted ? 1 : 0,
      isCompleted ? nowIso : null,
      notes || '',
      nowIso
    );
    return { id, isCompleted };
  }
}

export function updateSettingsMap(settingsObj) {
  const insertSetting = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
  const transaction = db.transaction(() => {
    for (const [key, val] of Object.entries(settingsObj)) {
      insertSetting.run(key, typeof val === 'object' ? JSON.stringify(val) : String(val));
    }
  });
  transaction();
  return true;
}

export function clearAllProductionData() {
  const transaction = db.transaction(() => {
    db.prepare('DELETE FROM attendance').run();
    db.prepare('DELETE FROM homework_submissions').run();
    db.prepare('DELETE FROM students').run();
  });
  transaction();
  return getAllData();
}

// Inicializar la base de datos de inmediato al importar
initDb();
