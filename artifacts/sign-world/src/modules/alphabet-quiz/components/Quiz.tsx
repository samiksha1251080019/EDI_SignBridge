import { forwardRef, useCallback, useImperativeHandle, useMemo, useState } from 'react';
import clsx from 'clsx';
import { ArrowRight, Award, CheckCircle, Clock3, Flame, Lightbulb, RefreshCw, RotateCcw, Star, Target, XCircle } from 'lucide-react';
import { Link } from 'wouter';
import { FLASHCARDS, type Flashcard } from '@/modules/alphabet-flashcards/data/flashcards';

type Mode = 'sign' | 'picture' | 'word' | 'letter';
type Level = 'easy' | 'medium' | 'hard';
type Question = { card: Flashcard; choices: Flashcard[]; mode: Mode };
type QuizExposed = { restart: () => void };
const ROUND_SIZE = 10;
const MODES: { id: Mode; title: string; description: string; icon: string }[] = [
  { id: 'sign', title: 'Read the Sign', description: 'Look at an ISL alphabet handshape and identify its letter.', icon: '🤟' },
  { id: 'picture', title: 'Picture to Letter', description: 'Look at an object and choose its starting letter.', icon: '🖼️' },
  { id: 'word', title: 'Word Detective', description: 'Read a word and find its first letter.', icon: '🔎' },
  { id: 'letter', title: 'Letter to Object', description: 'Choose the object that begins with the given letter.', icon: '🔤' },
];
const shuffle = <T,>(items: T[]) => [...items].sort(() => Math.random() - 0.5);
const makeRound = (mode: Mode, level: Level): Question[] => {
  const pool = mode === 'sign' ? FLASHCARDS.filter(c => c.signImage) : FLASHCARDS;
  return shuffle(pool).slice(0, ROUND_SIZE).map(card => {
    const distractors = shuffle(pool.filter(c => c.letter !== card.letter)).slice(0, level === 'easy' ? 2 : 3);
    return { card, choices: shuffle([card, ...distractors]), mode };
  });
};

