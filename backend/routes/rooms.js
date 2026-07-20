const router = require('express').Router();
const db = require('../database');
const jwt = require('jsonwebtoken');

const SECRET = process.env.JWT_SECRET || 'cyberpunk_quiz_secret';

function auth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Нет токена' });
  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Неверный токен' });
  }
}

// кен кода для комнаты
function generateCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// создать комнату
router.post('/', auth, (req, res) => {
  const { quiz_id } = req.body;
  
  // проверка
  const quiz = db.prepare(
    'SELECT * FROM quizzes WHERE id = ? AND organizer_id = ?'
  ).get(quiz_id, req.user.id);

  if (!quiz) return res.status(403).json({ error: 'Нет доступа' });

  const code = generateCode();

  const result = db.prepare(`
    INSERT INTO rooms (code, quiz_id, organizer_id)
    VALUES (?, ?, ?)
  `).run(code, quiz_id, req.user.id);

  res.json({ success: true, roomCode: code, roomId: result.lastInsertRowid });
});

// проверка по коду
router.get('/check/:code', (req, res) => {
  const room = db.prepare(`
    SELECT r.*, q.title FROM rooms r
    JOIN quizzes q ON r.quiz_id = q.id
    WHERE r.code = ?
  `).get(req.params.code);

  if (!room) return res.status(404).json({ error: 'Комната не найдена' });
  res.json(room);
});

// история
router.get('/organizer/history', auth, (req, res) => {
  const rooms = db.prepare(`
    SELECT r.*, q.title,
           COUNT(rp.id) as players_count
    FROM rooms r
    JOIN quizzes q ON r.quiz_id = q.id
    LEFT JOIN room_players rp ON r.id = rp.room_id
    WHERE r.organizer_id = ? AND r.status = 'finished'
    GROUP BY r.id
    ORDER BY r.finished_at DESC
  `).all(req.user.id);

  res.json(rooms);
});

module.exports = router;
