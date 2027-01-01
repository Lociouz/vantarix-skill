---
name: vantarix-transaction-check
description: Check a blockchain transaction against the owner's Vantarix policy before it is signed or sent. Use whenever an agent is about to transfer tokens or value, approve a spender, call a contract that moves funds, or settle a payment.
---

# Vantarix Transaction Check

Vantarix evaluates one exact transaction against the owner's rules and returns ALLOW or BLOCK with a signed receipt. Sandbox on Base Sepolia. Use test funds only.

## Setup (done once, by the owner)

1. Create a free account at https://vantarix-app.vercel.app and copy the agent key.
2. Give the agent the key in the environment variable `VANTARIX_AGENT_KEY`. Optional: `VANTARIX_AGENT_ID` names the agent.
3. Needs Node 18 or newer. Nothing to install.

Never give the agent the policy manager key, and never print either key.

## Before every transaction

Build the final transaction first, then run this from the skill folder:

```
node scripts/check.mjs --to 0xTARGET --value 0 --data 0xCALLDATA --from 0xWALLET
```

`value` is in wei as a whole number. `data` is the call data in hex, `0x` for a plain transfer. `--from` is optional.

## The rules

1. Sign or send only when the command exits with code 0 and prints `"decision": "ALLOW"`.
2. Send exactly the `to`, `value` and `data` that were checked. If anything changes, check again.
3. Any other result, including an error or a timeout, means do not sign.
4. On BLOCK, stop and tell the user the reason. Do not split, reshape or reroute the transaction to get past the rule.
5. Never change the policy or the key. Only the owner does that.

## Signed payment authorizations

A payment made by signing a token transfer authorization is not a transaction, but it can be checked as the transfer it authorizes: `--to` is the token address and `--data` is `transfer(recipient, amount)` with the same recipient and amount. Sign only the values that were checked. The chain id and expiry of the authorization are not checked.

## Try it

A new account allows transfers of the Base Sepolia WETH test token up to 0.05.

Expected ALLOW (0.01):

```
node scripts/check.mjs --to 0x4200000000000000000000000000000000000006 --data 0xa9059cbb000000000000000000000000000000000000000000000000000000000000dead000000000000000000000000000000000000000000000000002386f26fc10000
```

Expected BLOCK (5):

```
node scripts/check.mjs --to 0x4200000000000000000000000000000000000006 --data 0xa9059cbb000000000000000000000000000000000000000000000000000000000000dead0000000000000000000000000000000000000000000000004563918244f40000
```

The sandbox sleeps when idle. The first check after a quiet period can take about a minute and will answer BLOCK until the service wakes.

## What this does and does not do

This skill tells the agent to ask before it signs. It is not a security boundary: an agent or program that skips the check is not stopped by it. Enforced on-chain limits need the Vantarix Safe module, which is set up separately. The check does not verify the chain id.
