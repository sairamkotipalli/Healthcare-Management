/** Shapes of the data the Java server sends. */

export type Role = 'PATIENT' | 'DOCTOR' | 'RECEPTIONIST' | 'ADMIN';

export interface User { token: string; userId: number; username: string; role: Role; }

export interface Patient { id: number; name: string; phone?: string; address?: string; }

/** Times are "HH:mm". One start and end applies to all days. */
export interface WorkingHours { days: string[]; start: string; end: string; }

export interface Doctor {
  id: number;
  name: string;
  specialty: string;
  /** The doctor's own switch. */
  availability?: 'AVAILABLE' | 'UNAVAILABLE';
  workingHours?: WorkingHours | null;
  email?: string;
  phone?: string;
  photoUrl?: string | null;
  consultationFee?: number;
}

export interface Appointment {
  id: number;
  patient: Patient;
  doctor: Doctor;
  appointmentTime: string;
  /** Letter case differs between older rows and reception bookings, so compare through statusOf(). */
  status: string;
  notes?: string;
  fee?: number;
  /** Only in the doctor's own list. */
  hasRecord?: boolean;
}

export interface Medicine { medicationName: string; dosage: string; frequency: string; route: string; purpose: string; }

export interface MedicalRecord {
  id: number;
  patient: Patient;
  doctor: Doctor;
  age?: number;
  weight?: number;
  height?: number;
  bp?: string;
  symptoms?: string;
  diagnosis?: string;
  prescription: Medicine[];
  allergies?: string;
  notes?: string;
  recordDate: string;
}

export interface Payment { id: number; amount: number; status: string; appointment?: Appointment; doctor?: Doctor; }

export interface Message { id: number; message: string; timestamp: string; isRead: boolean; }

export interface Profile {
  name?: string;
  email?: string;
  phone?: string;
  role?: Role;
  profileImageUrl?: string | null;
  specialty?: string;
  workingHours?: WorkingHours | null;
  consultationFee?: number;
  age?: number;
  address?: string;
}

export interface Stats {
  todayAppointments?: number;
  upcomingAppointments?: number;
  pendingAppointments?: number;
  totalAppointments?: number;
  totalPatients?: number;
  totalDoctors?: number;
  totalRevenue?: number;
  revenuePerDoctor?: Record<string, number>;
  appointmentsPerDoctor?: Record<string, number>;
}

export interface DayCount { date: string; completed: number; open: number; cancelled: number; }
