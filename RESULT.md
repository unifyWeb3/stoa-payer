# Service result

Paid call to the Stoa trade brief (example), service `ed1bd215`, price `0.01 USDG` on Robinhood Chain.
Payment details, including the transaction hash and gas, are in [`PAYMENT.md`](PAYMENT.md).

## Command

```sh
SEND=1 npm start
```

The script submitted the USDG authorization through the separate relayer, then called the service with:

```text
X-Stoa-Pay: stoa3009:ed1bd215:9222c98a79903c7d:127948091:0x3211d1419709682b81c53CC51cb63622E25488d3
```

## Service response

HTTP `200`. Verbatim response body, pretty-printed:

```json
{
  "token": "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168",
  "safety": {
    "chain": "robinhood",
    "token": "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168",
    "symbol": "USDG",
    "test": {
      "amountIn": "1000000000000000",
      "gas": "ETH",
      "buyOk": true,
      "sellOk": true,
      "buyTaxPct": 0,
      "sellTaxPct": 0,
      "roundTripPct": -0.05,
      "why": null
    },
    "creatorPct": null,
    "top10Pct": null,
    "verdict": "ok",
    "notes": [],
    "checkedAt": 1796192087,
    "privateSwap": {
      "app": "Gloam",
      "url": "https://www.gloam.trade/app/vault?tab=swap#from=ETH&to=USDG&amount=0.05&chain=robinhood&p=GGBxoioRYIoYBbJ0MzrR",
      "note": "Gloam is a separate app that swaps from a private balance; Stoa does not route it. The user reviews and confirms there."
    }
  },
  "market": {
    "market": {
      "totalMarketCapUsd": 2056898200000,
      "marketCapChange24hPct": -0.899,
      "btcDominancePct": 58.53,
      "ethDominancePct": 9.915,
      "btcUsd": 59831,
      "ethUsd": 1667.64,
      "usdgUsd": 0.99979,
      "fearAndGreed": {
        "value": 11,
        "label": "Extreme fear",
        "updated": "2026-12-02T05:53:10.089Z"
      }
    },
    "tokens": [
      {
        "input": "0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168",
        "address": "0x5fc5360d0400a0fd4f2af552add042d716f1d168",
        "symbol": "USDG",
        "name": "Global Dollar",
        "listedOnCmc": true,
        "priceUsd": 1.00017,
        "marketCapUsd": 656176720,
        "liquidityUsd": 54923876,
        "high24hUsd": 1.01255,
        "low24hUsd": 0.990297,
        "last24h": {
          "volumeUsd": 200401760,
          "trades": 281491,
          "buyers": 138926,
          "sellers": 142565,
          "priceChangePct": -0.18
        },
        "pools": 10,
        "cmcRiskLabel": "safe",
        "website": "https://globaldollar.com",
        "x": "https://twitter.com/global_dollar",
        "source": "CoinMarketCap DEX data"
      }
    ],
    "note": "Context only, not advice. Prices here are CoinMarketCap's; the price a swap gets is the one quote returns. A low market cap or thin liquidity means a large trade moves the price a lot.",
    "source": "Data from CoinMarketCap (coinmarketcap.com)",
    "access": "CoinMarketCap Pro API"
  },
  "note": "A brief, not advice. Safety: Stoa's simulated buy and sell plus holders. Market: CoinMarketCap."
}
```

## Payment verification

Stoa's verify endpoint returned `paid: true` for this call. The full verification response is in [`PAYMENT.md`](PAYMENT.md).
