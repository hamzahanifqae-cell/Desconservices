/* How complete a client's profile is: the steps, and the ring with its text (client profile and dashboard). */
type Profile = { name: string; contactName: string; contactRole: string; phone: string; city: string; industry: string; plants: unknown[] };

export function profileSteps(c: Profile) {
  const steps: [label: string, why: string, done: boolean][] = [
    ['Your name and company', 'So we know who we are talking to', !!c.name && !!c.contactName],
    ['Phone number', 'The engineer needs it to reach you on the day of the job', !!c.phone],
    ['City', 'Chosen for you when you add a new site', !!c.city],
    ['Your role and industry', 'Helps us send the right engineer', !!c.contactRole && !!c.industry],
    ['Your first site', 'The place where our engineers will come', !!c.plants.length],
  ];
  const ready = steps.filter(([, , ok]) => ok).length;
  return { steps, ready, percent: Math.round(ready / steps.length * 100), next: steps.find(([, , ok]) => !ok) };
}

export const ProfileProgress = ({ p: { steps, ready, percent, next } }: { p: ReturnType<typeof profileSteps> }) => (<>
  <span className="pf-ring" style={{ ['--p' as string]: percent }}>{next ? `${percent}%` : <i className="bi bi-check-lg" />}</span>
  <span className="flex-grow-1 min-w-0"><b>{next ? 'Complete your profile' : 'Your profile is complete'}</b><small>{ready} of {steps.length} steps completed{next && ` · Next: ${next[0].toLowerCase()}`}</small></span>
</>);
