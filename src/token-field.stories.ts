import './token-field.js';
import { html, nothing } from 'lit';
import { withActions } from 'storybook/actions/decorator';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Token Field',
  decorators: [
    withActions,
    (story) =>
      html`<form action="/">
        <script type="ignore">
          import 'slab-elements/token-field.js';
        </script>

        ${story()}
      </form>`,
  ],
  parameters: {
    actions: {
      handles: ['change', 'input', 'invalid', 'search'],
    },
  },
  args: {
    label: 'Message',
    disabled: false,
    'hide-label': false,
    name: '',
    placeholder: 'Type @ to mention someone',
    readonly: false,
    required: false,
    'token-name': '',
    triggers: '@',
    value: '',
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
    placeholder: {
      table: { type: { summary: 'string' } },
    },
    readonly: {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    required: {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    'token-name': {
      table: { type: { summary: 'string' } },
    },
    triggers: {
      table: {
        defaultValue: { summary: '"@"' },
        type: { summary: 'string' },
      },
    },
    value: {
      table: { type: { summary: 'string' } },
    },
  },
  render(arguments_) {
    /* eslint-disable @typescript-eslint/prefer-nullish-coalescing */
    return html`<slab-token-field
      label=${arguments_.label}
      name=${arguments_.name || nothing}
      placeholder=${arguments_.placeholder || nothing}
      token-name=${arguments_['token-name'] || nothing}
      triggers=${arguments_.triggers}
      value=${arguments_.value || nothing}
      ?disabled=${arguments_.disabled}
      ?hide-label=${arguments_['hide-label']}
      ?readonly=${arguments_.readonly}
      ?required=${arguments_.required}
    >
      <slab-option value="ann">Ann Lee</slab-option>
      <slab-option value="bo">Bo Chen</slab-option>
      <slab-option value="cy">Cy Annis</slab-option>
    </slab-token-field>`;
  },
};

export default meta;

export const TokenField: StoryObj = {};
