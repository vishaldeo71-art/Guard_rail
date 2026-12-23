# Phase 4: CRE fraud registry workflow

## Prerequisites and configuration

1. Install the [Chainlink CRE CLI](https://docs.chain.link/cre/guides/cli/installation) and log in with `cre login`.
2. From this directory, copy `.env.example` to `.env`. Set `SEPOLIA_RPC_URL` to your Sepolia RPC URL. For a broadcast run, set `CRE_ETH_PRIVATE_KEY` to a funded Sepolia simulation key in this local `.env` only. Never commit or share the real value.
3. In `config.staging.json`, fill in the complete deployed `freezeRegistryAddress` and `mockNftAddress`. The configured `forwarderAddress` is the Sepolia `MockKeystoneForwarder` used for simulation.
4. Install the pinned JavaScript dependencies and type-check:

   ```sh
   npm ci
   npm run typecheck
   ```

The workflow listens for `FraudReported` from the configured FreezeRegistry. It queries [GoPlus NFT security](https://docs.gopluslabs.io/reference/getnftinfousingget_1) for the collection/token and address security for the reporter. If either response has no explicit risk fields, the API is unavailable, or the endpoint has no usable Sepolia data, the report is treated as incomplete and classified Suspicious unless the demo rule below matches.

## Classification rule

- **Frozen (2):** GoPlus explicitly flags the NFT or reporter as malicious, or the event contains a valid 32-byte transaction hash and its note contains `demo:confirmed-fraud` (case-insensitive).
- **Suspicious (1):** GoPlus data is unavailable/incomplete and the demo rule does not match.
- **Safe (0):** both GoPlus lookups return explicit risk fields with no high-risk flags.

The `demo:confirmed-fraud` marker is intentionally public and only for the hackathon demo. Anyone can submit a public report, so remove this shortcut or replace it with a stronger verification policy before production use.

The evidence URL is the Sepolia Etherscan transaction page when the event's `txHash` is valid; otherwise it is the NFT contract page. The contract event transaction hash used to replay the trigger is a separate value from this evidence hash.

## Emit a real trigger event in Remix

1. On Sepolia, open the deployed `FreezeRegistry` and select `reportFraud`.
2. Use these arguments (replace both placeholders):

   ```text
   nftContract: <FULL_MOCKNFT_ADDRESS>
   tokenId: 1
   txHash: <VALID_32_BYTE_EVIDENCE_TRANSACTION_HASH>
   note: demo:confirmed-fraud - reported theft for Phase 4 demo
   ```

3. Submit the call and save the transaction hash for the `reportFraud` transaction. This is the **FraudReported event transaction hash** needed by the simulator. The log index is usually `0` when this is the only event in the transaction; confirm the transaction's Logs tab if unsure.

## Simulate, then broadcast

From `cre-workflow/`, replay the real event with a dry run first:

```sh
./scripts/simulate-from-tx.sh <FRAUD_REPORTED_EVENT_TX_HASH> 0
```

The equivalent exact CRE CLI command is:

```sh
cre workflow simulate . --target staging-settings --non-interactive --trigger-index 0 --evm-tx-hash <FRAUD_REPORTED_EVENT_TX_HASH> --evm-event-index 0
```

After reviewing the classification and encoded report, broadcast the Sepolia write:

```sh
./scripts/simulate-from-tx.sh <FRAUD_REPORTED_EVENT_TX_HASH> 0 --broadcast
```

The broadcast requires the funded key in local `.env`. CRE `writeReport` targets `freezeRegistryAddress`; the SDK selects the network's simulation forwarder internally. The `forwarderAddress` value is a reference/check and must match the supplied Sepolia MockKeystoneForwarder used to deploy `FreezeRegistry`.

## Done when

After the broadcast transaction is confirmed, in Remix call `isFrozen(<FULL_MOCKNFT_ADDRESS>, 1)` and `getStatus(<FULL_MOCKNFT_ADDRESS>, 1)`. They should return `true` and status `2` (`Frozen`), with the demo-rule reason and `https://sepolia.etherscan.io/tx/<VALID_32_BYTE_EVIDENCE_TRANSACTION_HASH>` as the evidence URL.
