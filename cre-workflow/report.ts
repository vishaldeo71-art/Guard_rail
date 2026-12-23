import { encodeAbiParameters, parseAbiParameters } from "viem"
import type { GoPlusSignals } from "./risk.js"

export type FraudReport = {
  nftContract: `0x${string}`
  tokenId: bigint
  reporter: `0x${string}`
  txHash: string
  note: string
}

export type Classification = {
  statusCode: 0 | 1 | 2
  reason: string
  evidenceUrl: string
}

const DEMO_FRAUD_MARKER = "demo:confirmed-fraud"
const TX_HASH_PATTERN = /^0x[0-9a-fA-F]{64}$/

export function isValidTxHash(value: string): boolean {
  return TX_HASH_PATTERN.test(value.trim())
}

/// Demo policy: high-risk GoPlus flags or a valid tx hash plus the exact public
/// demo marker freeze. Incomplete API data is Suspicious; two explicit clean
/// responses are Safe.
export function classifyReport(report: FraudReport, signals: GoPlusSignals): Classification {
  const validTxHash = isValidTxHash(report.txHash)
  const demoMarkerMatched = report.note.toLowerCase().includes(DEMO_FRAUD_MARKER)
  const evidenceUrl = validTxHash
    ? `https://sepolia.etherscan.io/tx/${report.txHash.trim()}`
    : `https://sepolia.etherscan.io/address/${report.nftContract}`

  if (signals.nftHighRisk || signals.reporterHighRisk) {
    return {
      statusCode: 2,
      reason: `Frozen: GoPlus flagged high risk. ${signals.details.join("; ")}.`,
      evidenceUrl,
    }
  }

  if (validTxHash && demoMarkerMatched) {
    return {
      statusCode: 2,
      reason: `Frozen by Phase 4 demo rule: valid evidence tx hash and note marker "${DEMO_FRAUD_MARKER}".`,
      evidenceUrl,
    }
  }

  if (!signals.nftAvailable || !signals.reporterAvailable) {
    return {
      statusCode: 1,
      reason: `Suspicious: GoPlus Sepolia data is incomplete; manual review required. ${signals.details.join("; ")}.`,
      evidenceUrl,
    }
  }

  return {
    statusCode: 0,
    reason: "Safe: GoPlus returned explicit NFT and reporter risk fields with no high-risk flags.",
    evidenceUrl,
  }
}

export function encodeRegistryReport(
  report: FraudReport,
  classification: Classification,
): `0x${string}` {
  return encodeAbiParameters(
    parseAbiParameters("address nftContract, uint256 tokenId, uint8 statusCode, string reason, string evidenceUrl"),
    [
      report.nftContract,
      report.tokenId,
      classification.statusCode,
      classification.reason,
      classification.evidenceUrl,
    ],
  )
}
