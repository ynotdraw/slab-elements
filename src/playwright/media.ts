// A `blob:` URL of a WAV file of silence, for tests of `<audio>` and
// `<video>` elements. It's a function rather than a file, so a test can make
// one as long as it needs, and it's passed to `render()` as context, which
// runs it in the browser. So it can't reference anything outside itself.
//
// 8-bit mono at 8,000 samples a second, which every browser plays, and which
// keeps a minute of it to under half a megabyte.
export function silence(seconds: number): string {
  const sampleRate = 8000;
  const samples = Math.round(seconds * sampleRate);
  const buffer = new ArrayBuffer(44 + samples);
  const view = new DataView(buffer);

  const write = (offset: number, text: string) => {
    for (let index = 0; index < text.length; index++) {
      view.setUint8(offset + index, text.codePointAt(index) ?? 0);
    }
  };

  write(0, 'RIFF');
  view.setUint32(4, 36 + samples, true);
  write(8, 'WAVE');
  write(12, 'fmt ');
  view.setUint32(16, 16, true);
  // PCM, one channel.
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  // Bytes a second, and bytes a sample.
  view.setUint32(28, sampleRate, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  write(36, 'data');
  view.setUint32(40, samples, true);
  // Silence, in unsigned 8-bit samples, is the middle of their range.
  new Uint8Array(buffer, 44).fill(128);

  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
}
