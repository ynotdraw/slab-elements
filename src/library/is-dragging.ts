/**
 * Whether a drag is on: whether the pointer that started one still has
 * `element`'s capture. A second finger that lands during it is ignored, rather
 * than taking the drag over.
 *
 * The capture is asked for rather than whether the drag ended, since an
 * element that's removed mid-drag never hears "lostpointercapture".
 */
export default function (
  element: Element | undefined,
  pointerId: number | undefined,
): boolean {
  return Boolean(
    element && pointerId !== undefined && element.hasPointerCapture(pointerId),
  );
}
