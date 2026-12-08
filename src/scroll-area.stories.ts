import './scroll-area.js';
import { html } from 'lit';
import { withActions } from 'storybook/actions/decorator';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Scroll Area',
  decorators: [
    withActions,
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/scroll-area.js';
        </script>

        ${story()}`,
  ],
  parameters: {
    actions: {
      handles: ['scroll', 'scrollend'],
    },
    docs: {
      story: {
        autoplay: true,
      },
    },
  },
  args: {
    label: 'Label',
    'slot="default"': '',
    'addEventListener(event, handler)': '',
    'scrollTo(options)': '',
    'scrollBy(options)': '',
    version: '',
  },
  argTypes: {
    label: {
      table: {
        type: {
          summary: 'string',
          detail: '// Names the region that scrolls',
        },
      },
      type: { name: 'string', required: true },
    },
    'slot="default"': {
      control: false,
      table: {
        type: { summary: 'Node', detail: '// What scrolls' },
      },
      type: { name: 'function', required: true },
    },
    'addEventListener(event, handler)': {
      control: false,
      table: {
        type: {
          summary: 'method',
          detail:
            '(event: "scroll" | "scrollend", handler: (event: Event) => void): void',
        },
      },
    },
    'scrollTo(options)': {
      control: false,
      table: {
        type: {
          summary: 'method',
          detail: '(options?: ScrollToOptions): void',
        },
      },
    },
    'scrollBy(options)': {
      control: false,
      table: {
        type: {
          summary: 'method',
          detail: '(options?: ScrollToOptions): void',
        },
      },
    },
    version: {
      control: false,
      table: {
        defaultValue: {
          summary: import.meta.env.VITE_SLAB_VERSION,
        },
        type: { summary: 'string', detail: '// For debugging' },
      },
    },
  },
  render(arguments_) {
    return html`<slab-scroll-area
      label=${arguments_.label}
      style="block-size: 12rem; inline-size: 20rem"
    >
      ${Array.from(
        { length: 30 },
        (_, index) =>
          html`<p style="white-space: nowrap">
            Line ${index + 1}, which is long enough to scroll sideways as well.
          </p>`,
      )}
    </slab-scroll-area>`;
  },
};

export default meta;

export const ScrollArea: StoryObj = {};
