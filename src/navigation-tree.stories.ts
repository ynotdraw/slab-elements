import './navigation-tree.js';
import './navigation-tree.item.js';
import { html } from 'lit';
import { withActions } from 'storybook/actions/decorator';
import type { Meta, StoryObj } from '@storybook/web-components';

const meta: Meta = {
  title: 'Navigation Tree',
  decorators: [
    withActions,
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/navigation-tree.js';
          import 'slab-elements/navigation-tree.item.js';
        </script>

        ${story()}`,
  ],
  parameters: {
    actions: {
      handles: ['toggle slab-navigation-tree-item'],
    },
    docs: {
      story: {
        autoplay: true,
      },
    },
  },
  args: {
    label: 'Docs',
    'slot="default"': '',
    version: '',
  },
  argTypes: {
    label: {
      table: {
        type: { summary: 'string', detail: '// Names the navigation.' },
      },
      type: { name: 'string', required: true },
    },
    'slot="default"': {
      control: false,
      table: {
        type: {
          summary: 'NavigationTreeItem',
          detail:
            '// Navigation Tree Items, each in an `<li>` of its own. Each is a link, with a button that shows and hides the items nested in it.',
        },
      },
      type: { name: 'function', required: true },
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
    return html`<slab-navigation-tree label=${arguments_.label}>
      <slab-navigation-tree-item href="#"
        >Introduction</slab-navigation-tree-item
      >

      <slab-navigation-tree-item href="#">
        Components
        <slab-navigation-tree-item href="#">Button</slab-navigation-tree-item>
        <slab-navigation-tree-item href="#" current
          >Dialog</slab-navigation-tree-item
        >
      </slab-navigation-tree-item>

      <slab-navigation-tree-item>
        Guides
        <slab-navigation-tree-item href="#">Forms</slab-navigation-tree-item>
        <slab-navigation-tree-item href="#">Theming</slab-navigation-tree-item>
      </slab-navigation-tree-item>
    </slab-navigation-tree>`;
  },
};

export default meta;

export const NavigationTree: StoryObj = {};
