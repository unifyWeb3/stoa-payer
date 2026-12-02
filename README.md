# stoa-payer

Minimal Node 18+ ESM payer for [Stoa agent services](https://stoadex.com/docs/agent-services) on Robinhood Chain (chainId 4663, `eip155:4663`). It buys the cheapest live service with USDG via EIP-3009 `TransferWithAuthorization`: the buyer only signs, and a separate relayer wallet (`RELAYER_KEY`) submits the transaction and pays gas.

No Stoa address or x402 field is hardcoded. The USDG address, `payTo`, amount, nonce, EIP-712 domain, and `X-Stoa-Pay` template all come from the live `/call` response. The RPC and explorer are the official Robinhood Chain endpoints.

## Flow

1. `GET /api/v1/services` and pick the cheapest active service.
2. `GET /api/v1/services/<id>/call` and read the `x402` block.
3. Sign `TransferWithAuthorization` with `PRIVATE_KEY`: `validAfter` 0, `validBefore` now + 600s, `value = maxAmountRequired`, nonce from Stoa.
4. With `SEND=1`, submit `USDG.transferWithAuthorization(...)` through the separate relayer wallet (`RELAYER_KEY`), wait for the receipt, and print the tx hash and Blockscout URL.
5. Call the service with `X-Stoa-Pay: stoa3009:<serviceId>:<paymentId>:<block>:<payer>`.
6. Check `GET /api/v1/services/verify?service=<id>&pay=<header>` and require `paid: true`.

## Requirements

- Node 18+
- A buyer wallet holding USDG on Robinhood Chain
- A **separate** relayer wallet holding ETH on Robinhood Chain for gas, configured with `RELAYER_KEY`

The buyer and relayer are distinct wallets: the buyer needs no ETH, and the relayer needs no USDG.

## Setup

```sh
npm install
cp .env.example .env
# edit .env: PRIVATE_KEY (buyer), RELAYER_KEY (separate relayer)
```

`.env` is gitignored. Never commit keys.

## Run

Dry run (default) signs the authorization and stops:

```sh
npm start
# or: node src/pay.mjs
```

Live run submits the on-chain payment, calls the service, and verifies it:

```sh
SEND=1 npm start
# or: SEND=1 node src/pay.mjs
```

`SEND=1` spends real USDG and ETH. Payments are irreversible.

### Example service token

The live service at the time of writing is Stoa's example trade brief, whose endpoint takes a `token` query parameter. The script probes the endpoint and, if it asks for a token, passes the USDG `asset` from the x402 block. To analyze another Robinhood Chain token:

```sh
TOKEN=0x... SEND=1 npm start
```

## Output

The live run prints the payment tx hash and its Blockscout URL:

```text
https://robinhoodchain.blockscout.com/tx/<hash>
```

The real live-run transaction is recorded in [`PAYMENT.md`](PAYMENT.md). The paid service's response is in [`RESULT.md`](RESULT.md).

## Security

- Keys are read only from `.env` or the environment and are never printed.
- `.githooks/pre-commit` rejects staged `0x` + 64-hex values (possible private keys), except `PAYMENT.md`, which is allowed to carry the public tx hash. Enable it once:

```sh
git config core.hooksPath .githooks
```

## Files

- `src/pay.mjs` — the payer (under 200 lines)
- `.env.example` — required variables
- `PAYMENT.md` — live payment record
- `RESULT.md` — service response from the paid call
- `.githooks/pre-commit` — secret grep
