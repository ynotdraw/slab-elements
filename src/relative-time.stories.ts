import './relative-time.js';
import { html, nothing } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Relative Time',
  decorators: [
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/relative-time.js';
        </script>

        ${story()}`,
  ],
  args: {
    datetime: new Date(Date.now() - 3 * 60 * 1000).toISOString(),
    'format-options': '',
    version: '',
  },
  argTypes: {
    datetime: {
      table: {
        type: {
          summary: 'string | Date',
          detail: '// Any date `new Date()` reads',
        },
      },
      type: { name: 'string', required: true },
    },
    'format-options': {
      table: {
        type: {
          summary: 'Intl.RelativeTimeFormatOptions',
          detail: '// As JSON. `numeric` is "auto" when unset.',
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
    return html`<slab-relative-time
      datetime=${arguments_.datetime || nothing}
      format-options=${arguments_['format-options'] || nothing}
    ></slab-relative-time>`;
  },
};

export default meta;

export const RelativeTime: StoryObj = {};
