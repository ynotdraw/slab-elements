import './highlight.js';
import { html } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Highlight',
  decorators: [
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/highlight.js';
        </script>

        ${story()}`,
  ],
  args: {
    'match-case': false,
    'match-diacritics': false,
    query: 'slab',
    'slot="default"': 'Slab on grade, poured as one slab with its footings.',
    version: '',
    'whole-words': false,
  },
  argTypes: {
    'slot="default"': {
      table: {
        type: { summary: 'Text' },
      },
    },
    'match-case': {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    'match-diacritics': {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    query: {
      table: {
        defaultValue: { summary: '""' },
        type: { summary: 'string' },
      },
    },
    version: {
      control: false,
      table: {
        defaultValue: { summary: import.meta.env.VITE_SLAB_VERSION },
        type: { summary: 'string', detail: '// For debugging' },
      },
    },
    'whole-words': {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
  },
  render(arguments_) {
    return html`<slab-highlight
      ?match-case=${arguments_['match-case']}
      ?match-diacritics=${arguments_['match-diacritics']}
      query=${arguments_.query}
      ?whole-words=${arguments_['whole-words']}
      >${arguments_['slot="default"']}</slab-highlight
    >`;
  },
};

export default meta;

export const Highlight: StoryObj = {};
