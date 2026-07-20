import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function PlayerDashboard() {
  const [history, setHistory] = useState([]);
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));
  const token = localStorage.getItem('token');

  useEffect(() => {
    axios.get('http://localhost:5000/api/quizzes/history/player', {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => setHistory(res.data));
  }, []);

  return (
    <div className="dashboard">
      <header className="cyber-header">
        <span className="neon-text logo">⚡ QUIZ SYSTEM</span>
        <span className="user-info">🎮 {user.username}</span>
        <button className="cyber-btn small" onClick={() => { localStorage.clear(); navigate('/login'); }}>
          ВЫЙТИ
        </button>
      </header>

      <div className="dashboard-content">
        <button
          className="cyber-btn primary big-btn"
          onClick={() => navigate('/join')}
        >
          ВОЙТИ В КВИЗ
        </button>

        <div className="history-section">
          <h2 className="neon-text">МОЯ ИСТОРИЯ</h2>
          {history.map((item, i) => (
            <div key={i} className="history-card">
              <h3>{item.title}</h3>
              <div className="history-info">
                <span>🏆 {item.place} место</span>
                <span>⚡ {item.score} очков</span>
                <span>👥 {item.players_count} игроков</span>
                <span>📅 {new Date(item.finished_at).toLocaleDateString('ru-RU')}</span>
              </div>
            </div>
          ))}
          {history.length === 0 && (
            <p className="empty-state">Ты ещё не участвовал в квизах</p>
          )}
        </div>
      </div>
    </div>
  );
}
