// Serves the VoiceOver checks' page, `index.html`, at http://localhost:6010/.
// `vite` serves it from source, for writing a script. `vite build` and
// `vite preview` serve it built, as the nightly workflow does, so Safari
// doesn't wait on Vite to transform each module as a page loads.
export default {
  build: {
    emptyOutDir: true,
    outDir: '../dist/voiceover',
  },
  preview: {
    port: 6010,
    strictPort: true,
  },
  // The examples' images and video.
  publicDir: '../site/public',
  root: import.meta.dirname,
  server: {
    port: 6010,
    strictPort: true,
  },
};
