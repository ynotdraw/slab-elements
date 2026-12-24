import { html } from 'lit';
import { expect, test } from './playwright/test.js';
import { viteUrl } from './playwright/constants.js';
import type Marquee from './marquee.js';

test('defines itself', { tag: '@miscellaneous' }, async ({ render, page }) => {
  await render(
    () =>
      html`<slab-marquee>
        <span>One</span>
      </slab-marquee>`,
  );

  await expect(page.locator('slab-marquee')).toBeInTheCustomElementRegistry(
    'slab-marquee',
  );
});

// Slab ships no styles, so restyling means subclassing: a consumer extends the
// class, sets `styles`, and registers the subclass under a tag of their own.
test(
  'can be extended and registered under another tag name',
  { tag: '@miscellaneous' },
  async ({ page }) => {
    await page.goto(viteUrl);

    await page.evaluate(async () => {
      // In a variable rather than written inline: TypeScript resolves a
      // literal specifier as a module, and this is a path the dev server
      // serves rather than one TypeScript can resolve.
      const path = '/src/marquee.ts';

      const { default: Component } = (await import(path)) as {
        default: CustomElementConstructor;
      };

      window.customElements.define('acme-marquee', class extends Component {});
      document.body.innerHTML = `<acme-marquee><span>One</span></acme-marquee>`;
    });

    await expect(page.locator('acme-marquee')).toBeInTheCustomElementRegistry(
      'acme-marquee',
    );
  },
);

test(
  'moves toward the inline start by one copy, over and over, at `speed`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-marquee style="inline-size: 400px">
          <span style="display: block; inline-size: 100px">One</span>
          <span style="display: block; inline-size: 100px">Two</span>
        </slab-marquee>`,
    );

    const host = page.locator('slab-marquee');

    await expect
      .poll(() =>
        host.evaluate((element) => {
          const [animation] =
            element.shadowRoot
              ?.querySelector('[part~="track"]')
              ?.getAnimations() ?? [];

          const timing = animation?.effect?.getTiming();

          return {
            direction: timing?.direction,
            duration: timing?.duration,
            iterations: timing?.iterations,
            playState: animation?.playState,
          };
        }),
      )
      .toStrictEqual({
        direction: 'normal',
        // 200 pixels at 50 a second.
        duration: 4000,
        iterations: Infinity,
        playState: 'running',
      });

    await expect
      .poll(() =>
        host.evaluate((element) => element.matches(':state(running)')),
      )
      .toBe(true);

    await expect
      .poll(() =>
        host.evaluate((element) => element.matches(':state(stopped)')),
      )
      .toBe(false);

    await host.evaluate((element: Marquee) => {
      element.speed = 100;
    });

    await expect
      .poll(() =>
        host.evaluate(
          (element) =>
            element.shadowRoot
              ?.querySelector('[part~="track"]')
              ?.getAnimations()[0]
              ?.effect?.getTiming().duration,
        ),
      )
      .toBe(2000);

    // A quarter of the way along the 200 pixels it moves.
    expect(
      await host.evaluate((element) => {
        const track = element.shadowRoot?.querySelector(
          '[part~="track"]',
        ) as HTMLElement;

        const [animation] = track.getAnimations() as [Animation];
        const duration = Number(animation.effect?.getTiming().duration);

        animation.pause();
        animation.currentTime = 0;
        const before = track.getBoundingClientRect();
        animation.currentTime = duration / 4;
        const after = track.getBoundingClientRect();

        return {
          x: Math.round(after.left - before.left),
          y: Math.round(after.top - before.top),
        };
      }),
    ).toStrictEqual({ x: -50, y: 0 });
  },
);

test(
  'moves at 50 pixels a second when `speed` is not a positive number',
  { tag: '@miscellaneous' },
  async ({ render, page, setAttribute }) => {
    await render(
      () =>
        html`<slab-marquee style="inline-size: 400px">
          <span style="display: block; inline-size: 100px">One</span>
        </slab-marquee>`,
    );

    const host = page.locator('slab-marquee');

    await setAttribute(host, 'speed', 'fast');

    await expect
      .poll(() =>
        host.evaluate(
          (element) =>
            element.shadowRoot
              ?.querySelector('[part~="track"]')
              ?.getAnimations()[0]
              ?.effect?.getTiming().duration,
        ),
      )
      .toBe(2000);

    await setAttribute(host, 'speed', '-10');

    await expect
      .poll(() =>
        host.evaluate(
          (element) =>
            element.shadowRoot
              ?.querySelector('[part~="track"]')
              ?.getAnimations()[0]
              ?.effect?.getTiming().duration,
        ),
      )
      .toBe(2000);
  },
);

test(
  'moves one copy and the gap after it, however the track is padded',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<style>
            slab-marquee::part(track) {
              box-sizing: border-box;
              gap: 20px;
              padding-inline: 7px;
            }
          </style>
          <slab-marquee style="inline-size: 400px">
            <span style="display: block; inline-size: 100px">One</span>
          </slab-marquee>`,
    );

    const host = page.locator('slab-marquee');

    // 120 pixels at 50 a second.
    await expect
      .poll(() =>
        host.evaluate(
          (element) =>
            element.shadowRoot
              ?.querySelector('[part~="track"]')
              ?.getAnimations()[0]
              ?.effect?.getTiming().duration,
        ),
      )
      .toBe(2400);
  },
);

