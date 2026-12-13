const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = 3000;
const sesionesActivas = new Set();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'frontend')));

const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'acreditacion'
});

db.connect((err) => {
  if (err) {
    console.error('Error al conectar a MySQL:', err.message);
    return;
  }
  console.log('Conectado exitosamente a la base de datos MySQL (acreditacion)');
});

function verificarAdmin(req, res, next) {
  const token = req.headers['x-admin-auth'];
  if (token && sesionesActivas.has(token)) {
    next();
  } else {
    res.status(401).json({ error: 'No autorizado. Debes iniciar sesión.' });
  }
}

app.get('/api/servicios', (req, res) => {
  db.query('SELECT * FROM servicios', (err, resultados) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(resultados);
  });
});

app.post('/api/consultas', (req, res) => {
  const { nombre, email, telefono, asunto, mensaje, servicio_id } = req.body;

  if (!nombre || !email || !asunto || !mensaje) {
    return res.status(400).json({ error: 'Todos los campos obligatorios deben completarse.' });
  }

  const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!emailValido) {
    return res.status(400).json({ error: 'El formato del correo electrónico no es válido.' });
  }
  if (mensaje.trim().length < 10) {
    return res.status(400).json({ error: 'El mensaje debe tener al menos 10 caracteres.' });
  }

  const sql = 'INSERT INTO consultas (nombre, email, telefono, asunto, mensaje, servicio_id) VALUES (?, ?, ?, ?, ?, ?)';
  const valores = [nombre.trim(), email.trim(), telefono ? telefono.trim() : null, asunto.trim(), mensaje.trim(), servicio_id || null];

  db.query(sql, valores, (err, resultado) => {
    if (err) return res.status(500).json({ error: err.message });
    res.status(201).json({ mensaje: 'Consulta enviada con éxito', id: resultado.insertId });
  });
});

app.post('/api/login', (req, res) => {
  const { usuario, password } = req.body;
  if (!usuario || !password) {
    return res.status(400).json({ error: 'Falta usuario o contraseña' });
  }

  const sql = 'SELECT * FROM administradores WHERE usuario = ? AND password = ?';
  db.query(sql, [usuario, password], (err, resultados) => {
    if (err) return res.status(500).json({ error: err.message });

    if (resultados.length > 0) {
      const token = crypto.randomUUID();
      sesionesActivas.add(token);
      res.json({ mensaje: 'Login exitoso', token });
    } else {
      res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
    }
  });
});

app.post('/api/logout', verificarAdmin, (req, res) => {
  const token = req.headers['x-admin-auth'];
  sesionesActivas.delete(token);
  res.json({ mensaje: 'Sesión cerrada correctamente' });
});

app.get('/api/consultas', verificarAdmin, (req, res) => {
  const sql = `
    SELECT consultas.*, servicios.nombre AS servicio_nombre 
    FROM consultas 
    LEFT JOIN servicios ON consultas.servicio_id = servicios.id 
    ORDER BY consultas.fecha DESC
  `;
  db.query(sql, (err, resultados) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(resultados);
  });
});

app.get('/api/consultas/:id', verificarAdmin, (req, res) => {
  const { id } = req.params;
  const sql = `
    SELECT consultas.*, servicios.nombre AS servicio_nombre 
    FROM consultas 
    LEFT JOIN servicios ON consultas.servicio_id = servicios.id 
    WHERE consultas.id = ?
  `;
  db.query(sql, [id], (err, resultados) => {
    if (err) return res.status(500).json({ error: err.message });
    if (resultados.length === 0) return res.status(404).json({ error: 'Consulta no encontrada' });
    res.json(resultados[0]);
  });
});

app.patch('/api/consultas/:id/leida', verificarAdmin, (req, res) => {
  const { id } = req.params;
  const { leida } = req.body;

  if (typeof leida !== 'boolean') {
    return res.status(400).json({ error: 'El campo leida debe ser true o false' });
  }

  db.query('UPDATE consultas SET leida = ? WHERE id = ?', [leida, id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ mensaje: 'Estado actualizado' });
  });
});

app.listen(PORT, () => {
  console.log(`Servidor de ConNexo corriendo en http://localhost:${PORT}`);
});
