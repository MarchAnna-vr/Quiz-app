import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function JoinRoom() {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const join = async (e) => {
    e.preventDefault();
    try {
      await axios.get(`http://localhost:5000/api/rooms/check/${code.toUpperCase()}`);
      navigate(`/game/${code.toUpperCase()}`);
    } catch {
      setError('Комната не найдена. Проверь код.');
    }
  };

  return (
    <div className="join-page">
      <div className="join-container">
        <h1 className="glitch-title" data-text="QUIZ">QUIZ</h1>
        <div className="join-card">
          <h2 className="neon-text">ВВЕДИ КОД КОМНАТЫ</h2>
          {error && <div className="error-msg">{error}</div>}
          <form onSubmit={join}>
            <input
              className="cyber-input code-input"
              placeholder="ABC123"
              value={code}
              onChange={e => setCode(e.target.value.toUpperCase())}
              maxLength={6}
              required
            />
            <button className="cyber-btn primary full-width" type="submit">
              ПОДКЛЮЧИТЬСЯ
            </button>
          </form>
          <button
            className="cyber-btn secondary"
            onClick={() => navigate('/player')}
          >
            ← НАЗАД
          </button>
        </div>
      </div>
    </div>
  );
}