test(
  'copies what is slotted as many times as fill it',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-marquee style="inline-size: 600px" stop-label="Stop">
          <span style="display: block; inline-size: 100px">One</span>
        </slab-marquee>`,
    );

    const host = page.locator('slab-marquee');
    const copies = host.locator('> [aria-hidden="true"] > *');

    // As many 100-pixel copies as it takes to fill what the button leaves
    // of 600 pixels.
    const viewport = await host.evaluate(
      (element) =>
        element.shadowRoot?.querySelector('[part~="viewport"]')?.clientWidth,
    );

    await expect(copies).toHaveCount(Math.ceil(Number(viewport) / 100));
    await expect(copies.first()).toHaveText('One');

    await host.evaluate((element) => {
      element.style.inlineSize = '250px';
    });

    await expect
      .poll(async () => {
        const width = await host.evaluate(
          (element) =>
            element.shadowRoot?.querySelector('[part~="viewport"]')
              ?.clientWidth,
        );

        return (await copies.count()) === Math.ceil(Number(width) / 100);
      })
      .toBe(true);
  },
);

test(
  'hides its copies from screenreaders and the tab sequence, and drops their IDs',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-marquee style="inline-size: 400px">
          <a href="#one" id="one">One</a>
          <span><button type="button">Two</button></span>
        </slab-marquee>`,
    );

    const copies = page.locator('slab-marquee > [aria-hidden="true"]');

    await expect(copies).toHaveCSS('display', 'contents');
    await expect(copies.locator('a').first()).toHaveAttribute('tabindex', '-1');
    await expect(copies.locator('a').first()).not.toHaveAttribute('id');

    await expect(copies.locator('button').first()).toHaveAttribute(
      'tabindex',
      '-1',
    );

    await expect(copies.locator('span').first()).not.toHaveAttribute(
      'tabindex',
    );

    await expect(page.locator('#one')).toHaveCount(1);
  },
);

test(
  'copies text as well as elements, but not whitespace or its icons',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-marquee style="inline-size: 400px"
          >Breaking news <svg slot="stop-icon"></svg>
        </slab-marquee>`,
    );

    const copy = page
      .locator('slab-marquee > [aria-hidden="true"] > *')
      .first();

    await expect(copy).toHaveText('Breaking news ');
    await expect(copy.locator('svg')).toHaveCount(0);
  },
);

test(
  'copies again when what is slotted changes',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-marquee style="inline-size: 400px">
          <span>One</span>
        </slab-marquee>`,
    );

    const host = page.locator('slab-marquee');
    const copy = host.locator('> [aria-hidden="true"] > *').first();

    await expect(copy).toHaveText('One');

    // Text, deep in it.
    await host.locator('> span').evaluate((element) => {
      (element.firstChild as Text).data = 'Uno';
    });

    await expect(copy).toHaveText('Uno');

    // Added after its copies, which move after it.
    await host.evaluate((element) => {
      element.append(
        Object.assign(document.createElement('span'), { textContent: 'Dos' }),
      );
    });

    await expect(copy).toHaveText('UnoDos');

    await expect
      .poll(() =>
        host.evaluate((element) =>
          element.lastElementChild?.getAttribute('aria-hidden'),
        ),
      )
      .toBe('true');

    // Its own attributes aren't what's slotted, and don't copy it again.
    await copy.evaluate((element) => {
      element.dataset.test = 'kept';
    });

    await host.evaluate((element: Marquee) => {
      element.label = 'Label';
    });

    await expect(copy).toHaveAttribute('data-test', 'kept');
  },
);

