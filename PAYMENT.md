# Live payment

Status: **pending** — no live payment has been submitted from this repository yet.

A live run requires a funded buyer (`PRIVATE_KEY`, USDG) and relayer (`RELAYER_KEY`, ETH) in `.env`. After `SEND=1 npm start`, this file records:

- service id and name
- amount and asset
- payer and relayer addresses
- transaction hash and block
- Blockscout URL
- `X-Stoa-Pay` header
- `verify` response (`paid: true`)

The transaction hash is the only 64-hex value allowed here; the pre-commit hook exempts this file for that reason.
