import './table-of-contents.js';
import { html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Table of Contents',
  decorators: [
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/table-of-contents.js';
        </script>

        ${story()}`,
  ],
  args: {
    'slot="default"': '',
    version: '',
  },
  argTypes: {
    'slot="default"': {
      control: false,
      table: {
        type: {
          summary: 'Element',
          detail:
            '// The links, each to a section of the page. The one to the section being read gets `aria-current="true"`.',
        },
      },
      type: { name: 'function', required: true },
    },
    label: {
      table: {
        type: {
          summary: 'string',
          detail: '// Names the navigation. "On this page" when unset.',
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
    return html`<div style="display: flex; gap: 2rem;">
      <slab-table-of-contents label=${ifDefined(arguments_.label)}>
        <a href="#story-one">One</a>
        <a href="#story-two">Two</a>
        <a href="#story-two-a">Two A</a>
        <a href="#story-three">Three</a>
      </slab-table-of-contents>

      <div style="block-size: 20rem; flex: 1; overflow-y: auto;">
        <h2 id="story-one">One</h2>
        <p style="block-size: 30rem;">…</p>
        <h2 id="story-two">Two</h2>
        <p style="block-size: 30rem;">…</p>
        <h3 id="story-two-a">Two A</h3>
        <p style="block-size: 30rem;">…</p>
        <h2 id="story-three">Three</h2>
        <p>…</p>
      </div>
    </div>`;
  },
};

export default meta;

export const TableOfContents: StoryObj = {};
