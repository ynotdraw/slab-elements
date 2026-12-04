// Safari, and every browser on iOS, which are all WebKit. On macOS,
// Chromium's user agent says "AppleWebKit" too, but also "Chrome/".
//
// For where WebKit doesn't pass something on to VoiceOver that other browsers
// do, and Slab announces it itself instead, as React Aria does on Apple
// devices. Detected rather than announced everywhere, so other browsers'
// screenreaders don't hear it twice.
export default function isWebKit(): boolean {
  const { userAgent } = navigator;
  return userAgent.includes('AppleWebKit') && !userAgent.includes('Chrome/');
}
