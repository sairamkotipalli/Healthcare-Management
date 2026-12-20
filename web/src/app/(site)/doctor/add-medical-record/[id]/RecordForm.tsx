'use client';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Field } from '@/components/Field';
import { api } from '@/lib/api';
import { clearDraft, readDraft, saveDraft } from '@/lib/draft';
import { toast } from '@/lib/toast';
import type { Medicine } from '@/lib/types';

const MEDICINE_FIELDS: { name: keyof Medicine; label: string; example: string }[] = [
  { name: 'medicationName', label: 'Medicine', example: 'Amoxicillin' },
  { name: 'dosage', label: 'Dosage', example: '500 mg' },
  { name: 'frequency', label: 'How often', example: 'Twice a day' },
  { name: 'route', label: 'Route', example: 'By mouth' },
  { name: 'purpose', label: 'Purpose', example: 'Infection' },
];

const EMPTY = { age: '', weight: '', height: '', bp: '', allergies: '', symptoms: '', diagnosis: '', notes: '' };
type Name = keyof typeof EMPTY;
const REQUIRED: Name[] = ['age', 'weight', 'height', 'bp', 'symptoms', 'diagnosis'];
const NUMBERS: Name[] = ['age', 'weight', 'height'];

interface Draft { values: typeof EMPTY; medicines: Medicine[]; noMedicines: boolean; }

/** Form a doctor fills in during a visit: examination, diagnosis and prescription. Saving it completes the visit. */
export function RecordForm() {
  const { id } = useParams<{ id: string }>();
  const patientName = useSearchParams().get('patientName');
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState(EMPTY);
  const [medicines, setMedicines] = useState<(Medicine & { key: number })[]>([]);
  const nextKey = useRef(0);
  const [noMedicines, setNoMedicines] = useState(false);   // an empty prescription has to be a decision
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);

  // The sign-in ends after a while and a visit can take longer, so typed text must survive signing in again
  useEffect(() => {
    const draft = readDraft<Draft>(id);
    if (!draft) return;
    setValues(draft.values);
    setMedicines(draft.medicines.map(m => ({ ...m, key: nextKey.current++ })));
    setNoMedicines(draft.noMedicines);
  }, [id]);
  useEffect(() => {
    if (medicines.length || noMedicines || Object.values(values).some(Boolean)) {
      saveDraft(id, { values, medicines: medicines.map(({ key, ...medicine }) => medicine), noMedicines } satisfies Draft);
    }
  }, [id, values, medicines, noMedicines]);

  const undecided = !medicines.length && !noMedicines;
  const wrong = (name: Name) => REQUIRED.includes(name) && (!values[name].trim() || (NUMBERS.includes(name) && !(Number(values[name]) > 0)));
  const input = (name: Name) => ({
    id: `rec-${name}`,
    required: REQUIRED.includes(name),
    value: values[name],
    error: checked && wrong(name) && 'Please fill this in.',
    onChange: (event: { target: { value: string } }) => setValues(all => ({ ...all, [name]: event.target.value })),
  });

  const addMedicine = () => { setNoMedicines(false); setMedicines(all => [...all, { key: nextKey.current++, medicationName: '', dosage: '', frequency: '', route: '', purpose: '' }]); };

  async function submit(event: FormEvent) {
    event.preventDefault();
    setChecked(true);
    if (undecided || REQUIRED.some(wrong) || medicines.some(m => MEDICINE_FIELDS.some(f => !m[f.name].trim()))) {
      // Take the doctor to the first gap, once React has marked the fields
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    setBusy(true);
    try {
      await api(`/doctor/appointments/${id}/medicalrecord`, {
        method: 'POST',
        body: {
          ...values, age: Number(values.age), weight: Number(values.weight), height: Number(values.height),
          prescription: medicines.map(({ key, ...medicine }) => medicine),
          noMedicinesNeeded: noMedicines,
        },
      });
      clearDraft(id);
      toast.success('Visit completed and record saved');
      router.push('/doctor/appointments');
    } catch {
      setBusy(false);
    }
  }

  const area = (name: Name, label: string, rows = 3) => {
    const { error, required, ...rest } = input(name);
    return (
      <Field id={rest.id} label={label} required={required} error={error}>
        <textarea className="form-control" rows={rows} maxLength={name === 'notes' ? 255 : 2000} aria-invalid={!!error} {...rest} />
      </Field>
    );
  };

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Visit</h1>
          <p className="page-subtitle">{patientName && `${patientName}, `}appointment no. {id}</p>
        </div>
      </header>

      <form ref={form} onSubmit={submit} noValidate>
        <section className="card">
          <div className="card-header"><h2>Examination</h2></div>
          <div className="card-body">
            <div className="form-grid">
              <Field {...input('age')} label="Age" type="number" min="0" />
              <Field {...input('weight')} label="Weight (kg)" type="number" min="0" step="any" />
              <Field {...input('height')} label="Height (cm)" type="number" min="0" step="any" />
              <Field {...input('bp')} label="Blood pressure" placeholder="120/80" />
            </div>
            <Field {...input('allergies')} label="Allergies" />
            {area('symptoms', 'Symptoms')}
            {area('diagnosis', 'Diagnosis')}
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h2>Prescription</h2>
            <button type="button" className="btn btn-sm btn-outline" onClick={addMedicine}>Add medicine</button>
          </div>
          {!medicines.length && (
            <div className="card-body">
              <label className="check">
                <input type="checkbox" id="rec-no-medicines" checked={noMedicines} aria-invalid={checked && undecided} onChange={event => setNoMedicines(event.target.checked)} />
                No medicines needed
              </label>
              {checked && undecided && <p className="invalid-feedback">Add a medicine, or tick this box.</p>}
            </div>
          )}
          {medicines.map((medicine, i) => (
            <fieldset key={medicine.key} className="card-body medicine">
              <legend className="sr-only">Medicine {i + 1}</legend>
              <div className="form-grid">
                {MEDICINE_FIELDS.map(f => (
                  <Field key={f.name} id={`${f.name}${i}`} label={f.label} required placeholder={f.example} value={medicine[f.name]}
                    error={checked && !medicine[f.name].trim() && 'Please fill this in.'}
                    onChange={event => setMedicines(all => all.map(m => (m.key === medicine.key ? { ...m, [f.name]: event.target.value } : m)))} />
                ))}
              </div>
              <button type="button" className="btn btn-sm btn-quiet-danger" onClick={() => setMedicines(all => all.filter(m => m.key !== medicine.key))}>Remove medicine {i + 1}</button>
            </fieldset>
          ))}
        </section>

        <section className="card card-body">
          {area('notes', 'Instructions for the patient')}
          <div className="form-actions">
            <button type="button" className="btn btn-outline" onClick={() => router.push('/doctor/appointments')}>Back to appointments</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Complete visit'}</button>
          </div>
        </section>
      </form>
    </>
  );
}
