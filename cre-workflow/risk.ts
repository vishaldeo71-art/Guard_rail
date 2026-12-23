import type { HTTPSendRequester } from "@chainlink/cre-sdk"

export type GoPlusQuery = {
  apiBaseUrl: string
  chainId: number
  nftContract: string
  tokenId: string
  reporter: string
}

export type GoPlusSignals = {
  nftAvailable: boolean
  nftHighRisk: boolean
  reporterAvailable: boolean
  reporterHighRisk: boolean
  details: string[]
}

type JsonObject = Record<string, unknown>

const RISK_KEYS = new Set([
  "malicious_address",
  "malicious_contract",
  "malicious_creator",
  "doubt_list",
  "blacklist_doubt",
  "malicious_behavior",
])

function asObject(value: unknown): JsonObject | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonObject)
    : undefined
}

function lookupResultRow(result: unknown, address: string): JsonObject | undefined {
  if (Array.isArray(result)) {
    return asObject(result[0])
  }

  const object = asObject(result)
  if (!object) return undefined

  const match = Object.entries(object).find(
    ([key]) => key.toLowerCase() === address.toLowerCase(),
  )
  if (match) return asObject(match[1])

  // NFT results are keyed by address; address_security can return a direct row.
  return Object.keys(object).some((key) => RISK_KEYS.has(key.toLowerCase()))
    ? object
    : undefined
}

function inspectRiskFields(value: unknown): { hasSignal: boolean; highRisk: boolean } {
  let hasSignal = false
  let highRisk = false

  const visit = (current: unknown): void => {
    if (Array.isArray(current)) {
      for (const item of current) visit(item)
      return
    }
    const object = asObject(current)
    if (!object) return

    for (const [key, fieldValue] of Object.entries(object)) {
      const normalizedKey = key.toLowerCase()
      if (RISK_KEYS.has(normalizedKey)) {
        hasSignal = true
        if (normalizedKey === "malicious_behavior") {
          if (Array.isArray(fieldValue) ? fieldValue.length > 0 : Boolean(fieldValue)) {
            highRisk = true
          }
        } else if (
          fieldValue === true ||
          fieldValue === 1 ||
          (typeof fieldValue === "string" && ["1", "true"].includes(fieldValue.toLowerCase()))
        ) {
          highRisk = true
        }
      }
      visit(fieldValue)
    }
  }

  visit(value)
  return { hasSignal, highRisk }
}

function parseApiResult(payload: unknown, address: string): JsonObject | undefined {
  const envelope = asObject(payload)
  if (!envelope || Number(envelope.code) !== 1) return undefined
  return lookupResultRow(envelope.result, address)
}

function getJson(
  requester: HTTPSendRequester,
  url: string,
): JsonObject | undefined {
  try {
    const response = requester.sendRequest({ url, method: "GET", timeout: "8s" }).result()
    if (response.statusCode !== 200) return undefined
    return asObject(JSON.parse(new TextDecoder().decode(response.body)))
  } catch {
    // GoPlus can have no Sepolia listing or be temporarily unavailable.
    return undefined
  }
}

/// Fetches both contract/token and reporter risk signals. Missing Sepolia data is
/// returned as incomplete so the classifier can use its documented fallback.
export function fetchGoPlusSignals(
  requester: HTTPSendRequester,
  query: GoPlusQuery,
): GoPlusSignals {
  const baseUrl = query.apiBaseUrl.replace(/\/+$/, "")
  const encodedNft = encodeURIComponent(query.nftContract)
  const encodedReporter = encodeURIComponent(query.reporter)
  const nftUrl = `${baseUrl}/api/v1/nft_security/${query.chainId}?contract_addresses=${encodedNft}&token_id=${encodeURIComponent(query.tokenId)}`
  const reporterUrl = `${baseUrl}/api/v1/address_security/${encodedReporter}?chain_id=${query.chainId}`

  const nftRow = parseApiResult(getJson(requester, nftUrl), query.nftContract)
  const reporterRow = parseApiResult(getJson(requester, reporterUrl), query.reporter)
  const nftRisk = inspectRiskFields(nftRow)
  const reporterRisk = inspectRiskFields(reporterRow)

  return {
    nftAvailable: nftRisk.hasSignal,
    nftHighRisk: nftRisk.highRisk,
    reporterAvailable: reporterRisk.hasSignal,
    reporterHighRisk: reporterRisk.highRisk,
    details: [
      nftRisk.hasSignal ? "NFT GoPlus risk fields returned" : "NFT GoPlus data unavailable/incomplete",
      reporterRisk.hasSignal
        ? "Reporter GoPlus risk fields returned"
        : "Reporter GoPlus data unavailable/incomplete",
    ],
  }
}
