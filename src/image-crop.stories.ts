import { html, nothing } from 'lit';
import { withActions } from 'storybook/actions/decorator';
import type { Meta, StoryObj } from '@storybook/web-components';
import './image-crop.js';

// A gradient with a sun over hills, drawn here so the story needs no file.
const image = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><defs><linearGradient id="sky" x2="0" y2="1"><stop offset="0" stop-color="#2b2a4c"/><stop offset="1" stop-color="#f3a660"/></linearGradient></defs><rect width="1200" height="800" fill="url(#sky)"/><circle cx="860" cy="470" r="110" fill="#ffd48a"/><path d="M0 610 C180 540 320 560 470 600 S800 640 960 580 1120 540 1200 560 V800 H0Z" fill="#1f1b1d"/></svg>`,
)}`;

const meta: Meta = {
  title: 'Image Crop',
  decorators: [
    withActions,
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/image-crop.js';
        </script>

        <style>
          slab-image-crop {
            max-inline-size: 36rem;
          }

          slab-image-crop::part(selection) {
            box-shadow: 0 0 0 100vmax rgb(0 0 0 / 50%);
            outline: 2px solid white;
          }

          slab-image-crop::part(container) {
            overflow: hidden;
          }

          slab-image-crop::part(handle) {
            block-size: 1rem;
            inline-size: 1rem;
          }

          slab-image-crop::part(top),
          slab-image-crop::part(bottom) {
            inline-size: 100%;
          }

          slab-image-crop::part(left),
          slab-image-crop::part(right) {
            block-size: 100%;
          }

          slab-image-crop::part(focus-visible) {
            outline: 3px solid orange;
          }
        </style>

        ${story()}`,
  ],
  parameters: {
    actions: {
      handles: ['change', 'input', 'load', 'error'],
    },
  },
  args: {
    alt: 'Sun over hills',
    'aspect-ratio': '',
    'bottom-label': '',
    'crop-label': '',
    crossorigin: '',
    disabled: false,
    'left-label': '',
    'right-label': '',
    src: image,
    'toCanvas()': '',
    'top-label': '',
    version: '',
  },
  argTypes: {
    'aspect-ratio': {
      table: {
        type: {
          summary: 'string',
          detail:
            '// A width over a height, such as "1" or "16 / 9". Any shape when unset.',
        },
      },
    },
    'bottom-label': {
      table: {
        type: { summary: 'string', detail: '// "Bottom edge" when unset.' },
      },
    },
    'crop-label': {
      table: {
        type: { summary: 'string', detail: '// "Crop area" when unset.' },
      },
    },
    disabled: {
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    'left-label': {
      table: {
        type: { summary: 'string', detail: '// "Left edge" when unset.' },
      },
    },
    'right-label': {
      table: {
        type: { summary: 'string', detail: '// "Right edge" when unset.' },
      },
    },
    'toCanvas()': {
      control: false,
      table: {
        type: { summary: 'method', detail: '(): HTMLCanvasElement' },
      },
    },
    'top-label': {
      table: {
        type: { summary: 'string', detail: '// "Top edge" when unset.' },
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
    return html`<slab-image-crop
      alt=${arguments_.alt || nothing}
      aspect-ratio=${arguments_['aspect-ratio'] || nothing}
      bottom-label=${arguments_['bottom-label'] || nothing}
      crop-label=${arguments_['crop-label'] || nothing}
      crossorigin=${arguments_.crossorigin || nothing}
      left-label=${arguments_['left-label'] || nothing}
      right-label=${arguments_['right-label'] || nothing}
      src=${arguments_.src || nothing}
      top-label=${arguments_['top-label'] || nothing}
      ?disabled=${arguments_.disabled}
    ></slab-image-crop>`;
  },
};

export default meta;

export const ImageCrop: StoryObj = {};
