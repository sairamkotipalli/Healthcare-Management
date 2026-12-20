'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { forServer } from '@/lib/appointments';
import { DAY_AND_TIME, formatDate } from '@/lib/format';
import type { Doctor, Role, User } from '@/lib/types';
import { appointmentsChanged } from '@/lib/useData';
import { closedReason } from '@/lib/workingHours';
import { SlotPicker } from './SlotPicker';

interface Choice { label: string; value: string; }
interface Line { id: number; text: string; mine?: boolean; choices?: Choice[]; askTime?: Doctor; link?: { href: string; label: string }; }

/** The question that waits for an answer. null: nothing is going on, so a message is a new request. */
type Step = 'reason' | 'patient' | 'doctor' | 'time' | 'notes' | null;

const REASONS = ['Fever / Cough', 'Headache', 'Body Pain', 'General Checkup'].map(r => ({ label: r, value: r }));

const GREETING: Record<Role, string> = {
  PATIENT: 'Type "book appointment" to arrange a visit, or ask about your records.',
  DOCTOR: 'Type "working hours" to change when patients can book you.',
  RECEPTIONIST: 'Type "book appointment" to book for a patient.',
  ADMIN: 'How can we help?',
};

/**
 * Help desk window. It follows fixed questions to book a visit, and sends anything
 * else to the server, which answers by keyword.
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
  const offered = useRef<Doctor[]>([]);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [lines, open]);

  const add = (line: Omit<Line, 'id'>) => setLines(all => [...all, { ...line, id: nextId.current++ }]);
  const ask = (next: Step, line: Omit<Line, 'id'>) => { setStep(next); add(line); };

  async function askDoctor(question = 'Choose a doctor:') {
    const doctors = offered.current = (await api<Doctor[]>('/patient/doctors', { quiet: true })).filter(d => !closedReason(d));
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
      case 'doctor': {
        const doctor = offered.current.find(d => d.id === Number(value));
        if (!doctor) return askDoctor('Please choose one of these doctors:');
        known.doctorId = doctor.id;
        return ask('time', { text: 'Choose a date and time:', askTime: doctor });
      }
      case 'time':
        if (isNaN(new Date(value).getTime())) return ask('time', { text: 'Please choose one of these times, or type "stop".', askTime: offered.current.find(d => d.id === known.doctorId) });
        known.time = value;
        return user.role === 'PATIENT' ? book() : ask('notes', { text: 'Any notes? Type "none" to skip.' });
      case 'notes':
        known.notes = value.toLowerCase() === 'none' ? '' : value;
        return book();
    }
  }

  /** A message outside of any question: starts a task, or goes to the server. */
  async function request(message: string) {
    const words = message.toLowerCase();
    const wantsVisit = /book|schedule/.test(words) && words.includes('appointment');
    if (wantsVisit && user.role === 'PATIENT') return ask('reason', { text: 'What is the visit for?', choices: REASONS });
    if (wantsVisit && user.role === 'RECEPTIONIST') return ask('patient', { text: "Enter the patient's number (shown in the booking list):" });
    if (user.role === 'DOCTOR' && /availability|hours/.test(words)) {
      return add({ text: 'Choose your working days and hours in your profile. To stop new bookings for a while, switch to "Busy" on your dashboard.', link: { href: '/profile', label: 'Open profile' } });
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
                    <div>
                      <SlotPicker doctor={line.askTime} onChange={setTime} />
                      <button type="button" className="btn btn-primary btn-block use-time" disabled={!time || waiting} onClick={() => send(time, formatDate(time, DAY_AND_TIME))}>Use this time</button>
                    </div>
                  )}
                  {line.link && <div className="choices"><Link className="btn btn-sm btn-outline" href={line.link.href} onClick={() => setOpen(false)}>{line.link.label}</Link></div>}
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
