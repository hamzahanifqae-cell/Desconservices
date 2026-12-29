/* The app's sounds, made in the browser (no sound files). Browsers allow none before the first click or key on a page. */
let audio: AudioContext | undefined;
let users = 0; // the sound output sleeps while nobody needs it

type Note = [start: number, hz: number, length: number];
/** Renders notes to a sound of `seconds`. `ring` lets each note fade out like a bell, instead of holding it. */
function render(ctx: AudioContext, seconds: number, notes: Note[], ring: boolean, volume = 1) {
  const rate = ctx.sampleRate, buf = ctx.createBuffer(1, Math.ceil(rate * seconds), rate), out = buf.getChannelData(0);
  for (const [start, hz, length] of notes) {
    const from = Math.round(start * rate), n = Math.min(Math.round(length * rate), out.length - from);
    for (let i = 0; i < n; i++) {
      const t = i / rate, edge = Math.min(1, i / (rate * .006), (n - i) / (rate * .03)); // soft edges, so nothing clicks
      const wave = ring
        ? Math.exp(-t * 7) * .5 * Math.sin(2 * Math.PI * hz * t) + Math.exp(-t * 22) * .16 * Math.sin(8 * Math.PI * hz * t)
        : .55 * Math.sin(2 * Math.PI * hz * t) + .2 * Math.sin(4 * Math.PI * hz * t) + .1 * Math.sin(6 * Math.PI * hz * t);
      out[from + i] += volume * edge * wave;
    }
  }
  return buf;
}
const SOUNDS = {
  /** Emergency: two rising calls and a pause, repeated. */
  alarm: (c: AudioContext) => render(c, 3, [[0, 660, .19], [.2, 880, .19], [.4, 1175, .19], [.9, 660, .19], [1.1, 880, .19], [1.3, 1175, .19]], false),
  /** Notification: a bright chime of three notes. */
  notification: (c: AudioContext) => render(c, 1, [[0, 1047, .7], [.12, 1319, .7], [.24, 1568, .75]], true, .9),
  /** Message: two short, soft notes. */
  message: (c: AudioContext) => render(c, .5, [[0, 784, .2], [.1, 1047, .38]], true, .8),
};

const EVENTS = ['mousedown', 'touchend', 'keydown'];
/** Gets the browser's permission with the first click or key, so that later sounds can start by themselves. */
export function allowSound() {
  const allow = () => {
    audio ??= new AudioContext();
    if (audio.state !== 'running') void audio.resume().then(sleep).catch(() => {});
    if (!users) stop();
  };
  const stop = () => EVENTS.forEach(e => window.removeEventListener(e, allow, true));
  EVENTS.forEach(e => window.addEventListener(e, allow, true));
  return stop;
}
const sleep = () => { if (!users) void audio?.suspend().catch(() => {}); };

/** Plays a sound until it ends, or until `signal` stops it when `loop` is on. */
function play(ctx: AudioContext, name: keyof typeof SOUNDS, loop?: AbortSignal) {
  return new Promise<void>(done => {
    if (loop?.aborted) return done();
    const src = ctx.createBufferSource();
    src.buffer = SOUNDS[name](ctx); src.loop = !!loop;
    src.connect(ctx.destination);
    src.onended = () => { src.disconnect(); done(); };
    src.start();
    loop?.addEventListener('abort', () => src.stop());
  });
}

/** Rings until the returned function is called. `onHeld` tells whether the browser is still holding the sound back. */
export function ringAlarm(onHeld: (held: boolean) => void) {
  const ctx = audio ??= new AudioContext(), stop = new AbortController();
  users++;
  const show = () => onHeld(ctx.state !== 'running');
  const wait = setTimeout(show, 400);
  ctx.addEventListener('statechange', show);
  const ring = async () => {
    await ctx.resume(); // waits until the browser allows sound
    if (stop.signal.aborted) return;
    const go = () => play(ctx, 'alarm', stop.signal);
    // with the portal open in several tabs only one of them rings; when it closes, the next one takes over
    if (navigator.locks) await navigator.locks.request('ff-emergency', { signal: stop.signal }, go); else await go();
  };
  ring().catch(() => {}); // stopped while waiting
  return () => { clearTimeout(wait); ctx.removeEventListener('statechange', show); stop.abort(); onHeld(false); users--; sleep(); };
}

/** Plays short tones one after another, unless the browser holds sound back: a tone that comes late is worse than none. `claim` is asked just before, so only one tab plays. */
export async function playTones(claim: () => Promise<('notification' | 'message')[]>) {
  if (!audio) return;
  const ctx = audio;
  users++;
  try {
    await Promise.race([ctx.resume(), new Promise(r => setTimeout(r, 500))]);
    if (ctx.state !== 'running') return;
    for (const name of await claim()) await play(ctx, name);
  } catch { /* no sound output on this device */ } finally { users--; sleep(); }
}
