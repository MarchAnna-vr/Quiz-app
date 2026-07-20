const Database = require('better-sqlite3');
const db = new Database('quiz.db');

db.exec(`
  -- пользователи
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT DEFAULT 'player',  -- 'player' или 'organizer'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  -- квизы
  CREATE TABLE IF NOT EXISTS quizzes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT,
    time_per_question INTEGER DEFAULT 30,
    organizer_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (organizer_id) REFERENCES users(id)
  );

  -- вопросики
  CREATE TABLE IF NOT EXISTS questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    quiz_id INTEGER,
    question_text TEXT NOT NULL,
    image_url TEXT,              -- для вопросов с картинкой
    type TEXT DEFAULT 'single',  -- 'single' или 'multiple'
    correct_answers TEXT NOT NULL, -- JSON массив индексов
    options TEXT NOT NULL,         -- JSON массив вариантов
    points INTEGER DEFAULT 100,
    FOREIGN KEY (quiz_id) REFERENCES quizzes(id)
  );

  -- комнаты
  CREATE TABLE IF NOT EXISTS rooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,   -- 6-значный код
    quiz_id INTEGER,
    organizer_id INTEGER,
    status TEXT DEFAULT 'waiting', -- waiting/active/finished
    current_question INTEGER DEFAULT 0,
    started_at DATETIME,
    finished_at DATETIME,
    FOREIGN KEY (quiz_id) REFERENCES quizzes(id),
    FOREIGN KEY (organizer_id) REFERENCES users(id)
  );

  -- участники комнаты
  CREATE TABLE IF NOT EXISTS room_players (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    room_id INTEGER,
    user_id INTEGER,
    score INTEGER DEFAULT 0,
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (room_id) REFERENCES rooms(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  -- ответы
  CREATE TABLE IF NOT EXISTS answers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    room_id INTEGER,
    user_id INTEGER,
    question_id INTEGER,
    selected_options TEXT,  -- JSON массив
    is_correct INTEGER,     -- 0 или 1
    points_earned INTEGER DEFAULT 0,
    answered_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (room_id) REFERENCES rooms(id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (question_id) REFERENCES questions(id)
  );
`);

console.log('База данных инициализирована');
module.exports = db;
