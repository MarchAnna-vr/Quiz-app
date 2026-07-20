import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await axios.post('http://localhost:5000/api/auth/login', form);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка входа');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="glitch-title" data-text="QUIZ SYSTEM">
          QUIZ SYSTEM
        </div>
        <div className="auth-card">
          <h2 className="neon-text">ВОЙТИ В СИСТЕМУ</h2>
          
          {error && <div className="error-msg">{error}</div>}
          
          <form onSubmit={handleSubmit}>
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
                placeholder="••••••••"
                value={form.password}
                onChange={e => setForm({...form, password: e.target.value})}
                required
              />
            </div>

            <button className="cyber-btn primary" type="submit" disabled={loading}>
              {loading ? 'ПОДКЛЮЧЕНИЕ...' : 'ВОЙТИ'}
            </button>
          </form>

          <p className="auth-link">
            Нет аккаунта? <Link to="/register">РЕГИСТРАЦИЯ</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