test(
  'stops moving once nothing is slotted, and moves again once something is',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-marquee style="inline-size: 400px">
          <span>One</span>
        </slab-marquee>`,
    );

    const host = page.locator('slab-marquee');

    const animations = () =>
      host.evaluate(
        (element) =>
          element.shadowRoot?.querySelector('[part~="track"]')?.getAnimations()
            .length,
      );

    await expect.poll(animations).toBe(1);

    await host.evaluate((element) => {
      element.querySelector('span')?.remove();
    });

    await expect.poll(animations).toBe(0);
    await expect(host.locator('> [aria-hidden="true"] > *')).toHaveCount(0);

    await expect
      .poll(() =>
        host.evaluate((element) => element.matches(':state(running)')),
      )
      .toBe(false);

    await host.evaluate((element) => {
      element.append(
        Object.assign(document.createElement('span'), { textContent: 'Two' }),
      );
    });

    await expect.poll(animations).toBe(1);
  },
);

test(
  'does not move while what is slotted takes no room',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-marquee style="inline-size: 400px">
          <span>One</span>
        </slab-marquee>`,
    );

    const host = page.locator('slab-marquee');

    const animations = () =>
      host.evaluate(
        (element) =>
          element.shadowRoot?.querySelector('[part~="track"]')?.getAnimations()
            .length,
      );

    await expect.poll(animations).toBe(1);

    await host.evaluate((element) => {
      element.querySelector('span')?.style.setProperty('display', 'none');
    });

    await expect.poll(animations).toBe(0);

    await expect
      .poll(() =>
        host.evaluate((element) => element.matches(':state(running)')),
      )
      .toBe(false);

    await host.evaluate((element) => {
      element.querySelector('span')?.style.removeProperty('display');
    });

    await expect.poll(animations).toBe(1);
  },
);

test(
  'moves rightward in a right-to-left page',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-marquee dir="rtl" style="inline-size: 400px">
          <span style="display: block; inline-size: 100px">One</span>
        </slab-marquee>`,
    );

    const host = page.locator('slab-marquee');

    await expect
      .poll(() =>
        host.evaluate(
          (element) =>
            element.shadowRoot
              ?.querySelector('[part~="track"]')
              ?.getAnimations().length,
        ),
      )
      .toBe(1);

    // A quarter of the way along the 100 pixels it moves.
    expect(
      await host.evaluate((element) => {
        const track = element.shadowRoot?.querySelector(
          '[part~="track"]',
        ) as HTMLElement;

        const [animation] = track.getAnimations() as [Animation];
        const duration = Number(animation.effect?.getTiming().duration);

        animation.pause();
        animation.currentTime = 0;
        const before = track.getBoundingClientRect();
        animation.currentTime = duration / 4;
        const after = track.getBoundingClientRect();

        return {
          x: Math.round(after.left - before.left),
          y: Math.round(after.top - before.top),
        };
      }),
    ).toStrictEqual({ x: 25, y: 0 });
  },
);

test(
  'moves upward when vertical, and the other way when `reverse` is set',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-marquee orientation="vertical" style="block-size: 200px">
          <div style="block-size: 50px">One</div>
          <div style="block-size: 50px">Two</div>
        </slab-marquee>`,
    );

    const host = page.locator('slab-marquee');

    const animation = () =>
      host.evaluate((element) => {
        const [first] =
          element.shadowRoot
            ?.querySelector('[part~="track"]')
            ?.getAnimations() ?? [];

        return first?.effect?.getTiming().direction;
      });

    await expect.poll(animation).toBe('normal');

    // Two copies of 100 pixels fill 200.
    await expect(host.locator('> [aria-hidden="true"] > *')).toHaveCount(2);

    // A quarter of the way along the 100 pixels it moves.
    expect(
      await host.evaluate((element) => {
        const track = element.shadowRoot?.querySelector(
          '[part~="track"]',
        ) as HTMLElement;

        const [animation] = track.getAnimations() as [Animation];
        const duration = Number(animation.effect?.getTiming().duration);

        animation.pause();
        animation.currentTime = 0;
        const before = track.getBoundingClientRect();
        animation.currentTime = duration / 4;
        const after = track.getBoundingClientRect();

        return {
          x: Math.round(after.left - before.left),
          y: Math.round(after.top - before.top),
        };
      }),
    ).toStrictEqual({ x: 0, y: -25 });

    await host.evaluate((element: Marquee) => {
      element.reverse = true;
    });

    await expect.poll(animation).toBe('reverse');

    // Downward, a quarter of the way along the 100 pixels it moves.
    expect(
      await host.evaluate((element) => {
        const track = element.shadowRoot?.querySelector(
          '[part~="track"]',
        ) as HTMLElement;

        const [animation] = track.getAnimations() as [Animation];
        const duration = Number(animation.effect?.getTiming().duration);

        animation.pause();
        animation.currentTime = 0;
        const before = track.getBoundingClientRect();
        animation.currentTime = duration / 4;
        const after = track.getBoundingClientRect();

        return {
          x: Math.round(after.left - before.left),
          y: Math.round(after.top - before.top),
        };
      }),
    ).toStrictEqual({ x: 0, y: 25 });
  },
);

