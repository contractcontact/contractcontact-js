/**
 * Reads the security contact that a Stellar contract carries.
 *
 * The rules are in the draft: https://github.com/contractcontact/contractcontact/tree/main/standard
 * Everything returned here is a claim by the author of the contract. It proves
 * nothing about who they are.
 */

import { ContractError } from "./error.ts";
import { checkContact, checkHttps, isDate } from "./validate.ts";
import { metaEntries, metaSection } from "./wasm.ts";

export { describe } from "./describe.ts";

export type Reading =
  /** A valid contact is present. */
  | { status: "found"; contact: string; policy?: string; expires?: string }
  /** The author did not leave a contact. */
  | { status: "missing" }
  /** The contact is valid, but its last day has passed. */
  | { status: "expired"; contact: string; policy?: string; expires: string }
  /** The author made a mistake, or the file is damaged. */
  | { status: "invalid"; problem: string };

export interface Options {
  /** The day to compare the expiry with, as 2026-12-24. The default is today in UTC. */
  today?: string;
}

const CONTACT = "security_contact";
const POLICY = "security_policy";
const EXPIRES = "security_expires";
const MAX_LENGTH = 256;

/** Reads the contact from a contract file. It never throws for a bad file. */
export function readContact(wasm: Uint8Array, options: Options = {}): Reading {
  const today = options.today ?? new Date().toISOString().slice(0, 10);
  if (!isDate(today)) throw new TypeError("today must look like 2026-12-24");
  try {
    return read(wasm, today);
  } catch (error) {
    if (error instanceof ContractError) return { status: "invalid", problem: error.message };
    throw error;
  }
}

function read(wasm: Uint8Array, today: string): Reading {
  const entries = metaEntries(metaSection(wasm));

  // Two values for one key would let a contract show one contact to a person
  // and another to a tool, so neither is believed.
  const one = (key: string): string | undefined => {
    const values = entries.filter((entry) => entry.key === key);
    if (values.length > 1) throw new ContractError(`${key} appears more than once`);
    return values[0] && clean(key, values[0].value);
  };
  const contact = one(CONTACT);
  const policy = one(POLICY);
  const expires = one(EXPIRES);

  if (contact === undefined) {
    if (policy !== undefined || expires !== undefined) {
      throw new ContractError(`${CONTACT} is missing, but other security keys are present`);
    }
    return { status: "missing" };
  }
  if (!checkContact(contact)) throw new ContractError(`${CONTACT} must be a mailto: address or an https:// link`);
  if (policy !== undefined && !checkHttps(policy)) throw new ContractError(`${POLICY} must be an https:// link`);
  if (expires !== undefined && !isDate(expires)) {
    throw new ContractError(`${EXPIRES} must be a real date like 2027-12-31`);
  }

  const extra = policy === undefined ? {} : { policy };
  // Dates in this form sort like text. The last day still counts.
  if (expires !== undefined && expires < today) return { status: "expired", contact, ...extra, expires };
  return { status: "found", contact, ...extra, ...(expires === undefined ? {} : { expires }) };
}

/**
 * Accepts only plain, visible ASCII. Anything else could hide or reorder text
 * when a wallet shows it.
 */
function clean(key: string, value: Uint8Array): string {
  if (value.length > MAX_LENGTH) throw new ContractError(`${key} is longer than ${MAX_LENGTH} bytes`);
  if (!value.every((byte) => byte > 0x20 && byte < 0x7f)) {
    throw new ContractError(`${key} may contain only visible ASCII characters and no spaces`);
  }
  return String.fromCharCode(...value);
}
