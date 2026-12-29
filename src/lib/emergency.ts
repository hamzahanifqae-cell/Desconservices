/* The terms a client accepts before sending an emergency request. The exact text is saved with each request, so changing it here never changes what was accepted before.
   Give VERSION a new value whenever TERMS changes: a form opened with the old text is then refused. */
export const EMERGENCY_TERMS_VERSION = '2026-12-28';
export const EMERGENCY_TERMS = [
  'Emergency requests are for equipment that has stopped, or that is a danger to people or to the plant.',
  'We aim to assign an engineer within 24 hours. How long the repair takes depends on the fault, the travel and the parts needed.',
  'Someone from your side will be at the site to give the engineer safe access and any work permit that is needed.',
  'You will keep people away from the equipment and make the area safe until the engineer arrives.',
  'The details in this request are correct, and you are allowed to ask for this work on behalf of your company.',
];
export const termsText = () => EMERGENCY_TERMS.map((t, i) => `${i + 1}. ${t}`).join('\n');