export const Quiz = forwardRef<QuizExposed, {}>(function Quiz(_props, ref) {
  const [mode, setMode] = useState<Mode>('sign');
  const [level, setLevel] = useState<Level>('easy');
  const [questions, setQuestions] = useState<Question[]>(() => makeRound('sign', 'easy'));
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [wrong, setWrong] = useState<Question[]>([]);
  const [status, setStatus] = useState<'setup' | 'playing' | 'results'>('setup');
  const [reviewOnly, setReviewOnly] = useState(false);
  const current = questions[index];
  const answered = index + (selected ? 1 : 0);
  const progress = questions.length ? (answered / questions.length) * 100 : 0;
  const isCorrect = selected === current?.card.letter;
  const stats = useMemo(() => {
    try { return JSON.parse(localStorage.getItem('signbridge-quiz-stats') || '{"played":0,"best":0,"correct":0}'); }
    catch { return { played: 0, best: 0, correct: 0 }; }
  }, [status]);

  const start = useCallback((nextMode = mode, nextLevel = level, review = false) => {
    const next = review ? wrong : makeRound(nextMode, nextLevel);
    if (!next.length) return;
    setMode(nextMode); setLevel(nextLevel); setQuestions(next); setIndex(0); setSelected(null);
    setScore(0); setStreak(0); setBestStreak(0); setWrong([]); setReviewOnly(review); setStatus('playing');
  }, [mode, level, wrong]);
  const restart = useCallback(() => start(mode, level, false), [mode, level, start]);
  useImperativeHandle(ref, () => ({ restart }), [restart]);

  const choose = (letter: string) => {
    if (selected || !current) return;
    setSelected(letter);
    if (letter === current.card.letter) {
      setScore(s => s + 1); setStreak(s => { const n = s + 1; setBestStreak(b => Math.max(b, n)); return n; });
    } else {
      setStreak(0); setWrong(w => [...w, current]);
    }
  };
  const next = () => {
    if (index < questions.length - 1) { setIndex(i => i + 1); setSelected(null); return; }
    setStatus('results');
    const old = stats;
    const updated = { played: (old.played || 0) + 1, best: Math.max(old.best || 0, score), correct: (old.correct || 0) + score };
    localStorage.setItem('signbridge-quiz-stats', JSON.stringify(updated));
    localStorage.setItem('signbridge-last-quiz', JSON.stringify({ score, total: questions.length, mode, level, date: new Date().toISOString() }));
  };

  if (status === 'setup') return <div className="sw-quiz-enhanced">
    <div className="sw-quiz-intro"><div><span className="sw-quiz-pill"><Target size={15}/> LEARNING CHECKPOINT</span><h2>Choose your quiz adventure</h2><p>Practise the ISL alphabet in different ways. Start easy and build your confidence!</p></div><div className="sw-quiz-stats-mini"><strong>{stats.played || 0}</strong><span>quizzes played</span><strong>{stats.best || 0}</strong><span>best score / 10</span></div></div>
    <h3 className="sw-quiz-section-label">1. Choose a quiz type</h3><div className="sw-quiz-mode-grid">{MODES.map(m => <button type="button" key={m.id} onClick={() => setMode(m.id)} className={clsx('sw-quiz-mode-card', mode === m.id && 'active')}><span className="sw-quiz-mode-icon">{m.icon}</span><strong>{m.title}</strong><small>{m.description}</small>{mode === m.id && <span className="sw-quiz-selected-tag">Selected ✓</span>}</button>)}</div>
    <h3 className="sw-quiz-section-label">2. Choose difficulty</h3><div className="sw-quiz-levels">{([{id:'easy',name:'Beginner',desc:'3 choices · Build confidence',emoji:'🌱'},{id:'medium',name:'Explorer',desc:'4 choices · Think carefully',emoji:'🚀'},{id:'hard',name:'Challenge',desc:'4 choices · Test your memory',emoji:'🏆'}] as const).map(l => <button type="button" key={l.id} onClick={() => setLevel(l.id)} className={clsx('sw-quiz-level-card', level === l.id && 'active')}><span>{l.emoji}</span><strong>{l.name}</strong><small>{l.desc}</small></button>)}</div>
    <div className="sw-quiz-start-row"><p>✨ 10 questions · Instant feedback · Results and review</p><button className="sw-button" onClick={() => start()} type="button">Start Quiz <ArrowRight size={18}/></button></div>
  </div>;

  if (status === 'results') return <div className="sw-quiz-enhanced sw-quiz-results-enhanced"><span className="sw-quiz-result-emoji">{score === questions.length ? '🏆' : score >= questions.length * .7 ? '🌟' : '💪'}</span><span className="sw-quiz-pill">QUIZ COMPLETED</span><h2>{score === questions.length ? 'Perfect score!' : score >= questions.length * .7 ? 'Amazing effort!' : 'Keep practising!'}</h2><div className="sw-quiz-score-big">{score}<small> / {questions.length}</small></div><p>You got {Math.round(score / questions.length * 100)}% correct in {reviewOnly ? 'your review round' : MODES.find(m => m.id === mode)?.title}.</p><div className="sw-quiz-result-metrics"><div><Award/><strong>{bestStreak}</strong><small>Best streak</small></div><div><Target/><strong>{wrong.length}</strong><small>To practise</small></div><div><Star/><strong>{stats.best || score}</strong><small>Best score</small></div></div><div className="sw-quiz-result-actions"><button className="sw-button" onClick={restart} type="button"><RefreshCw size={17}/> Play Again</button>{wrong.length > 0 && <button className="sw-button sw-button-secondary" onClick={() => start(mode, level, true)} type="button"><RotateCcw size={17}/> Retry mistakes ({wrong.length})</button>}<button className="sw-button sw-button-secondary" onClick={() => setStatus('setup')} type="button">Change Quiz</button></div><p className="sw-quiz-note">Your quiz summary is saved on this device. Scores are stored locally in this browser.</p></div>;

  if (!current) return null;
  const prompt = mode === 'sign' ? 'Which letter does this ISL handshape represent?' : mode === 'picture' ? 'Which letter does this picture begin with?' : mode === 'word' ? 'Find the first letter of this word.' : 'Choose the object that begins with this letter.';
  return <div className="sw-quiz-enhanced sw-quiz-live"><div className="sw-quiz-live-top"><div><span className="sw-quiz-pill">{reviewOnly ? 'MISTAKE REVIEW' : MODES.find(m => m.id === mode)?.title.toUpperCase()}</span><h2>{prompt}</h2></div><div className="sw-quiz-live-counters"><span><Flame size={16}/> {streak} streak</span><span><Star size={16}/> {score} points</span></div></div><div className="sw-quiz-live-progress"><div><span>Question {index + 1} of {questions.length}</span><strong>{score} correct</strong></div><div className="sw-quiz-track"><div className="sw-quiz-fill" style={{width:`${progress}%`}}/></div></div>
    <div className="sw-quiz-live-card">{mode === 'sign' && current.card.signImage ? <img className="sw-quiz-prompt-image" src={current.card.signImage} alt={`ISL handshape for letter ${current.card.letter}`} /> : mode === 'picture' ? <><img className="sw-quiz-prompt-image" src={current.card.image} alt={current.card.word}/><span className="sw-quiz-picture-caption">What is this?</span></> : mode === 'word' ? <div className="sw-quiz-word-prompt">{current.card.word}</div> : <div className="sw-quiz-letter-prompt">{current.card.letter}</div>}
      <div className="sw-quiz-answer-grid">{current.choices.map(c => { const label = mode === 'letter' ? c.word : c.letter; const correct = c.letter === current.card.letter; return <button key={c.letter} type="button" disabled={!!selected} onClick={() => choose(c.letter)} className={clsx('sw-quiz-answer', selected && correct && 'correct', selected === c.letter && !correct && 'incorrect')}>{label}{selected && correct && <CheckCircle size={18}/>}{selected === c.letter && !correct && <XCircle size={18}/>}</button>; })}</div>
      {selected && <div className={clsx('sw-quiz-feedback-box', isCorrect ? 'good' : 'bad')}><strong>{isCorrect ? '🎉 Great job!' : '💡 Good try!'}</strong><span>{mode === 'letter' ? `${current.card.word} begins with ${current.card.letter}.` : `The correct answer is ${current.card.letter} — ${current.card.word}.`}</span>{mode !== 'sign' && <img src={current.card.signImage || current.card.image} alt="Answer visual"/>}</div>}
      {!selected && <p className="sw-quiz-hint-enhanced"><Lightbulb size={16}/> Take your time. You can do it!</p>}
      <button className="sw-button sw-quiz-next" type="button" disabled={!selected} onClick={next}>{index === questions.length - 1 ? 'See My Results' : 'Next Question'} <ArrowRight size={18}/></button>
    </div><div className="sw-quiz-bottom-note"><Clock3 size={15}/> No sound required · Visual feedback · Learn at your own pace</div>
  </div>;
});
