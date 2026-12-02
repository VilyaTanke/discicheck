// server/server.js
// Servidor Express y API REST para Discipulado Check-in con SQLite
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import {
  getAllData,
  saveAllData,
  recordAttendanceRecord,
  deleteAttendanceRecord,
  saveStudentRecord,
  deleteStudentRecord,
  saveTeacherRecord,
  deleteTeacherRecord,
  saveLevelRecord,
  deleteLevelRecord,
  savePeriodRecord,
  deletePeriodRecord,
  saveHomeworkRecord,
  deleteHomeworkRecord,
  toggleSubmissionRecord,
  updateSettingsMap,
  clearAllProductionData,
  seedInitialData,
} from './db.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares
app.use(cors());
app.use(express.json({ limit: '15mb' }));

// ═══ API Endpoints ═══

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'discicheck-sqlite-api',
    time: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Obtener todos los datos consolidados
app.get('/api/data', (req, res) => {
  try {
    const data = getAllData();
    res.json(data);
  } catch (err) {
    console.error('Error al obtener datos:', err);
    res.status(500).json({ error: 'Error al consultar la base de datos', details: err.message });
  }
});

// Sincronizar / guardar todo el lote de datos
app.post('/api/sync', (req, res) => {
  try {
    const payload = req.body;
    saveAllData(payload);
    res.json({ success: true, message: 'Datos guardados correctamente', data: getAllData() });
  } catch (err) {
    console.error('Error al sincronizar datos:', err);
    res.status(500).json({ error: 'Error al sincronizar datos en SQLite', details: err.message });
  }
});

// Asistencias
app.post('/api/attendance', (req, res) => {
  try {
    const result = recordAttendanceRecord(req.body);
    res.json({ success: true, ...result });
  } catch (err) {
    console.error('Error al registrar asistencia:', err);
    res.status(500).json({ error: 'Error al registrar asistencia', details: err.message });
  }
});

app.delete('/api/attendance/:id', (req, res) => {
  try {
    deleteAttendanceRecord(req.params.id);
    res.json({ success: true });
  } catch (err) {
    console.error('Error al eliminar asistencia:', err);
    res.status(500).json({ error: 'Error al eliminar registro', details: err.message });
  }
});

// Estudiantes
app.post('/api/students', (req, res) => {
  try {
    const student = saveStudentRecord(req.body);
    res.json({ success: true, student });
  } catch (err) {
    console.error('Error al guardar estudiante:', err);
    res.status(500).json({ error: 'Error al guardar estudiante', details: err.message });
  }
});

app.delete('/api/students/:id', (req, res) => {
  try {
    deleteStudentRecord(req.params.id);
    res.json({ success: true });
  } catch (err) {
    console.error('Error al eliminar estudiante:', err);
    res.status(500).json({ error: 'Error al eliminar estudiante', details: err.message });
  }
});

// Profesores
app.post('/api/teachers', (req, res) => {
  try {
    const teacher = saveTeacherRecord(req.body);
    res.json({ success: true, teacher });
  } catch (err) {
    console.error('Error al guardar profesor:', err);
    res.status(500).json({ error: 'Error al guardar profesor', details: err.message });
  }
});

app.delete('/api/teachers/:id', (req, res) => {
  try {
    deleteTeacherRecord(req.params.id);
    res.json({ success: true });
  } catch (err) {
    console.error('Error al eliminar profesor:', err);
    res.status(500).json({ error: 'Error al eliminar profesor', details: err.message });
  }
});

// Niveles
app.post('/api/levels', (req, res) => {
  try {
    const level = saveLevelRecord(req.body);
    res.json({ success: true, level });
  } catch (err) {
    console.error('Error al guardar nivel:', err);
    res.status(500).json({ error: 'Error al guardar nivel', details: err.message });
  }
});

app.delete('/api/levels/:id', (req, res) => {
  try {
    deleteLevelRecord(req.params.id);
    res.json({ success: true });
  } catch (err) {
    console.error('Error al eliminar nivel:', err);
    res.status(500).json({ error: 'Error al eliminar nivel', details: err.message });
  }
});

// Periodos por Nivel
app.post('/api/periods', (req, res) => {
  try {
    const period = savePeriodRecord(req.body);
    res.json({ success: true, period });
  } catch (err) {
    console.error('Error al guardar periodo:', err);
    res.status(500).json({ error: 'Error al guardar periodo', details: err.message });
  }
});

app.delete('/api/periods/:id', (req, res) => {
  try {
    deletePeriodRecord(req.params.id);
    res.json({ success: true });
  } catch (err) {
    console.error('Error al eliminar periodo:', err);
    res.status(500).json({ error: 'Error al eliminar periodo', details: err.message });
  }
});

// Tareas / Deberes
app.post('/api/homework', (req, res) => {
  try {
    const homework = saveHomeworkRecord(req.body);
    res.json({ success: true, homework });
  } catch (err) {
    console.error('Error al guardar deber:', err);
    res.status(500).json({ error: 'Error al guardar deber', details: err.message });
  }
});

app.delete('/api/homework/:id', (req, res) => {
  try {
    deleteHomeworkRecord(req.params.id);
    res.json({ success: true });
  } catch (err) {
    console.error('Error al eliminar deber:', err);
    res.status(500).json({ error: 'Error al eliminar deber', details: err.message });
  }
});

app.post('/api/homework/submission', (req, res) => {
  try {
    const result = toggleSubmissionRecord(req.body);
    res.json({ success: true, ...result });
  } catch (err) {
    console.error('Error al actualizar entrega de tarea:', err);
    res.status(500).json({ error: 'Error al actualizar entrega', details: err.message });
  }
});

// Configuración y Datos de la Iglesia
app.post('/api/settings', (req, res) => {
  try {
    updateSettingsMap(req.body);
    res.json({ success: true });
  } catch (err) {
    console.error('Error al guardar ajustes:', err);
    res.status(500).json({ error: 'Error al actualizar configuración', details: err.message });
  }
});

// Reinicio de datos
app.post('/api/reset', (req, res) => {
  try {
    seedInitialData();
    res.json({ success: true, message: 'Base de datos reiniciada a valores iniciales', data: getAllData() });
  } catch (err) {
    console.error('Error al resetear base de datos:', err);
    res.status(500).json({ error: 'Error al resetear base de datos', details: err.message });
  }
});

app.post('/api/clear', (req, res) => {
  try {
    const data = clearAllProductionData();
    res.json({ success: true, message: 'Registros de producción limpiados', data });
  } catch (err) {
    console.error('Error al limpiar registros:', err);
    res.status(500).json({ error: 'Error al limpiar datos', details: err.message });
  }
});

// ═══ Servir Frontend en Producción ═══
const DIST_PATH = path.resolve(__dirname, '../dist');

if (fs.existsSync(DIST_PATH)) {
  app.use(express.static(DIST_PATH));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      return res.sendFile(path.join(DIST_PATH, 'index.html'));
    }
    next();
  });
}

// Iniciar servidor
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Servidor DiscipCheck (SQLite) activo en http://localhost:${PORT}`);
  console.log(`📁 Directorio de frontend: ${fs.existsSync(DIST_PATH) ? 'Encontrado (Modo Producción)' : 'No encontrado (Requiere npm run build)'}`);
});
