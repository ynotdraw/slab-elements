import './transfer-list.js';
import { html, nothing } from 'lit';
import { withActions } from 'storybook/actions/decorator';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Transfer List',
  decorators: [
    withActions,
    (story) =>
      html`<form action="/">
        <script type="ignore">
          import 'slab-elements/transfer-list.js';
        </script>

        ${story()}
      </form>`,
  ],
  parameters: {
    actions: {
      handles: ['change', 'input', 'invalid'],
    },
  },
  args: {
    label: 'Toppings',
    disabled: false,
    'hide-label': false,
    name: '',
    required: false,
  },
  argTypes: {
    label: {
      table: { type: { summary: 'string' } },
      type: { name: 'string', required: true },
    },
    disabled: {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    'hide-label': {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    name: {
      table: { type: { summary: 'string' } },
    },
    required: {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
  },
  render(arguments_) {
    /* eslint-disable @typescript-eslint/prefer-nullish-coalescing */
    return html`
      <slab-transfer-list
        label=${arguments_.label || nothing}
        name=${arguments_.name || nothing}
        ?disabled=${arguments_.disabled}
        ?hide-label=${arguments_['hide-label'] || nothing}
        ?required=${arguments_.required}
      >
        <slab-listbox label="Available" slot="source" multiple>
          <slab-option value="basil">Basil</slab-option>
          <slab-option value="mushrooms">Mushrooms</slab-option>
          <slab-option value="olives">Olives</slab-option>
          <slab-option value="peppers">Peppers</slab-option>
        </slab-listbox>

        <slab-listbox label="Chosen" slot="target" multiple>
          <slab-option value="cheese">Cheese</slab-option>
        </slab-listbox>
      </slab-transfer-list>
    `;
  },
};

export default meta;

export const TransferList: StoryObj = {
  tags: ['!autodocs'],
};

export const WithError: StoryObj = {
  args: {
    required: true,
  },
};
