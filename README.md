# contractcontact-js

**Lets a JavaScript or TypeScript app show who to contact about a Stellar contract.**

[![CI](https://github.com/contractcontact/contractcontact-js/actions/workflows/ci.yml/badge.svg)](https://github.com/contractcontact/contractcontact-js/actions/workflows/ci.yml) [![Malware check](https://github.com/contractcontact/contractcontact-js/actions/workflows/malware.yml/badge.svg)](https://github.com/contractcontact/contractcontact-js/actions/workflows/malware.yml) ![Status](https://img.shields.io/badge/status-early%20version-yellow.svg) [![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

> **Status:** the reader works and gives the same answer as the Rust reader on all 24 shared test files. It is not on npm yet, because the format is still a draft. The main project is [contractcontact/contractcontact](https://github.com/contractcontact/contractcontact).

## Why this exists

[contractcontact](https://github.com/contractcontact/contractcontact) proposes a shared way for a contract to carry a security contact. Most wallets and explorers are written in JavaScript or TypeScript. If reading the contact takes one line, they are more likely to show it.

## Try it

You need [Node.js](https://nodejs.org) 22.18 or newer.

```bash
git clone https://github.com/contractcontact/contractcontact-js
cd contractcontact-js
npm ci
npm run sample
```

```text
Report security problems to mailto:security@example.org
```

## Use it in code

```ts
import { readContact } from "contractcontact-js";

const reading = readContact(wasmBytes); // a Uint8Array

if (reading.status === "found") {
  showText(reading.contact); // "mailto:security@example.org"
}
```

`readContact` never throws for a bad file. TypeScript knows which fields each status has, so you cannot use a contact that is not there. When you show a contact, show it as text and let the user decide to open it.

| Status | Meaning |
|---|---|
| found | A valid contact is present, with a policy link and a last day if the author gave them |
| missing | The contract has no contact |
| expired | A contact is present, but its date has passed |
| invalid | The contact is badly written or the file is damaged. `problem` says why |

## How it fits together

```mermaid
flowchart LR
    A[Contract file] --> B[Find the<br/>contractmetav0 section]
    B --> C[Decode the notes]
    C --> D[Check against the draft]
    D --> E[found, missing,<br/>expired or invalid]
    E --> F[Wallet or explorer]
```

## Decisions and why

- **The library does not fetch anything.** The app passes in the contract file, so it keeps control of the network and tests stay simple.
- **Four results instead of an error or nothing.** "Missing" and "badly written" need different messages to the user.
- **Shared test files.** The Rust reader and this one must give the same answer for the same file, so both use the examples from the main repository.
- **Notes are untrusted text.** Anybody can put anything in a contract. The library accepts only expected kinds of link, so that an app cannot be tricked into opening a harmful one.

## What works and what does not

| Works | Not yet |
|---|---|
| All four results | Fetching a contract from the network. The app does that |
| The same answers as the Rust reader on 24 files | A package on npm |
| Damaged files: every single byte of a good file was changed, and nothing crashed | An automatic test in a real browser |
| Refusing `javascript:` links, links with a user name, and hidden characters | An example inside a wallet or explorer |

## Project structure

```text
src/index.ts      the public function and its types
src/wasm.ts       finds and decodes the notes in a contract file
src/validate.ts   checks links, addresses and dates
src/error.ts      the error for a bad contract
examples/read.ts  a small command line example
test/shared/      copied from the main repository; GitHub checks that both are equal
```

There are no runtime dependencies. TypeScript and the Node.js types are used only for development.

## Tests

```bash
npm run check
npm test
```

Every file in `test/shared/` must give the same answer as in the Rust reader. GitHub also checks that those files equal the ones in the main repository.

## Roadmap

| Stage | Work |
|---|---|
| 1 (done) | Read a contact from a saved file |
| 2 (done) | Match the Rust reader on all shared files |
| 3 | Publish to npm once the draft is stable |
| 4 | Example for a wallet or explorer |

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) first. In short: pick an open issue, say you are taking it, keep the pull request to that one issue, and include a test.

We plan to apply to the [Stellar Wave on Drips](https://www.drips.network/wave/stellar), where contributors earn points for finished issues. **This repository is not listed there yet.** Until it is, contributions are welcome but earn no Drips points.

## Security

Please do not open a public issue about a security problem. [SECURITY.md](SECURITY.md) explains what to do.

## Related projects

This is one of six open-source projects that help people check whether the Stellar software they depend on is safe. Each one works alone.

| Project | Problem it looks at |
|---|---|
| [impostorwatch](https://github.com/impostorwatch/impostorwatch) | Fake packages that imitate official ones |
| [auditmatch](https://github.com/auditmatch/auditmatch) | Audited code that changed after the audit |
| [domainwarden](https://github.com/domainwarden/domainwarden) | Project websites taken over by attackers |
| [forkready](https://github.com/forkready/forkready) | Apps that break when the network upgrades |
| [ledgersentry](https://github.com/ledgersentry/ledgersentry) | Ledger data that no longer adds up |

## License

[Apache License 2.0](LICENSE)
