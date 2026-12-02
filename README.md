# Stoa Payer

**A gasless buyer for Stoa agent services: USDG on Robinhood Chain, signed by the buyer and submitted by a separate relayer.**

[Live payment](PAYMENT.md) · [Paid service response](RESULT.md) · Node.js 18+ · viem

[Stoa](https://stoadex.com/docs/agent-services) exposes paid agent services over HTTP. This repository is a small, auditable payer that discovers the cheapest live service, reads its payment terms, signs a USDG `TransferWithAuthorization` (EIP-3009), and has a separate relayer submit the transaction. The buyer needs USDG but no ETH; the relayer needs ETH but no USDG.

The implementation is one file, [`src/pay.mjs`](src/pay.mjs), with `viem` and `dotenv` as the only dependencies.

## Why this exists

Paying for an API from an agent wallet usually means holding gas in the same wallet as the asset, and coupling payment execution to the buyer's key. EIP-3009 separates the two. The buyer signs an off-chain authorization for an exact amount and recipient; anyone can submit it on-chain, and the buyer's ETH balance never moves.

That makes the payment path useful for agent wallets that custody USDG but are not funded for gas, while keeping signing and broadcasting in separate keys.

## How it works

1. `GET /api/v1/services` and select the cheapest active service.
2. `GET /api/v1/services/<id>/call` and read the `x402` block: asset, `payTo`, amount, nonce, EIP-712 domain, and the `X-Stoa-Pay` header template.
3. Validate the terms before signing: network `eip155:4663`, chain ID `4663`, `verifyingContract == asset`, `payTo == message.to`, and the expected header prefix.
4. Sign `TransferWithAuthorization` with the buyer key. The authorization is valid for 10 minutes and binds the exact asset, amount, recipient, and nonce.
5. With `SEND=1`, submit `USDG.transferWithAuthorization(...)` from the separate relayer, wait for a successful receipt, and print the transaction hash and explorer URL.
6. Call the service with `X-Stoa-Pay: stoa3009:<serviceId>:<paymentId>:<block>:<payer>`.
7. Require HTTP `2xx` from the service and `paid: true` from Stoa's verify endpoint.

No service ID, asset address, `payTo`, amount, nonce, EIP-712 domain, or header template is hardcoded. The live `/call` response is the source of truth, and the script refuses to sign if those checks fail.

## Quick start

### Requirements

- Node.js 18 or newer
- A buyer wallet holding USDG on Robinhood Chain
- A **separate** relayer wallet holding ETH on Robinhood Chain for gas

### Install

```sh
git clone https://github.com/unifyWeb3/stoa-payer.git
cd stoa-payer
npm install
cp .env.example .env
# edit .env: PRIVATE_KEY (buyer) and RELAYER_KEY (relayer)
```

`.env` is gitignored. Never commit keys.

### Dry run

The default path discovers the service, reads the terms, and signs the authorization without submitting anything:

```sh
npm start
```

### Live payment

```sh
SEND=1 npm start
# or: npm run send
```

This spends real USDG and ETH. Before submitting, the script checks that the buyer's USDG covers the amount and that the relayer holds ETH. Payments are irreversible.

### Configuration

| Variable | Required | Description |
| --- | --- | --- |
| `PRIVATE_KEY` | Yes | Buyer key. Signs the EIP-3009 authorization; never broadcasts. |
| `RELAYER_KEY` | Live runs | Relayer key. Submits the transaction and pays gas. |
| `SEND` | No | `1` submits on-chain. Anything else is a dry run. |
| `TOKEN` | No | Token passed to the example trade brief. Defaults to the USDG asset from `/call`. |
| `STOA_URL` | No | Stoa base URL. Defaults to `https://stoadex.com`. |
| `RPC_URL` | No | Robinhood Chain RPC. Defaults to `https://rpc.mainnet.chain.robinhood.com`. |

## Live payment evidence

A real payment was made on 2 December 2026 to Stoa's example trade brief.

| Field | Value |
| --- | --- |
| Service | `ed1bd215` — Stoa trade brief (example) |
| Amount | `0.01` USDG |
| Network | Robinhood Chain (`4663`, `eip155:4663`) |
| Buyer | `0x3211d1419709682b81c53CC51cb63622E25488d3` |
| Relayer | `0x00EbccFf284aa8324ac3AC5fc96dC53a049B19DB` |
| Service call | HTTP `200` |
| Stoa verify | `paid: true` |

The buyer's ETH balance was unchanged. The transaction sender was the relayer, the USDG `Transfer.from` was the buyer, and the relayer paid exactly the gas cost.

The full transaction hash, gas figures, decoded logs, and balance checks are in [`PAYMENT.md`](PAYMENT.md). The verbatim service response is in [`RESULT.md`](RESULT.md).

## Project layout

```text
src/pay.mjs        Discovery, validation, signing, relay, call, and verification
.env.example       Required and optional environment variables
PAYMENT.md         Live payment record and on-chain checks
RESULT.md          Verbatim response from the paid service call
.githooks/         Pre-commit secret scan
package.json       Scripts and dependencies
```

## Security model

- Keys are read only from `.env` or the environment and are never printed.
- The buyer and relayer are separate keys. The payer script hands the relayer only the exact authorization the buyer signed.
- The authorization is bounded by asset, amount, recipient, a 10-minute validity window, and a single-use nonce.
- `SEND` defaults to off. No transaction is submitted unless `SEND=1`.
- Success requires a successful receipt, an HTTP `2xx` service response, and `paid: true` from Stoa.
- `.githooks/pre-commit` rejects staged 64-hex values outside `PAYMENT.md`. Enable it once with `git config core.hooksPath .githooks`, or run `npm run check:secrets` against staged changes.

## Limitations

- Targets Robinhood Chain (`4663`) and USDG EIP-3009; other networks are rejected.
- Pays the cheapest active service once per run. It is not a general-purpose x402 client or marketplace UI.
- The relayer must be online and funded with ETH. There is no retry queue, gas management, or refund path.
- The example trade brief asks for a `token` query parameter; the script probes for that behavior and can be overridden with `TOKEN`.
