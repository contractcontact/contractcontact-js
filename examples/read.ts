// Prints the contact of a contract file: node examples/read.ts contract.wasm
import { readFile } from "node:fs/promises";
import { readContact } from "../src/index.ts";

const path = process.argv[2];
if (!path) {
  console.error("Usage: node examples/read.ts <contract.wasm>");
  process.exit(2);
}
const reading = readContact(await readFile(path));
switch (reading.status) {
  case "found":
    console.log(`Report security problems to ${reading.contact}`);
    break;
  case "expired":
    console.log(`${reading.contact} was valid until ${reading.expires}. It may no longer work.`);
    break;
  case "missing":
    console.log("The author of this contract did not leave a contact.");
    break;
  case "invalid":
    console.log(`The contact is badly written: ${reading.problem}`);
}
