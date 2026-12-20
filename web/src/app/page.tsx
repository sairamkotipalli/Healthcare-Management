import { HomeActions, Portals } from '@/components/HomeActions';
import { Navbar } from '@/components/Navbar';

/** Asks the picture host for the size shown on the page, so phones do not download full-size photos. */
const photo = (id: string, size: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=70&${size}`;

const TIPS = [
  { id: '1523362628745-0c100150b504', title: 'Drink enough water', text: 'Keep water within reach and drink through the day, more when it is hot.' },
  { id: '1490645935967-10de6ba17061', title: 'Eat a balanced diet', text: 'Fill half your plate with vegetables and fruit.' },
  { id: '1534438327276-14e5300c3a48', title: 'Move every day', text: 'A brisk 30-minute walk on most days is a good start.' },
  { id: '1506126613408-eca07ce68773', title: 'Make time to unwind', text: 'Take a few quiet minutes away from screens.' },
  { id: '1541781774459-bb2af2f05b55', title: 'Protect your sleep', text: 'Most adults need seven to nine hours a night.' },
  { id: '1579684385127-1ef15d508118', title: 'Keep up with check-ups', text: 'Routine screening finds problems while they are easier to treat.' },
];

/** Public home page: what the service does, where each role signs in, and general health advice. */
export default function HomePage() {
  return (
    <div className="landing">
      <Navbar />
      <main>
        <section className="intro">
          <div className="wrap intro-grid">
            <div>
              <h1>Book a doctor&apos;s appointment and keep your records in one place</h1>
              <p className="lead">Choose a doctor, pick a free time and get a reminder before the visit. Your prescriptions and past visits stay in your account.</p>
              <HomeActions />
            </div>
            <img className="photo" src={photo('1519494026892-80bbd2d6fd0d', 'crop=left&w=1000&h=880')} alt="Reception desk in a hospital" width="640" height="440" fetchPriority="high" />
          </div>
        </section>

        <Portals />

        <section className="wrap tips" aria-labelledby="tips-title">
          <h2 id="tips-title">Everyday health</h2>
          <ul>
            {TIPS.map(tip => (
              <li key={tip.id}>
                <img src={photo(tip.id, 'w=600')} alt="" width="480" height="300" loading="lazy" />
                <h3>{tip.title}</h3>
                <p>{tip.text}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
      <footer><p className="wrap">This site is for booking and records. In an emergency, call your local emergency number.</p></footer>
    </div>
  );
}
