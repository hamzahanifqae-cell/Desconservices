/* The terms a client accepts before sending an emergency request. The exact text is saved with each request, so changing it here never changes what was accepted before.
   Give VERSION a new value whenever TERMS changes: a form opened with the old text is then refused. */
export const TERMS_VERSION = '2026-12-29';
export const TERMS: { title: string; items: string[] }[] = [
  { title: 'Emergency requests', items: [
    'Emergency requests are for equipment that has stopped, or that is a danger to people or to the plant.',
    'We aim to assign an engineer within 24 hours. How long the repair takes depends on the fault, the travel and the parts needed.',
    'In an emergency we can send an engineer before a price is agreed.',
  ] },
  { title: 'Your site and safety', items: [
    'Someone from your side will be at the site to give the engineer safe access and any work permit that is needed.',
    'You will keep people away from the equipment and make the area safe until the engineer arrives.',
    'The engineer completes a safety checklist before the work starts.',
  ] },
  { title: 'Your request', items: [
    'The details in your request are correct, and you are allowed to ask for this work on behalf of your company.',
    'Until an engineer is assigned, you can cancel the request or ask us to let you edit it.',
  ] },
  { title: 'Prices and payment', items: [
    'If a service shows a price, you pay the price you saw when you sent the request, unless you accept a quotation for that job.',
    'If a service shows no price, we send you a quotation. You can accept or decline it.',
    'Payments we receive from you are shown on the page of the request.',
  ] },
];
export const termsText = () => TERMS.map(s => `${s.title}\n${s.items.map((t, i) => `${i + 1}. ${t}`).join('\n')}`).join('\n\n');
