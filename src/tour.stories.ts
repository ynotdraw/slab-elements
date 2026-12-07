import './tour.js';
import { html } from 'lit';
import { withActions } from 'storybook/actions/decorator';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Tour',
  decorators: [
    withActions,
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/tour.js';
        </script>

        ${story()}`,
  ],
  parameters: {
    actions: {
      handles: ['beforetoggle', 'change', 'toggle'],
    },
  },
  args: {
    index: 0,
    label: 'Tour',
    open: true,
    version: '',
  },
  argTypes: {
    index: {
      table: {
        defaultValue: { summary: '0' },
        type: { summary: 'number', detail: "// The current step's, from 0" },
      },
    },
    label: {
      table: {
        type: { summary: 'string' },
      },
      type: { name: 'string', required: true },
    },
    open: {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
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
    return html`<p>
        <button id="tour-search" type="button">Search</button>
        <button id="tour-new" type="button">New project</button>
      </p>

      <slab-tour
        index=${arguments_.index}
        label=${arguments_.label}
        ?open=${arguments_.open}
      >
        <slab-tour-step label="Welcome"
          >Here's a quick look around.</slab-tour-step
        >
        <slab-tour-step anchor="tour-search" label="Search">
          Find anything from here.
        </slab-tour-step>
        <slab-tour-step anchor="tour-new" label="New project" placement="right">
          Start a project here.
        </slab-tour-step>
      </slab-tour>`;
  },
};

export default meta;

export const Tour: StoryObj = {};
