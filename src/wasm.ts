import { ContractError } from "./error.ts";

const SECTION = "contractmetav0";
const HEADER = [0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00];

export interface Entry {
  key: string;
  value: Uint8Array;
}

/** Reads bytes in order and refuses to go past the end. */
class Reader {
  readonly #bytes: Uint8Array;
  #at = 0;
  readonly #name: string;

  constructor(bytes: Uint8Array, name: string) {
    this.#bytes = bytes;
    this.#name = name;
  }

  get done(): boolean {
    return this.#at >= this.#bytes.length;
  }

  take(length: number): Uint8Array {
    if (length > this.#bytes.length - this.#at) throw new ContractError(`${this.#name} ends too early`);
    this.#at += length;
    return this.#bytes.subarray(this.#at - length, this.#at);
  }

  rest(): Uint8Array {
    return this.take(this.#bytes.length - this.#at);
  }

  /** Wasm's variable-length number, at most 32 bits. */
  leb128(): number {
    let value = 0;
    for (let i = 0; i < 5; i++) {
      const byte = this.take(1)[0]!;
      // Multiplying keeps the number positive. A shift would not.
      value += (byte & 0x7f) * 2 ** (7 * i);
      if ((byte & 0x80) === 0) {
        if (value > 0xffffffff) break;
        return value;
      }
    }
    throw new ContractError(`${this.#name} has a broken length`);
  }

  uint32(): number {
    const b = this.take(4);
    return new DataView(b.buffer, b.byteOffset, 4).getUint32(0);
  }

  /** An XDR string: its length, its bytes, and zeros up to a multiple of four. */
  string(): Uint8Array {
    const length = this.uint32();
    const value = this.take(length);
    this.take((4 - (length % 4)) % 4);
    return value;
  }
}

/** Joins the content of all sections that hold notes, as SEP-46 describes. */
export function metaSection(wasm: Uint8Array): Uint8Array {
  if (wasm.length < HEADER.length || !HEADER.every((byte, i) => wasm[i] === byte)) {
    throw new ContractError("this is not a contract file (no Wasm header)");
  }
  const file = new Reader(wasm.subarray(HEADER.length), "the contract file");
  const parts: Uint8Array[] = [];
  while (!file.done) {
    const id = file.take(1)[0];
    const section = new Reader(file.take(file.leb128()), "the contract file");
    if (id === 0 && latin1(section.take(section.leb128())) === SECTION) parts.push(section.rest());
  }
  const joined = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    joined.set(part, at);
    at += part.length;
  }
  return joined;
}

/** Reads the notes. Each is an SCMetaEntry: the number 0, a key and a value. */
export function metaEntries(section: Uint8Array): Entry[] {
  const notes = new Reader(section, "the list of notes in the contract");
  const out: Entry[] = [];
  while (!notes.done) {
    const kind = notes.uint32();
    if (kind !== 0) throw new ContractError(`the contract has a note of an unknown kind (${kind})`);
    out.push({ key: latin1(notes.string()), value: notes.string() });
  }
  return out;
}

/** Turns bytes into text one by one, so that no two different keys look equal. */
function latin1(bytes: Uint8Array): string {
  let out = "";
  for (const byte of bytes) out += String.fromCharCode(byte);
  return out;
}
