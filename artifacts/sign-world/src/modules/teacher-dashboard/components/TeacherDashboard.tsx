import { useState } from 'react';
import clsx from 'clsx';
import { Download, Trash2 } from 'lucide-react';
import { useLearnerState } from '@/modules/learner/hooks/useLearner';
import { addLearner, removeLearner } from '@/modules/learner/lib/store';
import { summarise, toCsv } from '../lib/report';
import { LearnerDetail } from './LearnerDetail';
import { SampleRecorder } from './SampleRecorder';

const pct = (v: number | null) => (v === null ? '–' : `${Math.round(v * 100)}%`);

export function TeacherDashboard() {
  const { learners } = useLearnerState();
  const [tab, setTab] = useState<'class' | 'recorder'>('class');
  const [openId, setOpenId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const open = learners.find((l) => l.id === openId) ?? null;

  const exportCsv = () => {
    const blob = new Blob([toCsv(learners)], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'signworld-progress.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <main className="sw-shell sw-quiz-page sw-teacher">
      <p className="sw-eyebrow">For teachers</p>
      <h1 className="sw-learn-title">Class <span>dashboard</span></h1>
      <p className="sw-quiz-subtitle">
        Progress is saved in this browser only. Use one shared device per class, or add a server to sync across devices.
      </p>

      <div className="sw-tabs" role="tablist">
        <button aria-selected={tab === 'class'} className={clsx('sw-tab', { 'sw-tab-on': tab === 'class' })} onClick={() => setTab('class')} role="tab" type="button">Children</button>
        <button aria-selected={tab === 'recorder'} className={clsx('sw-tab', { 'sw-tab-on': tab === 'recorder' })} onClick={() => setTab('recorder')} role="tab" type="button">Sign recorder</button>
      </div>

      {tab === 'recorder' && <SampleRecorder />}

      {tab === 'class' && (
        <>
          <form className="sw-assign-row" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { addLearner(name); setName(''); } }}>
            <input aria-label="New child's name" className="sw-learner-input" maxLength={24} onChange={(e) => setName(e.target.value)} placeholder="Add a child" value={name} />
            <button className="sw-learner-btn" type="submit">Add</button>
            <button className="sw-learner-btn" disabled={learners.length === 0} onClick={exportCsv} type="button"><Download size={14} aria-hidden="true" /> Export CSV</button>
          </form>

          {learners.length === 0 ? (
            <p className="sw-quiz-hint">No children yet. Add one above, or let a child enter their name at the top of the page.</p>
          ) : (
            <div className="sw-table-wrap">
              <table className="sw-table" data-testid="table-learners">
                <thead>
                  <tr><th>Child</th><th>Accuracy</th><th>Mastered</th><th>Weak signs</th><th>Stories</th><th>Assigned</th><th>Last active</th><th /></tr>
                </thead>
                <tbody>
                  {learners.map((l) => {
                    const s = summarise(l);
                    return (
                      <tr key={l.id} className={clsx({ 'sw-row-open': openId === l.id })}>
                        <td><button className="sw-link-btn" onClick={() => setOpenId(openId === l.id ? null : l.id)} type="button">{l.name}</button></td>
                        <td>{pct(s.accuracy)} <small>({s.attempts})</small></td>
                        <td>{s.mastered}/26</td>
                        <td>{s.weak.length ? s.weak.map((w) => <span className="sw-chip sw-chip-weak" key={w}>{w}</span>) : '–'}</td>
                        <td>{s.storiesDone}</td>
                        <td>{s.openAssignments} open</td>
                        <td>{s.lastActive ? new Date(s.lastActive).toLocaleDateString() : 'never'}</td>
                        <td>
                          <button aria-label={`Remove ${l.name}`} className="sw-learner-btn" onClick={() => { if (window.confirm(`Remove ${l.name} and all their progress?`)) { removeLearner(l.id); if (openId === l.id) setOpenId(null); } }} type="button">
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {open && <LearnerDetail learner={open} />}
        </>
      )}
    </main>
  );
}
