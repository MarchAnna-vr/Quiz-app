import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function OrganizerDashboard() {
  const [quizzes, setQuizzes] = useState([]);
  const [history, setHistory] = useState([]);
  const [activeTab, setActiveTab] = useState('quizzes');
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));
  const token = localStorage.getItem('token');

  const headers = { Authorization: `Bearer ${token}` };

  useEffect(() => {
    fetchQuizzes();
    fetchHistory();
  }, []);

  const fetchQuizzes = async () => {
    const res = await axios.get('http://localhost:5000/api/quizzes/my', { headers });
    setQuizzes(res.data);
  };

  const fetchHistory = async () => {
    const res = await axios.get('http://localhost:5000/api/rooms/organizer/history', { headers });
    setHistory(res.data);
  };

  const createRoom = async (quizId) => {
    const res = await axios.post(
      'http://localhost:5000/api/rooms',
      { quiz_id: quizId },
      { headers }
    );
    navigate(`/organizer/room/${res.data.roomCode}`);
  };

  const logout = () => {
    localStorage.clear();
    navigate('/login');
  };

  return (
    <div className="dashboard">
      {/* Header */}
      <header className="cyber-header">
        <div className="header-left">
          <span className="neon-text logo">⚡ QUIZ SYSTEM</span>
        </div>
        <div className="header-center">
          <span className="user-info">👑 {user.username}</span>
        </div>
        <div className="header-right">
          <button className="cyber-btn small" onClick={logout}>ВЫЙТИ</button>
        </div>
      </header>

      {/* Tabs */}
      <div className="tabs">
        <button
          className={`tab-btn ${activeTab === 'quizzes' ? 'active' : ''}`}
          onClick={() => setActiveTab('quizzes')}
        >
          МОИ КВИЗЫ
        </button>
        <button
          className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          ИСТОРИЯ
        </button>
      </div>

      {/* Content */}
      <div className="dashboard-content">
        {activeTab === 'quizzes' && (
          <div>
            <button
              className="cyber-btn primary create-btn"
              onClick={() => navigate('/organizer/create')}
            >
              + СОЗДАТЬ КВИЗ
            </button>

            <div className="quiz-grid">
              {quizzes.map(quiz => (
                <div key={quiz.id} className="quiz-card">
                  <div className="quiz-card-header">
                    <h3>{quiz.title}</h3>
                    <span className="badge">{quiz.category || 'Общие'}</span>
                  </div>
                  <div className="quiz-card-info">
                    <span>📝 {quiz.question_count} вопросов</span>
                    <span>⏱️ {quiz.time_per_question}с на вопрос</span>
                  </div>
                  <button
                    className="cyber-btn primary full-width"
                    onClick={() => createRoom(quiz.id)}
                  >
                    🚀 ЗАПУСТИТЬ
                  </button>
                </div>
              ))}

              {quizzes.length === 0 && (
                <div className="empty-state">
                  <p>У тебя пока нет квизов</p>
                  <button
                    className="cyber-btn primary"
                    onClick={() => navigate('/organizer/create')}
                  >
                    СОЗДАТЬ ПЕРВЫЙ КВИЗ
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="history-list">
            {history.map((room, i) => (
              <div key={i} className="history-card">
                <h3>{room.title}</h3>
                <div className="history-info">
                  <span>👥 {room.players_count} участников</span>
                  <span>📅 {new Date(room.finished_at).toLocaleDateString('ru-RU')}</span>
                  <span className="room-code">#{room.code}</span>
                </div>
              </div>
            ))}
            {history.length === 0 && (
              <p className="empty-state">Ещё не было проведено квизов</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
