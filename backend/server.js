require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const db = require('./database');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json());

app.use('/api/auth', require('./routes/auth'));
app.use('/api/quizzes', require('./routes/quizzes'));
app.use('/api/rooms', require('./routes/rooms'));


const activeRooms = {};

io.on('connection', (socket) => {
  console.log(`🔌 Подключился: ${socket.id}`);

  // создание комнаты организтором
  socket.on('organizer:join', ({ roomCode, userId }) => {
    socket.join(roomCode);
    socket.roomCode = roomCode;
    socket.userId = userId;
    socket.isOrganizer = true;

    if (!activeRooms[roomCode]) {
      activeRooms[roomCode] = {
        timer: null,
        questionIndex: 0,
        players: {},
        questionActive: false
      };
    }

    console.log(`Организатор ${userId} вошёл в ${roomCode}`);
    socket.emit('organizer:joined', { success: true });
  });

  socket.on('player:join', ({ roomCode, userId, username }) => {
    // проверка комнаты
    const room = db.prepare(`
      SELECT r.*, q.title FROM rooms r
      JOIN quizzes q ON r.quiz_id = q.id
      WHERE r.code = ? AND r.status = 'waiting'
    `).get(roomCode);

    if (!room) {
      socket.emit('error', { message: 'Комната не найдена или уже началась' });
      return;
    }

    socket.join(roomCode);
    socket.roomCode = roomCode;
    socket.userId = userId;
    socket.username = username;

    const existing = db.prepare(
      'SELECT id FROM room_players WHERE room_id = ? AND user_id = ?'
    ).get(room.id, userId);

    if (!existing) {
      db.prepare(
        'INSERT INTO room_players (room_id, user_id) VALUES (?, ?)'
      ).run(room.id, userId);
    }

    // добавляем в память
    if (activeRooms[roomCode]) {
      activeRooms[roomCode].players[userId] = { username, score: 0 };
    }

    // игроки список
    const players = db.prepare(`
      SELECT u.username, rp.score 
      FROM room_players rp
      JOIN users u ON rp.user_id = u.id
      WHERE rp.room_id = ?
    `).all(room.id);

    io.to(roomCode).emit('lobby:update', { players, quizTitle: room.title });
    socket.emit('player:joined', { roomId: room.id, quizTitle: room.title });
    console.log(`🎮 Игрок ${username} вошёл в ${roomCode}`);
  });

  // старт квиза
  socket.on('quiz:start', ({ roomCode }) => {
    const room = db.prepare(
      'UPDATE rooms SET status = ?, started_at = CURRENT_TIMESTAMP WHERE code = ? RETURNING *'
    ).get('active', roomCode);

    const quiz = db.prepare(`
      SELECT r.quiz_id FROM rooms r WHERE r.code = ?
    `).get(roomCode);

    const questions = db.prepare(
      'SELECT * FROM questions WHERE quiz_id = ? ORDER BY id'
    ).all(quiz.quiz_id);

    activeRooms[roomCode].questions = questions;
    activeRooms[roomCode].questionIndex = 0;

    io.to(roomCode).emit('quiz:started', { totalQuestions: questions.length });

    // первый вопрос
    setTimeout(() => sendQuestion(io, roomCode, activeRooms), 2000);
  });

  // ответ игрока
  socket.on('answer:submit', ({ roomCode, questionId, selectedOptions, userId }) => {
    const room = activeRooms[roomCode];
    if (!room || !room.questionActive) {
      socket.emit('answer:late', { message: 'Время вышло!' });
      return;
    }

    // вопрос
    const question = db.prepare('SELECT * FROM questions WHERE id = ?').get(questionId);
    const correctAnswers = JSON.parse(question.correct_answers);
    const selected = typeof selectedOptions === 'string' 
      ? JSON.parse(selectedOptions) 
      : selectedOptions;

    // проверка на правиьность
    const isCorrect = arraysEqual(
      [...selected].sort(), 
      [...correctAnswers].sort()
    );

    // счет
    const timeElapsed = (Date.now() - room.questionStartTime) / 1000;
    const maxTime = question.time_limit || 30;
    const speedBonus = Math.max(0, Math.round((1 - timeElapsed / maxTime) * 50));
    const pointsEarned = isCorrect ? question.points + speedBonus : 0;

    const dbRoom = db.prepare('SELECT id FROM rooms WHERE code = ?').get(roomCode);
    db.prepare(`
      INSERT INTO answers (room_id, user_id, question_id, selected_options, is_correct, points_earned)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(dbRoom.id, userId, questionId, JSON.stringify(selected), isCorrect ? 1 : 0, pointsEarned);

    if (pointsEarned > 0) {
      db.prepare(`
        UPDATE room_players SET score = score + ? 
        WHERE room_id = ? AND user_id = ?
      `).run(pointsEarned, dbRoom.id, userId);
    }

    // результат
    socket.emit('answer:result', { isCorrect, pointsEarned, correctAnswers });

    // обновление счетчика
    if (!room.answeredPlayers) room.answeredPlayers = new Set();
    room.answeredPlayers.add(userId);

    const totalPlayers = Object.keys(room.players).length;
    if (room.answeredPlayers.size >= totalPlayers) {
      clearTimeout(room.timer);
      room.questionActive = false;
      showResults(io, roomCode, activeRooms);
    }
  });

  // следщ вопрос
  socket.on('quiz:next', ({ roomCode }) => {
    if (!socket.isOrganizer) return;
    clearTimeout(activeRooms[roomCode]?.timer);
    activeRooms[roomCode].questionActive = false;
    activeRooms[roomCode].questionIndex++;
    sendQuestion(io, roomCode, activeRooms);
  });

  socket.on('disconnect', () => {
    const { roomCode, userId, username, isOrganizer } = socket;
    if (roomCode && activeRooms[roomCode]) {
      if (!isOrganizer) {
        delete activeRooms[roomCode].players[userId];
        io.to(roomCode).emit('player:left', { username });
      }
    }
    console.log(`❌ Отключился: ${socket.id}`);
  });
});


function sendQuestion(io, roomCode, activeRooms) {
  const room = activeRooms[roomCode];
  if (!room) return;

  const { questions, questionIndex } = room;

  if (questionIndex >= questions.length) {
    finishQuiz(io, roomCode, activeRooms);
    return;
  }

  const question = questions[questionIndex];
  room.questionActive = true;
  room.questionStartTime = Date.now();
  room.answeredPlayers = new Set();

  const timeLimit = question.time_limit || 30;

  io.to(roomCode).emit('question:show', {
    id: question.id,
    text: question.question_text,
    image_url: question.image_url,
    type: question.type,
    options: JSON.parse(question.options),
    timeLimit,
    questionNumber: questionIndex + 1,
    totalQuestions: questions.length
  });

  // время тайммер
  room.timer = setTimeout(() => {
    room.questionActive = false;
    showResults(io, roomCode, activeRooms);
  }, timeLimit * 1000);
}

function showResults(io, roomCode, activeRooms) {
  const room = activeRooms[roomCode];
  const question = room.questions[room.questionIndex];

  // лидеры
  const dbRoom = db.prepare('SELECT id FROM rooms WHERE code = ?').get(roomCode);
  const leaderboard = db.prepare(`
    SELECT u.username, rp.score
    FROM room_players rp
    JOIN users u ON rp.user_id = u.id
    WHERE rp.room_id = ?
    ORDER BY rp.score DESC
  `).all(dbRoom.id);

  io.to(roomCode).emit('question:results', {
    correctAnswers: JSON.parse(question.correct_answers),
    leaderboard
  });
}

function finishQuiz(io, roomCode, activeRooms) {
  const dbRoom = db.prepare('SELECT id FROM rooms WHERE code = ?').get(roomCode);
  const leaderboard = db.prepare(`
    SELECT u.username, rp.score, rp.user_id
    FROM room_players rp
    JOIN users u ON rp.user_id = u.id
    WHERE rp.room_id = ?
    ORDER BY rp.score DESC
  `).all(dbRoom.id);

  db.prepare(
    'UPDATE rooms SET status = ?, finished_at = CURRENT_TIMESTAMP WHERE code = ?'
  ).run('finished', roomCode);

  io.to(roomCode).emit('quiz:finished', { leaderboard });
  delete activeRooms[roomCode];
}

function arraysEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Сервер запущен на порту ${PORT}`);
});
