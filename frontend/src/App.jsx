import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import OrganizerDashboard from './components/Organizer/Dashboard';
import CreateQuiz from './components/Organizer/CreateQuiz';
import QuizControl from './components/Organizer/QuizControl';
import PlayerDashboard from './components/Player/Dashboard';
import JoinRoom from './components/Player/JoinRoom';
import GamePlay from './components/Player/GamePlay';
import './App.css';

// Защищённый маршрут
function PrivateRoute({ children, role }) {
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  if (!user) return <Navigate to="/login" />;
  if (role && user.role !== role) return <Navigate to="/" />;
  return children;
}

function Home() {
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  if (!user) return <Navigate to="/login" />;
  if (user.role === 'organizer') return <Navigate to="/organizer" />;
  return <Navigate to="/player" />;
}

export default function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Организатор */}
          <Route path="/organizer" element={
            <PrivateRoute role="organizer">
              <OrganizerDashboard />
            </PrivateRoute>
          } />
          <Route path="/organizer/create" element={
            <PrivateRoute role="organizer">
              <CreateQuiz />
            </PrivateRoute>
          } />
          <Route path="/organizer/room/:roomCode" element={
            <PrivateRoute role="organizer">
              <QuizControl />
            </PrivateRoute>
          } />

          {/* Игрок */}
          <Route path="/player" element={
            <PrivateRoute role="player">
              <PlayerDashboard />
            </PrivateRoute>
          } />
          <Route path="/join" element={
            <PrivateRoute role="player">
              <JoinRoom />
            </PrivateRoute>
          } />
          <Route path="/game/:roomCode" element={
            <PrivateRoute role="player">
              <GamePlay />
            </PrivateRoute>
          } />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
