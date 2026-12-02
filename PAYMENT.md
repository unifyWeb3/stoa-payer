# Live payment

Status: **paid and verified** on Robinhood Chain.

## Payment

- Date: `2026-12-02T06:14:42Z`
- Service: `ed1bd215` — Stoa trade brief (example)
- Price: `0.01` USDG
- Network: Robinhood Chain (`4663`, `eip155:4663`)
- Asset (USDG): `0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168`
- `payTo`: `0x198c5C93259BEacd55862B8bEA0474a78441f995`
- Payer (buyer): `0x3211d1419709682b81c53CC51cb63622E25488d3`
- Relayer: `0x00EbccFf284aa8324ac3AC5fc96dC53a049B19DB`
- Amount transferred: `10000` base units (`0.01` USDG, 6 decimals)

Buyer wallet held USDG only and paid no gas; a separate relayer submitted the authorization.

## Transaction

- Tx hash: `0x3f68725f5ac4bb314ea6a5757a1eaad8369532f4f15284661b69e4513eede5fe`
- Block: `127948155`
- Explorer: https://robinhoodchain.blockscout.com/tx/0x3f68725f5ac4bb314ea6a5757a1eaad8369532f4f15284661b69e4513eede5fe
- Gas used: `85395`
- Effective gas price: `20028000` wei
- Gas paid by relayer: `1710291060000` wei (`0.00000171029106` ETH)

## Service call

Header:

```text
X-Stoa-Pay: stoa3009:ed1bd215:9222c98a79903c7d:127948091:0x3211d1419709682b81c53CC51cb63622E25488d3
```

The endpoint returned HTTP `200` with a USDG trade brief (safety verdict `ok`).

## Stoa verification

`GET https://stoadex.com/api/v1/services/verify?service=ed1bd215&pay=<header>` returned:

```json
{"paid":true,"service":"ed1bd215","payment":{"id":"9222c98a79903c7d","method":"eip3009","from":"0x3211d1419709682b81c53CC51cb63622E25488d3","amount":"0.01","tx":"0x3f68725f5ac4bb314ea6a5757a1eaad8369532f4f15284661b69e4513eede5fe"}}
```

## Blockscout confirmation

- Transaction sender (`from`): relayer `0x00EbccFf284aa8324ac3AC5fc96dC53a049B19DB`
- Decoded `transferWithAuthorization` `arg0` (from): payer `0x3211d1419709682b81c53CC51cb63622E25488d3`
- `AuthorizationUsed.authorizer`: payer
- USDG `Transfer.from` / `Transfer.to`: payer / `payTo`
- USDG `Transfer.value`: `10000`

## On-chain checks

- Receipt status: `success`
- Buyer ETH balance unchanged at `84996167220040` wei
- Relayer ETH balance decreased by exactly `1710291060000` wei (the gas cost)
- Stoa `verify`: `paid: true`
