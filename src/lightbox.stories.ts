import './lightbox.js';
import { html } from 'lit';
import { withActions } from 'storybook/actions/decorator';
import type { Meta, StoryObj } from '@storybook/web-components';

// A colored rectangle to stand in for a photo, without a request.
function photo(color: string) {
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="${color}"/></svg>`,
  )}`;
}

const meta: Meta = {
  title: 'Lightbox',
  decorators: [
    withActions,
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/lightbox.js';
        </script>

        ${story()}`,
  ],
  parameters: {
    actions: {
      handles: ['change', 'close', 'toggle', 'zoomchange'],
    },
  },
  args: {
    index: 0,
    label: 'Photos',
    loop: false,
    'max-zoom': 4,
    open: true,
    version: '',
  },
  argTypes: {
    index: {
      table: {
        defaultValue: { summary: '0' },
        type: { summary: 'number' },
      },
    },
    label: {
      table: {
        type: { summary: 'string' },
      },
    },
    loop: {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    'max-zoom': {
      table: {
        defaultValue: { summary: '4' },
        type: { summary: 'number' },
      },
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
    return html`<slab-lightbox
      index=${arguments_.index}
      label=${arguments_.label}
      ?loop=${arguments_.loop}
      max-zoom=${arguments_['max-zoom']}
      ?open=${arguments_.open}
    >
      <img alt="Red" src=${photo('#d9492a')} />
      <img alt="Gray" src=${photo('#5e5a55')} />
      <img alt="Sand" src=${photo('#e8d5b0')} />
    </slab-lightbox>`;
  },
};

export default meta;

export const Lightbox: StoryObj = {};
