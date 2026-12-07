import './format-date.js';
import { html, nothing } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Format Date',
  decorators: [
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/format-date.js';
        </script>

        ${story()}`,
  ],
  args: {
    datetime: '2026-12-14T07:30:00Z',
    'format-options': '{ "dateStyle": "long", "timeStyle": "short" }',
    version: '',
  },
  argTypes: {
    datetime: {
      table: {
        type: {
          summary: 'string | Date',
          detail: '// Any date `new Date()` reads. Now when unset.',
        },
      },
    },
    'format-options': {
      table: {
        type: {
          summary: 'Intl.DateTimeFormatOptions',
          detail: '// As JSON',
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
    return html`<slab-format-date
      datetime=${arguments_.datetime || nothing}
      format-options=${arguments_['format-options'] || nothing}
    ></slab-format-date>`;
  },
};

export default meta;

export const FormatDate: StoryObj = {};
