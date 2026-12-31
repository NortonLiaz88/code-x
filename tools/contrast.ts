// The contrast between two colours, as WCAG 2 works it out. Used by the
// accessibility tests; nothing in the app needs it.

type Rgba = [red: number, green: number, blue: number, alpha: number];

/** "#1c262b", "#121320bb", "rgb(…)", "rgba(…)", "white" or "transparent". */
export const parseColor = (color: string): Rgba => {
  const text = color.trim().toLowerCase();
  if (text === 'transparent') {
    return [0, 0, 0, 0];
  }
  const hex = {white: '#ffffff', black: '#000000'}[text] ?? text;
  const long = /^#[0-9a-f]{3}$/.test(hex)
    ? hex.replace(/[0-9a-f]/g, digit => digit + digit)
    : hex;
  if (/^#([0-9a-f]{6}|[0-9a-f]{8})$/.test(long)) {
    const part = (at: number) => parseInt(long.slice(at, at + 2), 16);
    return [part(1), part(3), part(5), long.length === 9 ? part(7) / 255 : 1];
  }
  const parts = text
    .match(/^rgba?\(([^)]+)\)$/)?.[1]
    ?.split(',')
    .map(Number);
  if (parts && parts.length >= 3 && parts.every(part => !Number.isNaN(part))) {
    return [parts[0]!, parts[1]!, parts[2]!, parts[3] ?? 1];
  }
  throw new Error(`Not a colour this test knows: ${color}`);
};

/** The colour people see where these lie one over another, the top one first. */
export const onTop = (layers: string[]): string => {
  const seen = layers
    .map(parseColor)
    .reduceRight<number[]>(
      (under, [red, green, blue, alpha]) =>
        [red, green, blue].map(
          (channel, index) => channel * alpha + under[index]! * (1 - alpha),
        ),
      [255, 255, 255],
    );
  return `#${seen
    .map(channel => Math.round(channel).toString(16).padStart(2, '0'))
    .join('')}`;
};

const luminance = (color: string) => {
  const [red, green, blue] = parseColor(color)
    .slice(0, 3)
    .map(channel => channel / 255)
    .map(channel =>
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    ) as [number, number, number];
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

/** From 1 (the same colour) to 21 (black on white). */
export const contrast = (one: string, other: string): number => {
  const [light, dark] = [luminance(one), luminance(other)].sort(
    (a, b) => b - a,
  ) as [number, number];
  return (light + 0.05) / (dark + 0.05);
};
