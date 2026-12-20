'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { forServer } from '@/lib/appointments';
import type { Doctor, Role, User } from '@/lib/types';
import { appointmentsChanged } from '@/lib/useData';

interface Choice { label: string; value: string; }
interface Line { id: number; text: string; mine?: boolean; choices?: Choice[]; askTime?: boolean; }

/** The question that waits for an answer. null: nothing is going on, so a message is a new request. */
type Step = 'reason' | 'patient' | 'doctor' | 'time' | 'notes' | 'hours' | null;

const REASONS = ['Fever / Cough', 'Headache', 'Body Pain', 'General Checkup'].map(r => ({ label: r, value: r }));

const GREETING: Record<Role, string> = {
  PATIENT: 'Type "book appointment" to arrange a visit, or ask about your records.',
  DOCTOR: 'Type "update availability" to change your working hours.',
  RECEPTIONIST: 'Type "book appointment" to book for a patient.',
  ADMIN: 'How can we help?',
};

/**
 * Help desk window. It follows fixed questions to book a visit or change working hours, and sends
 * anything else to the server, which answers by keyword.
 */
export function HelpDesk({ user }: { user: User }) {
  const nextId = useRef(1);
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState<Line[]>([{ id: 0, text: `Hello ${user.username}. ${GREETING[user.role]}` }]);
  const [text, setText] = useState('');
  const [time, setTime] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [step, setStep] = useState<Step>(null);
  const answers = useRef({ notes: '', patientId: 0, doctorId: 0, time: '' });
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [lines, open]);

  const add = (line: Omit<Line, 'id'>) => setLines(all => [...all, { ...line, id: nextId.current++ }]);
  const ask = (next: Step, line: Omit<Line, 'id'>) => { setStep(next); add(line); };

  async function askDoctor(question = 'Choose a doctor:') {
    const doctors = await api<Doctor[]>('/patient/doctors', { quiet: true });
    if (!doctors.length) return ask(null, { text: 'No doctors are available right now.' });
    ask('doctor', { text: question, choices: doctors.map(d => ({ label: `Dr. ${d.name} (${d.specialty})`, value: String(d.id) })) });
  }

  async function book() {
    const { notes, patientId, doctorId, time } = answers.current;
    const visit = { appointmentTime: forServer(time), notes };
    setStep(null);
    try {
      if (user.role === 'PATIENT') await api(`/patient/appointment?doctorId=${doctorId}`, { method: 'POST', body: visit, quiet: true });
      else await api('/receptionist/appointment', { method: 'POST', body: { ...visit, patientId, doctorId }, quiet: true });
      add({ text: 'The appointment is booked.' });
      appointmentsChanged();
    } catch (problem) {
      add({ text: `It could not be booked: ${(problem as Error).message}` });
    }
  }

  /** Handles the answer to the question that was asked last. */
  async function answer(value: string) {
    const known = answers.current;
    switch (step) {
      case 'reason':
        known.notes = value;
        return askDoctor();
      case 'patient':
        known.patientId = Number(value);
        return known.patientId > 0 ? askDoctor() : add({ text: "That is not a number. Enter the patient's number:" });
      case 'doctor':
        known.doctorId = Number(value);
        return known.doctorId > 0 ? ask('time', { text: 'Choose a date and time:', askTime: true }) : askDoctor('Please choose one of these doctors:');
      case 'time':
        if (isNaN(new Date(value).getTime())) return add({ text: 'Please use the date and time field above.' });
        known.time = value;
        return user.role === 'PATIENT' ? book() : ask('notes', { text: 'Any notes? Type "none" to skip.' });
      case 'notes':
        known.notes = value.toLowerCase() === 'none' ? '' : value;
        return book();
      case 'hours':
        setStep(null);
        await api('/doctor/availability', { method: 'POST', body: { availability: value }, quiet: true });
        return add({ text: `Your working hours are now: ${value}` });
    }
  }

  /** A message outside of any question: starts a task, or goes to the server. */
  async function request(message: string) {
    const words = message.toLowerCase();
    const wantsVisit = /book|schedule/.test(words) && words.includes('appointment');
    if (wantsVisit && user.role === 'PATIENT') return ask('reason', { text: 'What is the visit for?', choices: REASONS });
    if (wantsVisit && user.role === 'RECEPTIONIST') return ask('patient', { text: "Enter the patient's number (shown in the booking list):" });
    if (user.role === 'DOCTOR' && words.includes('availability') && /update|change|set/.test(words)) {
      return ask('hours', { text: 'Enter your working hours, for example Mon-Fri 9 AM-5 PM:' });
    }
    const { reply } = await api<{ reply: string }>('/chat/process', { method: 'POST', body: { message, role: user.role }, quiet: true });
    add({ text: reply });
  }

  async function send(value: string, shown = value) {
    if (!value.trim() || waiting) return;
    // Old choices disappear, so an earlier question cannot be answered twice
    setLines(all => [...all.map(l => ({ ...l, choices: undefined, askTime: undefined })), { id: nextId.current++, text: shown, mine: true }]);
    setText('');
    setTime('');
    if (step && /^(cancel|stop|exit)$/i.test(value.trim())) return ask(null, { text: 'Stopped. Is there anything else?' });
    setWaiting(true);
    try {
      await (step ? answer(value.trim()) : request(value.trim()));
    } catch {
      ask(null, { text: 'The help desk is not answering right now. Please try again later.' });
    } finally {
      setWaiting(false);
    }
  }

  return (
    <div className="help-desk">
      <div className="chat">
        {open ? (
          <section className="chat-window" aria-label="Help desk" onKeyDown={event => event.key === 'Escape' && setOpen(false)}>
            <header>
              <h2>Help desk</h2>
              <button type="button" className="close-btn" aria-label="Close" onClick={() => setOpen(false)}>&times;</button>
            </header>
            <div className="chat-messages" aria-live="polite" ref={list}>
              {lines.map(line => (
                <div key={line.id} className="line">
                  <p className={`message ${line.mine ? 'mine' : ''}`}>{line.text}</p>
                  {line.choices && (
                    <div className="choices">
                      {line.choices.map(c => <button key={c.value} type="button" className="btn btn-sm btn-outline" onClick={() => send(c.value, c.label)}>{c.label}</button>)}
                    </div>
                  )}
                  {line.askTime && (
                    <div className="choices">
                      <input type="datetime-local" className="form-control" aria-label="Date and time" value={time} onChange={event => setTime(event.target.value)} />
                      <button type="button" className="btn btn-sm btn-primary" disabled={!time} onClick={() => send(time, time.replace('T', ' '))}>Use this time</button>
                    </div>
                  )}
                </div>
              ))}
              {waiting && <p className="muted">Writing a reply...</p>}
            </div>
            <form className="chat-form" onSubmit={(event: FormEvent) => { event.preventDefault(); send(text); }}>
              <input type="text" className="form-control" aria-label="Message" placeholder="Type a message" autoComplete="off" autoFocus
                value={text} onChange={event => setText(event.target.value)} />
              <button type="submit" className="btn btn-primary" disabled={waiting || !text.trim()}>Send</button>
            </form>
          </section>
        ) : (
          <button type="button" className="btn btn-primary chat-toggle" onClick={() => setOpen(true)}>Need help?</button>
        )}
      </div>
    </div>
  );
}
