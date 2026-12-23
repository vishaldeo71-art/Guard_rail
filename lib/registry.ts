import { parseAbi } from "viem";
// Replace this stub ABI with the deployed FreezeRegistry ABI when ready.
export const registryAddress = (process.env.NEXT_PUBLIC_REGISTRY_ADDRESS || "0x0000000000000000000000000000000000000000") as `0x${string}`;
export const registryAbi = parseAbi([
  "function getStatus(address nftContract, uint256 tokenId) view returns (uint8 status, string reason, string evidence)"
]);
export const STATUS = { 0: "None", 1: "Suspicious", 2: "Frozen" } as const;
