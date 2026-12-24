// Colors as hue, saturation, brightness and alpha, which is how Color Picker,
// Color Area, Color Slider, Color Wheel and Color Swatch Picker keep them, and
// as the hex codes that are their values.

// Hue in degrees, from 0 to 360. Saturation, brightness and alpha as
// percentages, from 0 to 100. Brightness is HSV's value, named so it isn't
// mistaken for a control's `value`.
export interface Color {
  alpha: number;
  brightness: number;
  hue: number;
  saturation: number;
}

export const black: Color = {
  alpha: 100,
  brightness: 0,
  hue: 0,
  saturation: 0,
};

// The most each channel goes to.
export const maximums: Record<keyof Color, number> = {
  alpha: 100,
  brightness: 100,
  hue: 360,
  saturation: 100,
};

export function clamp(value: number, low: number, high: number) {
  return Math.min(Math.max(value, low), high);
}

// "#rgb", "#rgba", "#rrggbb" and "#rrggbbaa", in either case, as the hue,
// saturation and brightness they are. Nothing isn't a color either, as when a
// framework sets `undefined` or an attribute's removed.
export function parse(value: string | null | undefined): Color | undefined {
  const digits = /^#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i
    .exec(value?.trim() ?? '')
    ?.at(1);

  if (!digits) {
    return;
  }

  // Doubled when short, and opaque when without alpha.
  const long = (
    digits.length <= 4 ? digits.replaceAll(/./g, '$&$&') : digits
  ).padEnd(8, 'f');

  const [red, green, blue, alpha] = [0, 2, 4, 6].map((index) => {
    return Number.parseInt(long.slice(index, index + 2), 16);
  }) as [number, number, number, number];

  const max = Math.max(red, green, blue);
  const delta = max - Math.min(red, green, blue);

  const hue =
    delta === 0
      ? 0
      : max === red
        ? ((green - blue) / delta + 6) % 6
        : max === green
          ? (blue - red) / delta + 2
          : (red - green) / delta + 4;

  return {
    alpha: (alpha / 255) * 100,
    brightness: (max / 255) * 100,
    hue: hue * 60,
    saturation: max === 0 ? 0 : (delta / max) * 100,
  };
}

// A color as "#rrggbb", or as "#rrggbbaa" when `hasAlpha` and it isn't
// opaque.
export function toHex(color: Color, hasAlpha: boolean) {
  const saturation = color.saturation / 100;
  const brightness = color.brightness / 100;

  const channel = (n: number) => {
    const k = (n + color.hue / 60) % 6;

    return (
      brightness - brightness * saturation * Math.max(0, Math.min(k, 4 - k, 1))
    );
  };

  const alpha = Math.round((color.alpha / 100) * 255);

  const bytes = [channel(5), channel(3), channel(1)].map((value) => {
    return Math.round(value * 255);
  });

  if (hasAlpha && alpha < 255) {
    bytes.push(alpha);
  }

  return `#${bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('')}`;
}

// A color from a string, keeping `current`'s hue for a gray, which has none,
// and its saturation as well for black, which has neither. So dragging to
// black and back, or setting a gray and then a saturation, picks up where it
// was.
export function colorOf(
  value: string | null | undefined,
  current: Color,
): Color | undefined {
  const color = parse(value);

  if (!color) {
    return;
  }

  return {
    ...color,
    hue: color.saturation === 0 ? current.hue : color.hue,
    saturation: color.brightness === 0 ? current.saturation : color.saturation,
  };
}

// The color with each of `changes` kept in its channel's range.
export function withChanges(color: Color, changes: Partial<Color>): Color {
  return {
    ...color,
    ...Object.fromEntries(
      Object.entries(changes).map(([key, value]) => {
        return [key, clamp(value, 0, maximums[key as keyof Color])];
      }),
    ),
  };
}
