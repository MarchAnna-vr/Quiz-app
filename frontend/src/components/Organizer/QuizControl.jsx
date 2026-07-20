import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';

export default function QuizControl() {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const [socket, setSocket] = useState(null);
  const [status, setStatus] = useState('waiting'); // waiting/active/results/finished
  const [players, setPlayers] = useState([]);
  const [quizTitle, setQuizTitle] = useState('');
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [timer, setTimer] = useState(null);
  const user = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    const s = io('http://localhost:5000');
    setSocket(s);

    s.emit('organizer:join', { roomCode, userId: user.id });

    s.on('lobby:update', ({ players, quizTitle }) => {
      setPlayers(players);
      setQuizTitle(quizTitle);
    });

    s.on('question:show', (question) => {
      setCurrentQuestion(question);
      setStatus('active');
      startTimer(question.timeLimit);
    });

    s.on('question:results', ({ correctAnswers, leaderboard }) => {
      setLeaderboard(leaderboard);
      setStatus('results');
      clearInterval(timer);
    });

    s.on('quiz:finished', ({ leaderboard }) => {
      setLeaderboard(leaderboard);
      setStatus('finished');
    });

    return () => s.disconnect();
  }, [roomCode]);

  const startTimer = (seconds) => {
    setTimeLeft(seconds);
    const t = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(t);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    setTimer(t);
  };

  const startQuiz = () => {
    socket.emit('quiz:start', { roomCode });
  };

  const nextQuestion = () => {
    socket.emit('quiz:next', { roomCode });
    setStatus('active');
  };

  return (
    <div className="quiz-control">
      <header className="cyber-header">
        <h1 className="neon-text">{quizTitle}</h1>
        <div className="room-code-display">
          КОД КОМНАТЫ: <span className="big-code">{roomCode}</span>
        </div>
      </header>

      {/* ЛОББИ */}
      {status === 'waiting' && (
        <div className="lobby-screen">
          <p className="join-instruction">
            Участники вводят код: <strong className="neon-text">{roomCode}</strong>
          </p>

          <div className="players-lobby">
            <h3>УЧАСТНИКИ ({players.length})</h3>
            <div className="players-list">
              {players.map((p, i) => (
                <div key={i} className="player-chip">
                  🎮 {p.username}
                </div>
              ))}
            </div>
          </div>

          {players.length > 0 && (
            <button className="cyber-btn primary big-btn" onClick={startQuiz}>
              🚀 НАЧАТЬ КВИЗ
            </button>
          )}

          {players.length === 0 && (
            <p className="waiting-text">Ожидаем участников...</p>
          )}
        </div>
      )}

      {/* АКТИВНЫЙ ВОПРОС */}
      {status === 'active' && currentQuestion && (
        <div className="question-display">
          <div className="question-meta">
            <span>Вопрос {currentQuestion.questionNumber}/{currentQuestion.totalQuestions}</span>
            <div className={`timer-display ${timeLeft <= 5 ? 'danger' : ''}`}>
              ⏱️ {timeLeft}с
            </div>
          </div>

          <div className="question-card">
            <h2>{currentQuestion.text}</h2>
            {currentQuestion.image_url && (
              <img src={currentQuestion.image_url} alt="question" className="question-img" />
            )}
          </div>

          <div className="options-display">
            {currentQuestion.options.map((opt, i) => (
              <div key={i} className="option-display-item">
                <span className="option-letter">
                  {['A', 'B', 'C', 'D'][i]}
                </span>
                {opt}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* РЕЗУЛЬТАТЫ ВОПРОСА */}
      {status === 'results' && (
        <div className="results-screen">
          <h2 className="neon-text">РЕЗУЛЬТАТЫ</h2>
          <div className="leaderboard">
            {leaderboard.slice(0, 5).map((p, i) => (
              <div key={i} className={`lb-row rank-${i + 1}`}>
                <span className="rank">#{i + 1}</span>
                <span className="lb-name">{p.username}</span>
                <span className="lb-score">{p.score} pts</span>
              </div>
            ))}
          </div>
          <button className="cyber-btn primary big-btn" onClick={nextQuestion}>
            СЛЕДУЮЩИЙ ВОПРОС →
          </button>
        </div>
      )}

      {/* ФИНАЛ */}
      {status === 'finished' && (
        <div className="final-screen">
          <h1 className="glitch-title" data-text="КВИЗ ОКОНЧЕН">
            КВИЗ ОКОНЧЕН
          </h1>
          <div className="final-leaderboard">
            {leaderboard.map((p, i) => (
              <div key={i} className={`lb-row final rank-${i + 1}`}>
                <span className="rank">{i === 0 ? '🏆' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i+1}`}</span>
                <span className="lb-name">{p.username}</span>
                <span className="lb-score">{p.score} pts</span>
              </div>
            ))}
          </div>
          <button className="cyber-btn primary" onClick={() => navigate('/organizer')}>
            НА ГЛАВНУЮ
          </button>
        </div>
      )}
    </div>
  );
}
