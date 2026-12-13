// The Recipe showcase's script: what a recipe app would do around Slab's
// elements. It scales the ingredients to the servings, swaps them for the
// diets that are picked, plays and pauses each step's Timer, and makes the
// reviews Drawer a bottom sheet on a narrow screen.

type Tagged = HTMLElement & Record<string, any>;

// Amounts read the way a cook writes them: halves and quarters rather than
// decimals, and grams and millilitres rounded to something a scale shows.
const fractions: [number, string][] = [
  [0.25, '¼'],
  [1 / 3, '⅓'],
  [0.5, '½'],
  [2 / 3, '⅔'],
  [0.75, '¾'],
];

export function formatAmount(amount: number, unit?: string): string {
  if (unit === 'g' || unit === 'ml') {
    const step = amount >= 100 ? 10 : 5;

    return String(Math.max(step, Math.round(amount / step) * step));
  }

  const whole = Math.floor(amount);
  const rest = amount - whole;
  const [, glyph] = fractions.reduce((best, fraction) =>
    Math.abs(fraction[0] - rest) < Math.abs(best[0] - rest) ? fraction : best,
  );

  if (rest < 0.125) {
    return String(Math.max(whole, 1));
  }

  if (rest > 0.875) {
    return String(whole + 1);
  }

  return whole ? `${whole}${glyph}` : glyph;
}

function scale(root: HTMLElement) {
  const servings = root.querySelector<Tagged>('[data-servings]');
  const diets = root.querySelector<Tagged>('[data-diets]');
  const count = Number(servings?.value);

  // Left as they are while the field's empty or partway through a number.
  if (!Number.isFinite(count) || count < 1) {
    return;
  }

  const picked: string[] = diets?.values ?? [];

  for (const checkbox of root.querySelectorAll<Tagged>('[data-amount]')) {
    const { amount, name, unit } = checkbox.dataset;
    const swap = picked
      .map(
        (diet) =>
          checkbox.dataset[diet === 'gluten-free' ? 'glutenFree' : diet],
      )
      .find(Boolean);

    checkbox.toggleAttribute('data-swapped', Boolean(swap));
    checkbox.label = [
      formatAmount((Number(amount) * count) / 4, unit),
      unit,
      swap ?? name,
    ]
      .filter(Boolean)
      .join(' ');
  }
}

async function toast(root: HTMLElement, message: string) {
  const element = root.querySelector<Tagged>('#rc-toast');

  if (element) {
    element.textContent = message;
    await element.show();
  }
}

// Each timer's button says what pressing it does next, and names the timer,
// since there's one on most steps.
function label(button: HTMLButtonElement, timer: Tagged) {
  const name = button.dataset.label;
  const text = !timer.paused
    ? 'Pause'
    : timer.ended
      ? 'Again'
      : timer.currentTime === 0
        ? 'Start'
        : 'Resume';

  button.textContent = text;
  button.setAttribute(
    'aria-label',
    `${text === 'Again' ? 'Restart' : text} the ${name} timer`,
  );
}

function start(root: HTMLElement) {
  const servings = root.querySelector('[data-servings]');
  const diets = root.querySelector('[data-diets]');

  servings?.addEventListener('input', () => scale(root));
  diets?.addEventListener('change', () => scale(root));

  for (const button of root.querySelectorAll<HTMLButtonElement>(
    '[data-timer]',
  )) {
    const timer = root.querySelector<Tagged>(`#${button.dataset.timer}`);

    if (!timer) {
      continue;
    }

    button.addEventListener('click', () => {
      if (timer.paused) {
        timer.play();
      } else {
        timer.pause();
      }
    });

    for (const type of ['play', 'pause', 'ended']) {
      timer.addEventListener(type, () => label(button, timer));
    }

    timer.addEventListener('ended', () => {
      void toast(root, timer.dataset.done ?? 'Time’s up.');
    });
  }

  const form = root.querySelector<HTMLFormElement>('[data-review]');

  form?.addEventListener('submit', (event) => {
    if (event.submitter?.getAttribute('value') !== 'cancel') {
      void toast(root, 'Thanks! Your review is up.');
      // After the Drawer takes the submit, so it still closes.
      queueMicrotask(() => form.reset());
    }
  });

  // A side panel on a wide screen, and a sheet that peeks up from the bottom
  // and swipes away on a narrow one.
  const sheet = root.querySelector<Tagged>('#rc-reviews');
  const narrow = window.matchMedia('(width < 40rem)');

  const fit = () => {
    if (narrow.matches) {
      sheet?.setAttribute('swipe-direction', 'down');
      sheet?.setAttribute('snap-points', '0.6 1');
    } else {
      sheet?.removeAttribute('swipe-direction');
      sheet?.removeAttribute('snap-points');
    }
  };

  narrow.addEventListener('change', fit);
  fit();
}

// The module can load after the first "astro:page-load", so it also looks as
// soon as it runs.
const started = new WeakSet<HTMLElement>();

const startOnPage = () => {
  const root = document.querySelector<HTMLElement>('[data-recipe]');

  if (root && !started.has(root)) {
    started.add(root);
    start(root);
  }
};

document.addEventListener('astro:page-load', startOnPage);
startOnPage();
