import { html, nothing } from 'lit';
import { withActions } from 'storybook/actions/decorator';
import type { Meta, StoryObj } from '@storybook/web-components';
import AutocompleteComponent from './autocomplete.js';
import './option.js';
import './option-group.js';
import './popover.js';

const meta: Meta = {
  title: 'Autocomplete',
  decorators: [
    withActions,
    (story) =>
      html`<form action="/">
        <script type="ignore">
          import 'slab-elements/autocomplete.js';
          import 'slab-elements/option.js';
        </script>

        ${story()}
      </form>`,
  ],
  parameters: {
    actions: {
      handles: ['change', 'input', 'invalid', 'search'],
    },
    docs: {
      story: {
        autoplay: true,
      },
    },
  },
  play(context) {
    context.canvasElement
      .querySelector('form')
      ?.addEventListener('submit', (event: Event) => {
        event.preventDefault();

        // We reload the page to give the impression of a submission while keeping
        // the user on the same page.
        window.location.reload();
      });
  },
  render(arguments_) {
    /* eslint-disable @typescript-eslint/prefer-nullish-coalescing */
    return html`
      <slab-autocomplete
        label=${arguments_.label || nothing}
        name=${arguments_.name || nothing}
        placeholder=${arguments_.placeholder || nothing}
        ?disabled=${arguments_.disabled}
        ?hide-label=${arguments_['hide-label'] || nothing}
        ?multiple=${arguments_.multiple}
        ?required=${arguments_.required}
      >
        <slab-option value="apple">Apple</slab-option>
        <slab-option value="apricot">Apricot</slab-option>
        <slab-option value="banana">Banana</slab-option>
        <slab-option value="blueberry">Blueberry</slab-option>
        <slab-option value="cherry" disabled>Cherry</slab-option>
        <slab-option value="grape">Grape</slab-option>
        ${
          arguments_['slot="empty"']
            ? html`<span slot="empty">${arguments_['slot="empty"']}</span>`
            : nothing
        }
      </slab-autocomplete>
    `;
  },
  args: {
    label: 'Fruit',
    'slot="default"': '',
    'slot="empty"': 'No fruit matches',
    disabled: false,
    'hide-label': false,
    multiple: false,
    name: 'fruit',
    placeholder: 'Search fruit',
    required: false,
  },
  argTypes: {
    label: {
      table: {
        type: { summary: 'string' },
      },
      type: { name: 'string', required: true },
    },
    'slot="default"': {
      control: false,
      table: {
        type: { summary: 'Option | OptionGroup' },
      },
      type: { name: 'function', required: true },
    },
    'slot="empty"': {
      table: {
        type: {
          summary: 'Element | string',
          detail: '// Shown when no Option matches what was typed.',
        },
      },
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
    multiple: {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    name: {
      table: {
        defaultValue: { summary: '""' },
        type: { summary: 'string' },
      },
    },
    placeholder: {
      table: {
        type: { summary: 'string' },
      },
    },
    required: {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
  },
};

export default meta;

export const Autocomplete: StoryObj = {
  tags: ['!autodocs'],
};

export const Multiple: StoryObj = {
  args: {
    multiple: true,
  },
};

export const InAPopover: StoryObj = {
  render() {
    return html`<slab-popover label="Labels">
      <button slot="anchor" type="button">Labels</button>

      <slab-autocomplete
        label="Labels"
        placeholder="Filter labels"
        hide-label
        multiple
      >
        <slab-option value="bug">Bug</slab-option>
        <slab-option value="docs">Documentation</slab-option>
        <slab-option value="feature">Feature</slab-option>
        <slab-option value="question">Question</slab-option>
        <span slot="empty">No labels match</span>
      </slab-autocomplete>
    </slab-popover>`;
  },
};

// Options from a pretend server, matching what's typed.
const fruit = ['Apple', 'Apricot', 'Banana', 'Blueberry', 'Cherry', 'Grape'];

async function onSearch(event: Event) {
  const autocomplete = event.currentTarget as AutocompleteComponent;
  const { query } = autocomplete;

  autocomplete.busy = true;
  await new Promise((resolve) => setTimeout(resolve, 500));

  // A later search has started, whose results win.
  if (autocomplete.query !== query) {
    return;
  }

  autocomplete.replaceChildren(
    ...fruit
      .filter((text) => text.toLowerCase().includes(query.toLowerCase()))
      .map((text) => {
        const option = document.createElement('slab-option');
        option.textContent = text;

        return option;
      }),
  );

  autocomplete.busy = false;
}

export const Search: StoryObj = {
  render() {
    return html`<slab-autocomplete
      label="Fruit"
      placeholder="Search fruit"
      .filter=${() => true}
      @search=${onSearch}
    >
      ${fruit.map((text) => html`<slab-option>${text}</slab-option>`)}
    </slab-autocomplete>`;
  },
};