test(
  'carries on from where it was along the loop when resized',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-marquee style="inline-size: 400px">
          <span style="display: block; inline-size: 100px">One</span>
        </slab-marquee>`,
    );

    const host = page.locator('slab-marquee');

    await expect
      .poll(() =>
        host.evaluate(
          (element) =>
            element.shadowRoot
              ?.querySelector('[part~="track"]')
              ?.getAnimations().length,
        ),
      )
      .toBe(1);

    const progress = await host.evaluate(async (element: Marquee) => {
      element.stop();
      await element.updateComplete;

      const [animation] =
        element.shadowRoot?.querySelector('[part~="track"]')?.getAnimations() ??
        [];

      if (animation) {
        animation.currentTime = 1000;
      }

      element.querySelector('span')?.style.setProperty('inline-size', '200px');

      return new Promise((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve(animation?.effect?.getComputedTiming().progress);
          });
        });
      });
    });

    // A half of the way along 100 pixels is a half of the way along 200.
    expect(progress).toBe(0.5);
  },
);

test(
  'stops and starts with `stop()` and `start()`',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () =>
        html`<slab-marquee style="inline-size: 400px">
          <span>One</span>
        </slab-marquee>`,
    );

    const host = page.locator('slab-marquee');

    const playState = () =>
      host.evaluate(
        (element) =>
          element.shadowRoot
            ?.querySelector('[part~="track"]')
            ?.getAnimations()[0]?.playState,
      );

    await expect.poll(playState).toBe('running');

    await host.evaluate((element: Marquee) => {
      element.stop();
    });

    await expect.poll(playState).toBe('paused');

    await expect(host.getByRole('button')).toHaveAccessibleName(
      'Start scrolling',
    );

    await expect
      .poll(() =>
        host.evaluate((element) => element.matches(':state(stopped)')),
      )
      .toBe(true);

    await expect
      .poll(() =>
        host.evaluate((element) => element.matches(':state(running)')),
      )
      .toBe(false);

    await host.evaluate((element: Marquee) => {
      element.start();
    });

    await expect.poll(playState).toBe('running');

    await expect(host.getByRole('button')).toHaveAccessibleName(
      'Stop scrolling',
    );
  },
);

test(
  'submits a control once, not its copies',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await render(
      () => html`
        <form>
          <slab-marquee>
            <input name="radio" type="radio" value="a" checked />
            <input name="text" required value="b" />
          </slab-marquee>
        </form>
      `,
    );

    await expect(page.locator('slab-marquee input')).not.toHaveCount(2);

    const form = page.locator('form');

    expect(
      await form.evaluate((form: HTMLFormElement) => [...new FormData(form)]),
    ).toStrictEqual([
      ['radio', 'a'],
      ['text', 'b'],
    ]);
  },
);

test(
  'starts out stopped when the user prefers reduced motion, even once moved',
  { tag: '@miscellaneous' },
  async ({ render, page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await render(
      () =>
        html`<slab-marquee style="inline-size: 400px">
          <span>One</span>
        </slab-marquee>`,
    );

    const host = page.locator('slab-marquee');

    const playState = () =>
      host.evaluate(
        (element) =>
          element.shadowRoot
            ?.querySelector('[part~="track"]')
            ?.getAnimations()[0]?.playState,
      );

    await expect.poll(playState).toBe('paused');

    await expect
      .poll(() =>
        host.evaluate((element) => element.matches(':state(stopped)')),
      )
      .toBe(true);

    await host.evaluate((element: Marquee) => {
      element.start();
    });

    await expect.poll(playState).toBe('running');

    // Moved, it doesn't stop again, and still copies what's slotted.
    await host.evaluate((element) => {
      document.body.append(element);
      element.querySelector('span')?.append(' more');
    });

    await expect.poll(playState).toBe('running');

    await expect(host.locator('> [aria-hidden="true"] > *').first()).toHaveText(
      'One more',
    );
  },
);
