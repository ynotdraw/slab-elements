import './calendar.js';
import { html, nothing } from 'lit';
import { withActions } from 'storybook/actions/decorator';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Calendar',
  decorators: [
    withActions,
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/calendar.js';
        </script>

        ${story()}`,
  ],
  parameters: {
    actions: {
      handles: ['change'],
    },
    docs: {
      story: {
        autoplay: true,
      },
    },
  },
  args: {
    'addEventListener(event, handler)': '',
    calendar: '',
    max: '',
    min: '',
    months: 1,
    'next-label': '',
    'previous-label': '',
    range: false,
    value: '2026-10-15',
    version: '',
  },
  argTypes: {
    'addEventListener(event, handler)': {
      control: false,
      table: {
        type: {
          summary: 'method',
          detail:
            '(event: "change", handler: (event: Event) => void): void\n\n// When the user selects a day, or with `range` the last day of a range.',
        },
      },
    },
    calendar: {
      table: {
        type: {
          summary: 'string',
          detail:
            '// The calendar system its months and years are in, such as "hebrew", "islamic-umalqura" or "persian", as `Intl` names them. Its language\'s own when unset.',
        },
      },
    },
    max: {
      table: {
        type: {
          summary: 'string',
          detail: '// The latest date that can be selected, as "yyyy-mm-dd".',
        },
      },
    },
    min: {
      table: {
        type: {
          summary: 'string',
          detail: '// The earliest date that can be selected, as "yyyy-mm-dd".',
        },
      },
    },
    months: {
      control: { type: 'number', min: 1, max: 4 },
      table: {
        defaultValue: { summary: '1' },
        type: {
          summary: 'number',
          detail:
            '// How many months to show side by side, from the one the tabbable day is in.',
        },
      },
    },
    'next-label': {
      table: {
        type: {
          summary: 'string',
          detail:
            '// The next month button\'s text and so its accessible name. "Next month" when unset.',
        },
      },
    },
    'previous-label': {
      table: {
        type: {
          summary: 'string',
          detail:
            '// The previous month button\'s text and so its accessible name. "Previous month" when unset.',
        },
      },
    },
    range: {
      table: {
        defaultValue: { summary: 'false' },
        type: {
          summary: 'boolean',
          detail: '// Selects a range of days rather than one.',
        },
      },
    },
    value: {
      table: {
        defaultValue: { summary: '""' },
        type: {
          summary: 'string',
          detail:
            '// The selected date, as "yyyy-mm-dd", or with `range` the selected range, as "yyyy-mm-dd/yyyy-mm-dd". The attribute is the default value. The property is the current one.',
        },
      },
    },
    'week-start': {
      control: { type: 'number', min: 0, max: 6 },
      table: {
        type: {
          summary: 'number',
          detail:
            "// The day weeks start on, from 0 for Sunday to 6 for Saturday. Its language's own when unset.",
        },
      },
    },
    version: {
      control: false,
      table: {
        defaultValue: { summary: import.meta.env.VITE_SLAB_VERSION },
        type: { summary: 'string', detail: '// For debugging' },
      },
    },
  },
  render(arguments_) {
    /* eslint-disable @typescript-eslint/prefer-nullish-coalescing */
    return html`<slab-calendar
      calendar=${arguments_.calendar || nothing}
      max=${arguments_.max || nothing}
      min=${arguments_.min || nothing}
      months=${arguments_.months}
      next-label=${arguments_['next-label'] || nothing}
      previous-label=${arguments_['previous-label'] || nothing}
      ?range=${arguments_.range}
      value=${arguments_.value || nothing}
      week-start=${arguments_['week-start'] ?? nothing}
    ></slab-calendar>`;
  },
};

export default meta;

export const Calendar: StoryObj = {};

export const Range: StoryObj = {
  args: {
    range: true,
    value: '2026-10-12/2026-10-16',
  },
};

export const Months: StoryObj = {
  args: {
    months: 2,
    range: true,
    value: '2026-10-26/2026-11-06',
  },
};

// Weekends, through `isDateUnavailable`, which is a property only.
export const UnavailableDates: StoryObj = {
  render() {
    return html`<slab-calendar
      range
      value="2026-10-12/2026-10-16"
      .isDateUnavailable=${(date: string) =>
        [0, 6].includes(new Date(date).getUTCDay())}
    ></slab-calendar>`;
  },
};

// The Hebrew calendar's months, with Gregorian dates as the value.
export const CalendarSystem: StoryObj = {
  args: {
    calendar: 'hebrew',
    value: '2026-10-16',
  },
};

// Weeks start on Monday in British English.
export const LocaleWeekStart: StoryObj = {
  render() {
    return html`<div lang="en-GB">
      <slab-calendar value="2026-10-15"></slab-calendar>
    </div>`;
  },
};
