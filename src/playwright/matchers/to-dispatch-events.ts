import { type Locator, expect } from '@playwright/test';

interface SerializableEvent {
  bubbles: boolean;
  cancelable: boolean;
  composed: boolean;
  defaultPrevented: boolean;
  target: string;
  timeStamp: number;
  type: string;
}

export default expect.extend({
  async toDispatchEvents(
    locator: Locator,
    action: () => Promise<unknown>,
    expectedEvents: Omit<SerializableEvent, 'timeStamp'>[],
  ) {
    if (expectedEvents.length === 0) {
      throw new Error('`expectedEvents` should contain at least one event.');
    }

    await locator.evaluate((element, expectedEvents) => {
      // Sadly, there doesn't appear to be another way. We need to be certain that the
      // event listeners are in place before the action call is awaited. And the only
      // way to ensure that is for the matcher to first await this evaluation.
      //
      // Before you scoff, as I did, at adding a property to the window, consider how
      // useful this matcher is for testers. And consider whether this window nonsense
      // will be flaky or unreliable in any way.
      const windowWithEventsAndRemoveEventListeners =
        window as typeof window & {
          events: SerializableEvent[];
          removeEventListeners: () => void;
        };

      const removeEventListeners: (() => void)[] = [];

      windowWithEventsAndRemoveEventListeners.events = [];

      // Playwright tests are isolated. But a test can call this matcher multiple times.
      // So we remove every event listener before we return. If we don't, the previous
      // listener will continue adding events to `window.events.`
      windowWithEventsAndRemoveEventListeners.removeEventListeners = () => {
        for (const listener of removeEventListeners) {
          listener();
        }
      };

      // A Set to deduplicate events. So only one listener is added per event type.
      const eventTypes = new Set<string>(
        expectedEvents.map(({ type }) => type),
      );

      const handler = (event: Event) => {
        const windowWithEvents = window as typeof window & {
          events: SerializableEvent[];
        };

        windowWithEvents.events.push({
          bubbles: event.bubbles,
          cancelable: event.cancelable,
          composed: event.composed,
          defaultPrevented: event.defaultPrevented,
          target: event.target instanceof Element ? event.target.id : '',
          timeStamp: event.timeStamp,
          type: event.type,
        });
      };

      for (const type of eventTypes) {
        element.addEventListener(type, handler);

        removeEventListeners.push(() => {
          element.removeEventListener(type, handler);
        });
      }
    }, expectedEvents);

    await action();

    // Actions can take some time to dispatch their events, especially in CI. So
    // the matcher waits up to `timeout` for them.
    //
    // `.not` waits the whole time, because only the whole time can show that
    // an event never came. Otherwise the matcher stops waiting once as many
    // events as expected have arrived, then waits `settle` longer so an extra
    // event, such as a second "change", still fails the test. That ends most
    // calls in a fraction of `timeout`, and this matcher is used hundreds of
    // times in every browser.
    const timeout = 1000;
    const settle = 200;

    await locator.evaluate(
      (_, { count, settle, timeout }) => {
        const windowWithEvents = window as typeof window & {
          events: SerializableEvent[];
        };

        const start = performance.now();

        return new Promise<void>((resolve) => {
          const check = () => {
            const elapsed = performance.now() - start;

            if (elapsed >= timeout) {
              resolve();
            } else if (
              count !== null &&
              windowWithEvents.events.length >= count
            ) {
              setTimeout(resolve, Math.min(settle, timeout - elapsed));
            } else {
              setTimeout(check, 10);
            }
          };

          check();
        });
      },
      {
        count: this.isNot ? null : expectedEvents.length,
        settle,
        timeout,
      },
    );

    const receivedEvents = await locator
      .evaluate(() => {
        const windowWithEventsAndRemoveEventListeners =
          window as typeof window & {
            events: SerializableEvent[];
            removeEventListeners: () => void;
          };

        windowWithEventsAndRemoveEventListeners.removeEventListeners();

        return windowWithEventsAndRemoveEventListeners.events;
      })
      .then((receivedEvents) => {
        return (
          receivedEvents
            // The order in which the events were received matters because it should match the
            // order that browsers dispatch them. "input" events, for example, are always
            // dispatched before "change" events. So we sort before we compare the received
            // events to the expected ones.
            //
            // `>=` instead of simply `>` for because events dispatched by the browser often
            // have the exact same timestamp.
            //
            // For instance, if the component under test doesn't manually dispatch "input"
            // and "change" events and instead relies on those events to come from a native
            // checkbox. Then, under ideal conditions, the timestamps of those events will be
            // the same. And, if we didn't account for timestamp equality, then the test would
            // falsely fail.
            //
            // In my testing, events that are manually and sequentially dispatched never have
            // the same timestamp. However, after writing more tests, if we learn that those
            // events sometimes do have the same timestamp, we have two options:
            //
            // 1. Remove this functionality and don't assert event order given how few cases
            //    we need to assert it.
            // 2. Accept that, with enough test runs, the timestamps will eventually be unequal
            //    and a test will correctly fail.
            //
            // The latter option may seem unacceptable at first. But consider how low stakes
            // event order often is. If, say, Checkbox happens to dispatch "change" before
            // "input", would any bugs arise from it? Or is the order of those two events just
            // a nice-to-have in the spirit of aligning with native form controls?
            .toSorted((a, b) => (a.timeStamp >= b.timeStamp ? 1 : -1))
            .map((receivedEvent, index) => {
              const expectedEvent = expectedEvents[index];

              if (!expectedEvent) {
                return {
                  bubbles: receivedEvent.bubbles,
                  cancelable: receivedEvent.cancelable,
                  composed: receivedEvent.composed,
                  defaultPrevented: receivedEvent.defaultPrevented,
                  target: receivedEvent.target,
                  type: receivedEvent.type,
                };
              }

              // This matcher won't fail if a received event includes keys not in the expected
              // event. But, when it does fail, the error diff should only include keys being
              // asserted against so the tester isn't confused about what went wrong.
              return Object.fromEntries(
                Object.entries(receivedEvent).filter(([key]) => {
                  switch (key) {
                    case 'bubbles': {
                      return expectedEvent.bubbles !== undefined;
                    }
                    case 'cancelable': {
                      return expectedEvent.cancelable !== undefined;
                    }
                    case 'composed': {
                      return expectedEvent.composed !== undefined;
                    }
                    case 'defaultPrevented': {
                      return expectedEvent.defaultPrevented !== undefined;
                    }
                    case 'target': {
                      return expectedEvent.target !== undefined;
                    }
                    case 'type': {
                      return true;
                    }
                  }
                }),
              );
            })
        );
      });

    const hasTheRightEvents = expectedEvents.every((expectedEvent, index) => {
      const receivedEvent = receivedEvents[index];

      if (!receivedEvent) {
        return this.isNot;
      }

      return this.isNot
        ? receivedEvent.bubbles !== expectedEvent.bubbles &&
            receivedEvent.cancelable !== expectedEvent.cancelable &&
            receivedEvent.composed !== expectedEvent.composed &&
            receivedEvent.defaultPrevented !== expectedEvent.defaultPrevented &&
            receivedEvent.target !== expectedEvent.target &&
            receivedEvent.type !== expectedEvent.type
        : receivedEvent.bubbles === expectedEvent.bubbles &&
            receivedEvent.cancelable === expectedEvent.cancelable &&
            receivedEvent.composed === expectedEvent.composed &&
            receivedEvent.defaultPrevented === expectedEvent.defaultPrevented &&
            receivedEvent.target === expectedEvent.target &&
            receivedEvent.type === expectedEvent.type;
    });

    const hasTooManyOrTooFewEvents =
      receivedEvents.length !== expectedEvents.length;

    const message =
      hasTheRightEvents && !hasTooManyOrTooFewEvents
        ? () => ''
        : () =>
            this.utils.matcherHint('toDispatchEvents', 'locator', 'events', {
              isNot: this.isNot,
            }) +
            '\n\n' +
            // Locators have a `toString()` implementation that serializes nicely.
            //

            `Locator: ${locator.toString()}\n` +
            this.utils.printDiffOrStringify(
              this.isNot ? [] : expectedEvents,
              receivedEvents,
              'Expected',
              'Received',
              true,
            );

    return {
      message,
      pass: this.isNot
        ? !hasTheRightEvents
        : hasTheRightEvents && !hasTooManyOrTooFewEvents,
      name: 'toDispatchEvents',
      actual: receivedEvents,
      expected: this.isNot ? [] : expectedEvents,
    };
  },
});
