// Prints the contact of a contract file: node examples/read.ts contract.wasm
import { readFile } from "node:fs/promises";
import { describe, readContact } from "../src/index.ts";

const path = process.argv[2];
if (!path) {
  console.error("Usage: node examples/read.ts <contract.wasm>");
  process.exit(2);
}
const reading = readContact(await readFile(path));
console.log(describe(reading));
