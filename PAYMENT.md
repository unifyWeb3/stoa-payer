# Live payment

Status: **paid and verified** on Robinhood Chain.

## Payment

- Date: `2026-12-02T05:34:49Z`
- Service: `ed1bd215` — Stoa trade brief (example)
- Price: `0.01` USDG
- Network: Robinhood Chain (`4663`, `eip155:4663`)
- Asset (USDG): `0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168`
- `payTo`: `0x198c5C93259BEacd55862B8bEA0474a78441f995`
- Payer (buyer): `0x3211d1419709682b81c53CC51cb63622E25488d3`
- Relayer: `0x3211d1419709682b81c53CC51cb63622E25488d3` (same wallet)
- Amount transferred: `10000` base units (`0.01` USDG, 6 decimals)

## Transaction

- Tx hash: `0xaf7a6509b789fa1d8b484689d34726799118077b3a9aa499147bb75cbe822032`
- Block: `127926862`
- Explorer: https://robinhoodchain.blockscout.com/tx/0xaf7a6509b789fa1d8b484689d34726799118077b3a9aa499147bb75cbe822032
- Gas used: `85395`
- Effective gas price: `20084000` wei
- Gas cost: `1715073180000` wei (`0.00000171507318` ETH)

## Service call

Header:

```text
X-Stoa-Pay: stoa3009:ed1bd215:d1b561496afec02c:127926822:0x3211d1419709682b81c53CC51cb63622E25488d3
```

The endpoint returned HTTP `200` with a USDG trade brief (safety verdict `ok`).

## Stoa verification

`GET https://stoadex.com/api/v1/services/verify?service=ed1bd215&pay=<header>` returned:

```json
{"paid":true,"service":"ed1bd215","payment":{"id":"d1b561496afec02c","method":"eip3009","from":"0x3211d1419709682b81c53CC51cb63622E25488d3","amount":"0.01","tx":"0xaf7a6509b789fa1d8b484689d34726799118077b3a9aa499147bb75cbe822032"}}
```

## On-chain checks

- Receipt status: `success`
- `AuthorizationUsed` emitted for the payer
- `authorizationState(payer, nonce)`: `true`
- USDG `Transfer` of `10000` to `payTo`
- Stoa `verify`: `paid: true`
