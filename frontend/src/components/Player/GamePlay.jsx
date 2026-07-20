import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';

export default function GamePlay() {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const [socket, setSocket] = useState(null);
  const [status, setStatus] = useState('lobby'); // lobby/question/answered/results/finished
  const [players, setPlayers] = useState([]);
  const [quizTitle, setQuizTitle] = useState('');
  const [question, setQuestion] = useState(null);
  const [selected, setSelected] = useState([]);
  const [answerResult, setAnswerResult] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [myScore, setMyScore] = useState(0);
  const user = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    const s = io('http://localhost:5000');
    setSocket(s);

    s.emit('player:join', {
      roomCode,
      userId: user.id,
      username: user.username
    });

    s.on('player:joined', ({ quizTitle }) => {
      setQuizTitle(quizTitle);
    });

    s.on('lobby:update', ({ players }) => {
      setPlayers(players);
    });

    s.on('error', ({ message }) => {
      alert(message);
      navigate('/player');
    });

    s.on('quiz:started', () => {
      setStatus('waiting');
    });

    s.on('question:show', (q) => {
      setQuestion(q);
      setSelected([]);
      setAnswerResult(null);
      setStatus('question');
      startTimer(q.timeLimit, s);
    });

    s.on('answer:result', ({ isCorrect, pointsEarned, correctAnswers }) => {
      setAnswerResult({ isCorrect, pointsEarned, correctAnswers });
      setMyScore(prev => prev + pointsEarned);
      setStatus('answered');
    });

    s.on('answer:late', () => {
      setStatus('answered');
      setAnswerResult({ isCorrect: false, pointsEarned: 0, message: 'Не успел!' });
    });

    s.on('question:results', ({ leaderboard }) => {
      setLeaderboard(leaderboard);
      setStatus('results');
    });

    s.on('quiz:finished', ({ leaderboard }) => {
      setLeaderboard(leaderboard);
      setStatus('finished');
    });

    return () => s.disconnect();
  }, [roomCode]);

  let timerInterval = null;
  const startTimer = (seconds, s) => {
    setTimeLeft(seconds);
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerInterval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const selectOption = (i) => {
    if (status !== 'question' || !question) return;

    if (question.type === 'single') {
      setSelected([i]);
    } else {
      setSelected(prev =>
        prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i]
      );
    }
  };

  const submitAnswer = () => {
    if (selected.length === 0) return;
    socket.emit('answer:submit', {
      roomCode,
      questionId: question.id,
      selectedOptions: selected,
      userId: user.id
    });
    setStatus('answered');
  };

  // лобби
  if (status === 'lobby') {
    return (
      <div className="game-page lobby">
        <h1 className="neon-text">{quizTitle}</h1>
        <p className="neon-text">КОД: {roomCode}</p>
        <div className="players-lobby">
          <h3>ИГРОКИ ({players.length})</h3>
          {players.map((p, i) => (
            <div key={i} className="player-chip">{p.username}</div>
          ))}
        </div>
        <p className="waiting-text">Ждём организатора...</p>
      </div>
    );
  }

  // вопрос
  if (status === 'question' && question) {
    return (
      <div className="game-page question-page">
        <div className="game-header">
          <span>{question.questionNumber}/{question.totalQuestions}</span>
          <div className={`timer-circle ${timeLeft <= 5 ? 'danger' : ''}`}>
            {timeLeft}
          </div>
          <span className="my-score">⚡ {myScore}</span>
        </div>

        <div className="question-card">
          <h2>{question.text}</h2>
          {question.image_url && (
            <img src={question.image_url} alt="question" className="question-img" />
          )}
        </div>

        <div className="options-grid player">
          {question.options.map((opt, i) => (
            <button
              key={i}
              className={`option-btn ${selected.includes(i) ? 'selected' : ''}`}
              onClick={() => selectOption(i)}
            >
              <span className="option-letter">{['A','B','C','D'][i]}</span>
              {opt}
            </button>
          ))}
        </div>

        {selected.length > 0 && (
          <button className="cyber-btn primary submit-btn" onClick={submitAnswer}>
            ОТВЕТИТЬ ✓
          </button>
        )}
      </div>
    );
  }

  if (status === 'answered') {
    return (
      <div className="game-page answered-page">
        {answerResult && (
          <div className={`answer-feedback ${answerResult.isCorrect ? 'correct' : 'wrong'}`}>
            {answerResult.isCorrect ? (
              <>
                <div className="feedback-icon">✓</div>
                <h2>ПРАВИЛЬНО!</h2>
                <p className="points-earned">+{answerResult.pointsEarned} очков</p>
              </>
            ) : (
              <>
                <div className="feedback-icon">✗</div>
                <h2>{answerResult.message || 'НЕПРАВИЛЬНО'}</h2>
                <p>+0 очков</p>
              </>
            )}
          </div>
        )}
        <p className="waiting-next">Ждём следующий вопрос...</p>
        <p className="my-score-total">Мои очки: {myScore}</p>
      </div>
    );
  }

  if (status === 'results') {
    const myRank = leaderboard.findIndex(p => p.username === user.username) + 1;
    return (
      <div className="game-page results-page">
        <h2 className="neon-text">ТЕКУЩИЙ СЧЁТ</h2>
        <p>Ты на {myRank} месте</p>
        <div className="leaderboard">
          {leaderboard.slice(0, 5).map((p, i) => (
            <div key={i} className={`lb-row ${p.username === user.username ? 'mine' : ''}`}>
              <span>#{i+1}</span>
              <span>{p.username}</span>
              <span>{p.score}</span>
            </div>
          ))}
        </div>
        <p className="waiting-text">Следующий вопрос скоро...</p>
      </div>
    );
  }

  if (status === 'finished') {
    const myRank = leaderboard.findIndex(p => p.username === user.username) + 1;
    return (
      <div className="game-page final-page">
        <h1 className="glitch-title" data-text="ФИНАЛ">ФИНАЛ</h1>
        <p className="my-place">
          {myRank === 1 ? '🏆 ТЫ ПОБЕДИЛ!' : `Ты занял ${myRank} место`}
        </p>

        <div className="final-leaderboard">
          {leaderboard.map((p, i) => (
            <div key={i} className={`lb-row final ${p.username === user.username ? 'mine' : ''} rank-${i+1}`}>
              <span>{i === 0 ? '🏆' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i+1}`}</span>
              <span>{p.username}</span>
              <span>{p.score} pts</span>
            </div>
          ))}
        </div>

        <button className="cyber-btn primary" onClick={() => navigate('/player')}>
          НА ГЛАВНУЮ
        </button>
      </div>
    );
  }

  return <div className="game-page"><p className="neon-text">Загрузка...</p></div>;
}
