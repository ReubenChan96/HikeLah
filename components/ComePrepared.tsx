import { linkSource } from '@/lib/usefulLinks';

// Shown on trails with an Advanced walk (docs/levels.md). Every line comes from
// a published source or is plain caution. No litres of water and no minutes
// between breaks: we found no public health figure for either (December 2026).
const STEPS: { icon: string; title: string; text: string }[] = [
  {
    icon: 'fa-tint',
    title: 'Water',
    text: "Carry all you'll need, and some to spare, because you may not find a place to refill. Drink before you feel thirsty.",
  },
  {
    icon: 'fa-sun',
    title: 'Start early',
    text: 'Set off soon after 7am and be off the trail well before 7pm. The heat is usually worst from 11am to 3pm.',
  },
  {
    icon: 'fa-umbrella-beach',
    title: 'Breaks',
    text: 'Choose your rest stops before you go. Rest in the shade, and more often as the day heats up.',
  },
  {
    icon: 'fa-sign-out-alt',
    title: 'Ways out',
    text: "Know where you can leave early. Tell someone your route and when you'll be back.",
  },
  {
    icon: 'fa-battery-full',
    title: 'Phone',
    text: "Bring a full power bank and save the map before you go. Don't count on a signal in the forest.",
  },
  {
    icon: 'fa-bolt',
    title: 'Storms',
    text: 'Stay out of the forest during bad weather and just after it. Wait 30 minutes after the last thunder.',
  },
];

const LINKS = [
  { href: 'https://www.nparks.gov.sg/visit/activities/hiking', title: 'Hiking tips' },
  { href: 'https://www.weather.gov.sg/wp-content/uploads/2026/06/Manage-HeatStress-Eng_updated.pdf', title: 'What to do at each heat level' },
];

/** The packing and planning list on trails that take most of a day. */
export default function ComePrepared({ walk }: { walk: string | null }) {
  return (
    <div className="container mx-auto px-4 mb-6">
      <section className="rounded-xl border-2 border-red-800/30 bg-white p-4 sm:p-6" aria-labelledby="come-prepared">
        <h2 id="come-prepared" className="text-xl font-bold text-brand-dark">Come prepared</h2>
        <p className="mt-1 text-sm text-gray-600">
          {walk ? `For ${walk}, the Advanced walk here.` : 'This one takes most of a day, so plan it before you go.'}
        </p>
        <ul className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {STEPS.map(step => (
            <li key={step.title} className="flex gap-3">
              <i className={`fas ${step.icon} mt-1 w-5 flex-none text-center text-brand-mid`} aria-hidden="true" />
              <p className="text-[#2D3748]"><strong>{step.title}.</strong> {step.text}</p>
            </li>
          ))}
        </ul>
        <p className="mt-5 rounded-lg bg-red-50 p-3 text-red-900">
          <strong>Know when to stop.</strong> Headache, dizziness or nausea: rest in the shade, drink and cool down.
          Confusion, fainting or very hot skin: call 995 at once, and cool the person down while you wait.
        </p>
        <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {LINKS.map(link => (
            <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-dark underline underline-offset-4">
              {link.title} <span className="font-normal text-gray-600">· {linkSource(link.href).publisher}</span>
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ))}
        </p>
      </section>
    </div>
  );
}
