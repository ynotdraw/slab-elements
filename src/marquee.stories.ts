import './marquee.js';
import { html, nothing } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Marquee',
  decorators: [
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/marquee.js';
        </script>

        ${story()}`,
  ],
  args: {
    label: 'Site news',
    orientation: 'horizontal',
    reverse: false,
    speed: 50,
    'start-label': '',
    'stop-label': '',
    version: '',
  },
  argTypes: {
    orientation: {
      control: 'select',
      options: ['horizontal', 'vertical'],
    },
    speed: {
      table: {
        type: { summary: 'number', detail: '// Pixels a second' },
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
    return html`<slab-marquee
      label=${arguments_.label || nothing}
      orientation=${arguments_.orientation}
      ?reverse=${arguments_.reverse}
      speed=${arguments_.speed}
      start-label=${arguments_['start-label'] || nothing}
      stop-label=${arguments_['stop-label'] || nothing}
      style=${
        arguments_.orientation === 'vertical'
          ? 'block-size: 6rem'
          : 'inline-size: 30rem'
      }
    >
      <span>Level 3 slab poured</span>
      <span>Crane inspection Thursday</span>
      <span>Rebar delivery at 7:00</span>
    </slab-marquee>`;
  },
};

export default meta;

export const Marquee: StoryObj = {};
