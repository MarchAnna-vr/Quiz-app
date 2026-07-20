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

// создание
router.post('/', auth, (req, res) => {
  const { title, category, time_per_question } = req.body;
  
  const result = db.prepare(`
    INSERT INTO quizzes (title, category, time_per_question, organizer_id)
    VALUES (?, ?, ?, ?)
  `).run(title, category, time_per_question || 30, req.user.id);

  res.json({ success: true, quizId: result.lastInsertRowid });
});

// добавить вопросик
router.post('/:quizId/questions', auth, (req, res) => {
  const { question_text, image_url, type, options, correct_answers, points } = req.body;
  const { quizId } = req.params;

  const result = db.prepare(`
    INSERT INTO questions (quiz_id, question_text, image_url, type, options, correct_answers, points)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    quizId,
    question_text,
    image_url || null,
    type || 'single',
    JSON.stringify(options),
    JSON.stringify(correct_answers),
    points || 100
  );

  res.json({ success: true, questionId: result.lastInsertRowid });
});

router.get('/my', auth, (req, res) => {
  const quizzes = db.prepare(`
    SELECT q.*, COUNT(qu.id) as question_count
    FROM quizzes q
    LEFT JOIN questions qu ON q.id = qu.quiz_id
    WHERE q.organizer_id = ?
    GROUP BY q.id
    ORDER BY q.created_at DESC
  `).all(req.user.id);

  res.json(quizzes);
});

router.get('/:id', auth, (req, res) => {
  const quiz = db.prepare('SELECT * FROM quizzes WHERE id = ?').get(req.params.id);
  if (!quiz) return res.status(404).json({ error: 'Квиз не найден' });

  const questions = db.prepare(
    'SELECT * FROM questions WHERE quiz_id = ?'
  ).all(req.params.id);

  res.json({ ...quiz, questions });
});

router.get('/history/player', auth, (req, res) => {
  const history = db.prepare(`
    SELECT r.code, r.started_at, r.finished_at, q.title, 
           rp.score,
           (SELECT COUNT(*) FROM room_players WHERE room_id = r.id) as players_count,
           (SELECT COUNT(*) FROM room_players WHERE room_id = r.id AND score > rp.score) + 1 as place
    FROM room_players rp
    JOIN rooms r ON rp.room_id = r.id
    JOIN quizzes q ON r.quiz_id = q.id
    WHERE rp.user_id = ? AND r.status = 'finished'
    ORDER BY r.finished_at DESC
  `).all(req.user.id);

  res.json(history);
});

module.exports = router;
