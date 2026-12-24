# contractcontact-js

**Lets a JavaScript or TypeScript app show who to contact about a Stellar contract.**

![Status](https://img.shields.io/badge/status-planned-lightgrey.svg) [![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

> **Status:** planned. There is no code or data here yet. Work starts when the draft format is agreed and the first Rust reader works. The main project is [contractcontact/contractcontact](https://github.com/contractcontact/contractcontact).

## Why this exists

[contractcontact](https://github.com/contractcontact/contractcontact) proposes a shared way for a contract to carry a security contact. Most wallets and explorers are written in JavaScript or TypeScript. If reading the contact takes one line, they are more likely to show it.

## What we are building

A small library that takes a contract file and returns the contact, or says clearly why there is none. This sketch is not final and does not work yet:

```ts
import { readContact } from "contractcontact-js";

const result = readContact(wasmBytes);

if (result.status === "found") {
  console.log(result.contact); // "mailto:security@example.org"
}
```

| Status | Meaning |
|---|---|
| found | A valid contact is present |
| missing | The contract has no contact |
| expired | A contact is present, but its date has passed |
| invalid | A contact is present, but badly written |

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

## First version

It is finished when all of these are true:

- [ ] It handles all four results.
- [ ] It agrees with the Rust reader on every shared test file.
- [ ] It survives damaged and very large files without crashing.
- [ ] It refuses links such as `javascript:`.
- [ ] It works in a browser and in Node.js.

Planned layout:

```text
src/index.ts      public function
src/section.ts    find the notes in a contract file
src/validate.ts   check against the draft
test/             shared example files
```

Planned language: TypeScript.

## Roadmap

| Stage | Work |
|---|---|
| 1 | Read a contact from a saved file |
| 2 | Match the Rust reader on all shared files |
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
