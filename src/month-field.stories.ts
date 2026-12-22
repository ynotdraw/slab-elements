import './month-field.js';
import { html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { withActions } from 'storybook/actions/decorator';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Month Field',
  decorators: [
    withActions,
    (story) =>
      html`<form action="/">
        <script type="ignore">
          import 'slab-elements/month-field.js';
        </script>

        ${story()}
      </form>`,
  ],
  parameters: {
    actions: {
      handles: ['change', 'input', 'invalid'],
    },
    docs: {
      story: {
        autoplay: true,
      },
    },
  },
  args: {
    disabled: false,
    'hide-label': false,
    label: 'Label',
    max: undefined,
    min: undefined,
    name: '',
    readonly: false,
    required: false,
    step: undefined,
    value: '2026-10',
  },
  argTypes: {
    label: {
      table: { type: { summary: 'string' } },
      type: { name: 'string', required: true },
    },
  },
  render(arguments_) {
    return html`<slab-month-field
      label=${arguments_.label}
      max=${ifDefined(arguments_.max)}
      min=${ifDefined(arguments_.min)}
      name=${arguments_.name}
      step=${ifDefined(arguments_.step)}
      value=${arguments_.value}
      ?disabled=${arguments_.disabled}
      ?hide-label=${arguments_['hide-label']}
      ?readonly=${arguments_.readonly}
      ?required=${arguments_.required}
    ></slab-month-field>`;
  },
};

export default meta;

export const MonthField: StoryObj = {};
