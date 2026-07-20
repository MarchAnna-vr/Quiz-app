import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const CATEGORIES = ['Общие знания', 'Наука', 'История', 'Технологии', 'Спорт', 'Кино', 'Музыка'];

function QuestionForm({ index, onSave, onRemove }) {
  const [q, setQ] = useState({
    question_text: '',
    image_url: '',
    type: 'single',
    options: ['', '', '', ''],
    correct_answers: [],
    points: 100
  });

  const updateOption = (i, val) => {
    const opts = [...q.options];
    opts[i] = val;
    setQ({...q, options: opts});
  };

  const toggleCorrect = (i) => {
    if (q.type === 'single') {
      setQ({...q, correct_answers: [i]});
    } else {
      const ca = q.correct_answers.includes(i)
        ? q.correct_answers.filter(x => x !== i)
        : [...q.correct_answers, i];
      setQ({...q, correct_answers: ca});
    }
  };

  const save = () => {
    if (!q.question_text) return alert('Введи вопрос!');
    if (q.options.some(o => !o)) return alert('Заполни все варианты!');
    if (q.correct_answers.length === 0) return alert('Выбери правильный ответ!');
    onSave(q);
  };

  return (
    <div className="question-form">
      <div className="question-header">
        <h3 className="neon-text">ВОПРОС {index + 1}</h3>
        <button className="cyber-btn danger small" onClick={onRemove}>✕</button>
      </div>

      <div className="form-group">
        <label className="cyber-label">ТЕКСТ ВОПРОСА</label>
        <textarea
          className="cyber-input"
          value={q.question_text}
          onChange={e => setQ({...q, question_text: e.target.value})}
          placeholder="Введи вопрос..."
          rows={2}
        />
      </div>

      <div className="form-group">
        <label className="cyber-label">ИЗОБРАЖЕНИЕ (необязательно)</label>
        <input
          className="cyber-input"
          placeholder="https://example.com/image.jpg"
          value={q.image_url}
          onChange={e => setQ({...q, image_url: e.target.value})}
        />
        {q.image_url && (
          <img src={q.image_url} alt="preview" className="image-preview" />
        )}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label className="cyber-label">ТИП</label>
          <select
            className="cyber-input"
            value={q.type}
            onChange={e => setQ({...q, type: e.target.value, correct_answers: []})}
          >
            <option value="single">Один ответ</option>
            <option value="multiple">Несколько ответов</option>
          </select>
        </div>

        <div className="form-group">
          <label className="cyber-label">ОЧКИ</label>
          <input
            className="cyber-input"
            type="number"
            value={q.points}
            onChange={e => setQ({...q, points: Number(e.target.value)})}
            min={10}
            max={1000}
          />
        </div>
      </div>

      <div className="options-grid">
        {q.options.map((opt, i) => (
          <div
            key={i}
            className={`option-item ${q.correct_answers.includes(i) ? 'correct' : ''}`}
          >
            <input
              className="cyber-input"
              placeholder={`Вариант ${i + 1}`}
              value={opt}
              onChange={e => updateOption(i, e.target.value)}
            />
            <button
              type="button"
              className={`correct-btn ${q.correct_answers.includes(i) ? 'active' : ''}`}
              onClick={() => toggleCorrect(i)}
            >
              {q.correct_answers.includes(i) ? '✓' : '○'}
            </button>
          </div>
        ))}
      </div>

      <button className="cyber-btn success" onClick={save}>
        СОХРАНИТЬ ВОПРОС
      </button>
    </div>
  );
}

export default function CreateQuiz() {
  const [quizData, setQuizData] = useState({
    title: '',
    category: 'Общие знания',
    time_per_question: 30
  });
  const [questions, setQuestions] = useState([]);
  const [drafts, setDrafts] = useState([0]); // индексы форм
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  const saveQuestion = (index, data) => {
    const newQ = [...questions];
    newQ[index] = data;
    setQuestions(newQ);
  };

  const saveQuiz = async () => {
    if (!quizData.title) return alert('Введи название!');
    if (questions.length === 0) return alert('Добавь хотя бы один вопрос!');

    setSaving(true);
    try {
      // создание квиза
      const quizRes = await axios.post(
        'http://localhost:5000/api/quizzes',
        quizData,
        { headers }
      );
      const quizId = quizRes.data.quizId;

      // вопросы добавляем
      for (const q of questions) {
        await axios.post(
          `http://localhost:5000/api/quizzes/${quizId}/questions`,
          q,
          { headers }
        );
      }

      alert('Квиз создан! 🎉');
      navigate('/organizer');
    } catch (err) {
      alert('Ошибка: ' + (err.response?.data?.error || err.message));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="create-quiz">
      <header className="cyber-header">
        <button className="cyber-btn small" onClick={() => navigate('/organizer')}>
          ← НАЗАД
        </button>
        <h1 className="neon-text">СОЗДАТЬ КВИЗ</h1>
        <div />
      </header>

      <div className="create-content">
        {/* Настройки квиза */}
        <div className="quiz-settings-card">
          <h2 className="neon-text">НАСТРОЙКИ</h2>

          <div className="form-group">
            <label className="cyber-label">НАЗВАНИЕ</label>
            <input
              className="cyber-input"
              placeholder="Крутой квиз #1"
              value={quizData.title}
              onChange={e => setQuizData({...quizData, title: e.target.value})}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="cyber-label">КАТЕГОРИЯ</label>
              <select
                className="cyber-input"
                value={quizData.category}
                onChange={e => setQuizData({...quizData, category: e.target.value})}
              >
                {CATEGORIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="cyber-label">ВРЕМЯ НА ВОПРОС (сек)</label>
              <input
                className="cyber-input"
                type="number"
                value={quizData.time_per_question}
                onChange={e => setQuizData({...quizData, time_per_question: Number(e.target.value)})}
                min={10}
                max={120}
              />
            </div>
          </div>
        </div>

        {/* Вопросы */}
        <div className="questions-section">
          <div className="section-header">
            <h2 className="neon-text">
              ВОПРОСЫ ({questions.filter(Boolean).length} сохранено)
            </h2>
          </div>

          {drafts.map((_, i) => (
            <QuestionForm
              key={i}
              index={i}
              onSave={(data) => saveQuestion(i, data)}
              onRemove={() => {
                const newDrafts = drafts.filter((_, di) => di !== i);
                setDrafts(newDrafts);
                const newQ = questions.filter((_, qi) => qi !== i);
                setQuestions(newQ);
              }}
            />
          ))}

          <button
            className="cyber-btn secondary add-btn"
            onClick={() => setDrafts([...drafts, drafts.length])}
          >
            + ДОБАВИТЬ ВОПРОС
          </button>
        </div>

        <button
          className="cyber-btn primary save-quiz-btn"
          onClick={saveQuiz}
          disabled={saving}
        >
          {saving ? 'СОХРАНЕНИЕ...' : 'СОХРАНИТЬ КВИЗ'}
        </button>
      </div>
    </div>
  );
}
