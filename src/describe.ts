import type { Reading } from "./index.ts";

function assertNever(value: never): never {
  throw new Error(`Unexpected reading status: ${String((value as { status?: unknown }).status)}`);
}

/** Returns one plain English sentence describing a reading. */
export function describe(reading: Reading): string {
  switch (reading.status) {
    case "found":
      return `The author of this contract wrote to report security problems to ${reading.contact}.`;
    case "expired":
      return `The author wrote ${reading.contact}, which was valid until ${reading.expires} and may no longer work.`;
    case "missing":
      return "The author of this contract did not leave a contact.";
    case "invalid":
      return `The contact is badly written: ${reading.problem}.`;
    default:
      return assertNever(reading);
  }
}
