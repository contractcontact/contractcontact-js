// These checks must accept exactly what the Rust reader accepts. The shared
// files in test/shared prove it.

const HOST = /^(?!-)[a-z0-9-]+(?<!-)(\.(?!-)[a-z0-9-]+(?<!-))+$/i;

export function checkHttps(value: string): boolean {
  if (!value.startsWith("https://")) return false;
  const host = value.slice("https://".length).split(/[/?#]/, 1)[0] ?? "";
  // A plain host with a dot. This refuses user@host and ports, which can make a
  // link look as if it goes somewhere else.
  return HOST.test(host);
}

export function checkContact(value: string): boolean {
  if (!value.startsWith("mailto:")) return checkHttps(value);
  const address = value.slice("mailto:".length);
  const at = address.indexOf("@");
  return at > 0 && !/[?&,%]/.test(address.slice(0, at)) && HOST.test(address.slice(at + 1));
}

/** A day that exists, written as 2027-12-31. */
export function isDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  // Date.parse turns 30 February into 2 March, so compare with the original.
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}
