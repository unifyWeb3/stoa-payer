#!/usr/bin/env node
import 'dotenv/config';
import { createPublicClient, createWalletClient, http, parseAbi, parseSignature } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';

const STOA = process.env.STOA_URL || 'https://stoadex.com';
const RPC = process.env.RPC_URL || 'https://rpc.mainnet.chain.robinhood.com';
const EXPLORER = 'https://robinhoodchain.blockscout.com';
const SEND = process.env.SEND === '1';

const chain = {
  id: 4663,
  name: 'Robinhood Chain',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: [RPC] } },
  blockExplorers: { default: { name: 'Blockscout', url: EXPLORER } },
};

const usdgAbi = parseAbi([
  'function balanceOf(address) view returns (uint256)',
  'function transferWithAuthorization(address from,address to,uint256 value,uint256 validAfter,uint256 validBefore,bytes32 nonce,uint8 v,bytes32 r,bytes32 s)',
]);

const authTypes = {
  TransferWithAuthorization: [
    { name: 'from', type: 'address' },
    { name: 'to', type: 'address' },
    { name: 'value', type: 'uint256' },
    { name: 'validAfter', type: 'uint256' },
    { name: 'validBefore', type: 'uint256' },
    { name: 'nonce', type: 'bytes32' },
  ],
};

function envKey(name) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value.startsWith('0x') ? value : `0x${value}`;
}

async function getJson(url, init) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(30000) });
  const text = await res.text();
  if (!res.ok) throw new Error(`GET ${url} -> ${res.status}: ${text.slice(0, 300)}`);
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`GET ${url} -> non-JSON response`);
  }
}

async function prepareCallUrl(endpoint, asset) {
  const url = new URL(endpoint);
  if (process.env.TOKEN) {
    url.searchParams.set('token', process.env.TOKEN);
    return url;
  }
  // The Stoa example brief asks for ?token=... before it checks payment.
  const probe = await fetch(url, { signal: AbortSignal.timeout(15000) });
  const body = await probe.text();
  if (probe.status === 400 && /token/i.test(body)) url.searchParams.set('token', asset);
  return url;
}

async function main() {
  const buyer = privateKeyToAccount(envKey('PRIVATE_KEY'));
  const relayer = SEND ? privateKeyToAccount(envKey('RELAYER_KEY')) : null;

  const list = await getJson(`${STOA}/api/v1/services`);
  const live = (list.services || []).filter((s) => s.active !== false);
  if (!live.length) throw new Error('no live services');
  live.sort((a, b) => Number(a.price) - Number(b.price));
  const service = live[0];
  console.log(`service  ${service.id}  ${service.name}  ${service.price} USDG`);

  const call = await getJson(`${STOA}/api/v1/services/${encodeURIComponent(service.id)}/call`);
  const x = call.x402;
  if (!x) throw new Error('/call returned no x402 block');
  if (x.network !== 'eip155:4663') throw new Error(`unexpected network: ${x.network}`);
  if (x.sign?.primaryType !== 'TransferWithAuthorization') throw new Error(`unexpected primaryType: ${x.sign?.primaryType}`);
  if (Number(x.sign?.domain?.chainId) !== chain.id) throw new Error('EIP-712 chainId mismatch');
  if (x.sign.domain.verifyingContract.toLowerCase() !== x.asset.toLowerCase()) throw new Error('EIP-712 verifyingContract != asset');
  if (x.payTo.toLowerCase() !== x.sign.message.to.toLowerCase()) throw new Error('payTo != sign.message.to');
  if (!call.pay?.id || !call.pay?.block) throw new Error('/call returned no payment id/block');
  const template = x.header?.['X-Stoa-Pay'];
  if (!template) throw new Error('/call returned no X-Stoa-Pay template');

  const value = BigInt(x.maxAmountRequired);
  const message = {
    from: buyer.address,
    to: x.payTo,
    value,
    validAfter: 0n,
    validBefore: BigInt(Math.floor(Date.now() / 1000) + 600),
    nonce: x.nonce,
  };

  const signature = await buyer.signTypedData({
    domain: x.sign.domain,
    types: authTypes,
    primaryType: 'TransferWithAuthorization',
    message,
  });
  const { v, r, s } = parseSignature(signature);
  const header = template.replace('<payer address>', buyer.address);
  const prefix = `stoa3009:${service.id}:${call.pay.id}:${call.pay.block}:`;
  if (!header.startsWith(prefix)) throw new Error(`unexpected X-Stoa-Pay template: ${header}`);

  console.log(`payer    ${buyer.address}`);
  console.log(`payTo    ${x.payTo}`);
  console.log(`asset    ${x.asset}`);
  console.log(`value    ${value} (maxAmountRequired)`);
  console.log(`nonce    ${x.nonce}`);
  console.log(`valid    ${message.validAfter} .. ${message.validBefore}`);
  console.log(`header   ${header}`);

  const callUrl = await prepareCallUrl(x.resource || service.endpoint, x.asset);

  if (!SEND) {
    console.log('\nDRY RUN: authorization signed; nothing submitted.');
    console.log('Set SEND=1 with a funded buyer (USDG) and relayer (ETH) to pay.');
    return;
  }

  const publicClient = createPublicClient({ chain, transport: http(RPC) });
  const wallet = createWalletClient({ account: relayer, chain, transport: http(RPC) });
  const balance = await publicClient.readContract({
    address: x.asset, abi: usdgAbi, functionName: 'balanceOf', args: [buyer.address],
  });
  if (balance < value) throw new Error(`buyer USDG balance ${balance} < ${value}`);
  const gas = await publicClient.getBalance({ address: relayer.address });
  if (gas === 0n) throw new Error(`relayer ${relayer.address} has no ETH for gas`);

  console.log(`\nrelayer  ${relayer.address}`);
  const hash = await wallet.writeContract({
    address: x.asset,
    abi: usdgAbi,
    functionName: 'transferWithAuthorization',
    args: [message.from, message.to, message.value, message.validAfter, message.validBefore, message.nonce, Number(v), r, s],
  });
  console.log(`tx       ${hash}`);
  console.log(`explorer ${EXPLORER}/tx/${hash}`);
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== 'success') throw new Error(`transaction reverted: ${hash}`);
  console.log(`block    ${receipt.blockNumber}`);

  let callStatus = 0;
  try {
    const res = await fetch(callUrl, {
      headers: { 'X-Stoa-Pay': header },
      signal: AbortSignal.timeout(30000),
    });
    callStatus = res.status;
    console.log(`\nservice  HTTP ${res.status} ${callUrl}`);
    console.log(await res.text());
  } catch (err) {
    console.error(`service call failed: ${err.message}`);
  }

  const verifyUrl = new URL(`${STOA}/api/v1/services/verify`);
  verifyUrl.searchParams.set('service', service.id);
  verifyUrl.searchParams.set('pay', header);
  const verify = await getJson(verifyUrl);
  console.log(`\nverify   ${JSON.stringify(verify)}`);
  if (verify.paid !== true) throw new Error('verify did not return paid:true');
  if (callStatus < 200 || callStatus >= 300) throw new Error(`service returned HTTP ${callStatus}`);
}

main().catch((err) => {
  console.error(`\nERROR: ${err.message}`);
  process.exit(1);
});
