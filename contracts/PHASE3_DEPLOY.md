# Phase 3: FreezeRegistry deployment checklist

## Compile and deploy in Remix

1. Open `contracts/FreezeRegistry.sol` in Remix. It has no external imports.
2. In **Solidity Compiler**, choose **0.8.34**, which satisfies `pragma solidity ^0.8.28;` and matches the MockNFT build.
3. Set **EVM Version** to **osaka** and leave the optimizer **off**, matching the MockNFT compilation settings.
4. In **Deploy & Run Transactions**, choose **Injected Provider - MetaMask** and confirm MetaMask and Remix are both on **Sepolia**.
5. Deploy `FreezeRegistry` with this constructor value for CRE simulation:
   `0x15fC6ae953E024d975e77382eEeC56A9101f9F88`
6. Save the deployed `FreezeRegistry` address and its Etherscan link in project notes:
   `https://sepolia.etherscan.io/address/<FreezeRegistry-address>`

## Verify the initial MockNFT record

1. In the `isFrozen` and `getStatus` read calls, enter the deployed MockNFT address and token ID `1`.
2. Replace the abbreviated address `0x512...E020F` with the full deployed MockNFT address from project notes.
3. Before any forwarder report, `isFrozen` should return `false`; `getStatus` should show status `0` (`Safe`), an empty reason and evidence URL, and `updatedAt` equal to `0`.

## Check forwarder-only writes

With your normal MetaMask account, call `onReport` using `0x` for both byte arguments. It should revert with `OnlyForwarder(caller, expected)`. This confirms that a wallet other than the configured forwarder cannot write a fraud status.

## Done when

The initial token reads as not frozen / Safe, and a direct `onReport` call from your MetaMask wallet reverts with `OnlyForwarder`. The deployed contract address and Etherscan link are saved in project notes.
