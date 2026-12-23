import './media-controls.js';
import { html, nothing } from 'lit';
import type { Meta, StoryObj } from '@storybook/web-components';
import { silence } from './playwright/media.js';

const meta: Meta = {
  title: 'Media Controls',
  decorators: [
    (story) =>
      html`<script type="ignore">
          import 'slab-elements/media-controls.js';
        </script>

        ${story()}`,
  ],
  args: {
    'captions-label': '',
    'exit-fullscreen-label': '',
    'fullscreen-label': '',
    label: '',
    'mute-label': '',
    'pause-label': '',
    'play-label': '',
    'seek-label': '',
    'unmute-label': '',
    version: '',
    'volume-label': '',
  },
  argTypes: {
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
    return html`<slab-media-controls
      captions-label=${arguments_['captions-label'] || nothing}
      exit-fullscreen-label=${arguments_['exit-fullscreen-label'] || nothing}
      fullscreen-label=${arguments_['fullscreen-label'] || nothing}
      label=${arguments_.label || nothing}
      mute-label=${arguments_['mute-label'] || nothing}
      pause-label=${arguments_['pause-label'] || nothing}
      play-label=${arguments_['play-label'] || nothing}
      seek-label=${arguments_['seek-label'] || nothing}
      unmute-label=${arguments_['unmute-label'] || nothing}
      volume-label=${arguments_['volume-label'] || nothing}
      style="inline-size: 30rem"
    >
      <!-- A minute of silence, with a captions track. -->
      <video
        controls
        src=${silence(60)}
        style="background: black; display: block; inline-size: 100%"
        @loadedmetadata=${(event: Event) => {
          const video = event.target as HTMLVideoElement;

          if (video.textTracks.length === 0) {
            video.addTextTrack('captions', 'English', 'en');
          }
        }}
      ></video>
    </slab-media-controls>`;
    /* eslint-enable @typescript-eslint/prefer-nullish-coalescing */
  },
};

export default meta;

export const MediaControls: StoryObj = {};
