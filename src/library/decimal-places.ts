/**
 * How many decimal places a number has, including one small enough to be
 * written with an exponent, as 1e-7 is.
 */
export default function (value: number): number {
  const [number = '', exponent = '0'] = String(value).split('e', 2);
  const [, fraction = ''] = number.split('.', 2);

  return Math.max(fraction.length - Number(exponent), 0);
}
