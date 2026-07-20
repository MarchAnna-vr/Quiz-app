import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

export default function Register() {
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    role: 'player'
  });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post('http://localhost:5000/api/auth/register', form);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка регистрации');
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="glitch-title" data-text="QUIZ SYSTEM">
          QUIZ SYSTEM
        </div>
        <div className="auth-card">
          <h2 className="neon-text">РЕГИСТРАЦИЯ</h2>
          
          {error && <div className="error-msg">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="cyber-label">ИМЯ ПОЛЬЗОВАТЕЛЯ</label>
              <input
                className="cyber-input"
                placeholder="CyberUser_01"
                value={form.username}
                onChange={e => setForm({...form, username: e.target.value})}
                required
              />
            </div>

            <div className="form-group">
              <label className="cyber-label">EMAIL</label>
              <input
                className="cyber-input"
                type="email"
                placeholder="user@cyber.net"
                value={form.email}
                onChange={e => setForm({...form, email: e.target.value})}
                required
              />
            </div>

            <div className="form-group">
              <label className="cyber-label">ПАРОЛЬ</label>
              <input
                className="cyber-input"
                type="password"
                value={form.password}
                onChange={e => setForm({...form, password: e.target.value})}
                required
              />
            </div>

            {/* Выбор роли */}
            <div className="role-selector">
              <label className="cyber-label">ТИП АККАУНТА</label>
              <div className="role-buttons">
                <button
                  type="button"
                  className={`role-btn ${form.role === 'player' ? 'active' : ''}`}
                  onClick={() => setForm({...form, role: 'player'})}
                >
                  🎮 УЧАСТНИК
                </button>
                <button
                  type="button"
                  className={`role-btn ${form.role === 'organizer' ? 'active' : ''}`}
                  onClick={() => setForm({...form, role: 'organizer'})}
                >
                  👑 ОРГАНИЗАТОР
                </button>
              </div>
            </div>

            <button className="cyber-btn primary" type="submit">
              СОЗДАТЬ АККАУНТ
            </button>
          </form>

          <p className="auth-link">
            Есть аккаунт? <Link to="/login">ВОЙТИ</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
