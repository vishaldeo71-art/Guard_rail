# Phase 2: Mock NFT deployment checklist

## Remix compiler settings

1. In Remix, open `contracts/MockNFT.sol`.
2. In **Solidity Compiler**, select compiler version **0.8.28** (the source pragma is `^0.8.28`).
3. Keep the optimizer disabled for this minimal demo, unless you intentionally enable it and record those settings.
4. Use the same EVM version for this contract and its OpenZeppelin dependency build. The OpenZeppelin imports should resolve to **OpenZeppelin Contracts v5.6.1**; if Remix prompts to install or resolve imports, select that version.
5. Compile `MockNFT.sol`. The imports use the canonical `@openzeppelin/contracts/...` paths.

## Deploy to Sepolia

1. In MetaMask, select the **Sepolia** network and the **Victim** account.
2. In Remix **Deploy & Run Transactions**, choose **Injected Provider - MetaMask** and confirm that Remix shows Sepolia.
3. Select `MockNFT`. In the constructor field `initialOwner`, enter the Victim wallet address, then click **Deploy** and confirm in MetaMask.
4. Record the deployed contract address. The Victim address becomes the owner. If a different account deployed the contract, switch MetaMask to the Victim account before minting because `safeMint` is owner-only.

## Mint three demo tokens

With the Victim account selected, call `safeMint` three times, using the Victim wallet as `to` each time:

| Call | `to` | `uri` | Expected token ID |
| --- | --- | --- | --- |
| 1 | Victim wallet address | `ipfs://mock-nft-1` | 1 |
| 2 | Victim wallet address | `ipfs://mock-nft-2` | 2 |
| 3 | Victim wallet address | `ipfs://mock-nft-3` | 3 |

These placeholder URIs are for the demo; they do not require uploaded metadata. After the calls, `nextTokenId()` should return `4`.

## Save in project notes

- MockNFT contract address
- Victim wallet address
- Token IDs minted: 1, 2, and 3
- Sepolia Etherscan contract link: `https://sepolia.etherscan.io/address/<contract-address>`
- Sepolia Etherscan token link: `https://sepolia.etherscan.io/token/<contract-address>?a=<victim-address>`
- Sepolia Etherscan transaction links for the deployment and each mint

## Done when

Token IDs **1, 2, and 3** appear under the Victim wallet on Sepolia Etherscan.
