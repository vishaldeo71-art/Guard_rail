import {
  EVMClient,
  HTTPClient,
  Runner,
  bytesToHex,
  consensusIdenticalAggregation,
  getNetwork,
  handler,
  hexToBase64,
  type EVMLog,
  type Runtime,
} from "@chainlink/cre-sdk"
import { decodeEventLog, keccak256, parseAbi, toBytes } from "viem"
import { fetchGoPlusSignals, type GoPlusQuery } from "./risk.js"
import { classifyReport, encodeRegistryReport, type FraudReport } from "./report.js"

type Config = {
  chainName: string
  chainId: number
  sepoliaRpcUrl: string
  freezeRegistryAddress: string
  mockNftAddress: string
  forwarderAddress: string
  goplusApiBaseUrl: string
  gasLimit: string
}

const FRAUD_REPORTED_ABI = parseAbi([
  "event FraudReported(address indexed nftContract, uint256 indexed tokenId, address indexed reporter, string txHash, string note, uint256 timestamp)",
])
const FRAUD_REPORTED_TOPIC = keccak256(
  toBytes("FraudReported(address,uint256,address,string,string,uint256)"),
)

function validateAddress(value: string, label: string): asserts value is `0x${string}` {
  if (!/^0x[0-9a-fA-F]{40}$/.test(value)) {
    throw new Error(`Set a full ${label} address in config.staging.json before running.`)
  }
}

function onFraudReported(runtime: Runtime<Config>, log: EVMLog): string {
  const config = runtime.config
  validateAddress(config.freezeRegistryAddress, "FreezeRegistry")
  validateAddress(config.forwarderAddress, "MockKeystoneForwarder")

  const topics = log.topics.map((topic) => bytesToHex(topic)) as [
    `0x${string}`,
    ...`0x${string}`[],
  ]
  const decoded = decodeEventLog({
    abi: FRAUD_REPORTED_ABI,
    data: bytesToHex(log.data),
    topics,
  })
  if (decoded.eventName !== "FraudReported") {
    throw new Error(`Unexpected event: ${decoded.eventName}`)
  }

  const args = decoded.args
  const report: FraudReport = {
    nftContract: args.nftContract,
    tokenId: args.tokenId,
    reporter: args.reporter,
    txHash: args.txHash,
    note: args.note,
  }

  const query: GoPlusQuery = {
    apiBaseUrl: config.goplusApiBaseUrl,
    chainId: config.chainId,
    nftContract: report.nftContract,
    tokenId: report.tokenId.toString(),
    reporter: report.reporter,
  }
  const signals = new HTTPClient()
    .sendRequest(runtime, fetchGoPlusSignals, consensusIdenticalAggregation())(query)
    .result()
  const classification = classifyReport(report, signals)

  runtime.log(`FraudReported: nft=${report.nftContract} tokenId=${report.tokenId.toString()} reporter=${report.reporter}`)
  runtime.log(`GoPlus: ${signals.details.join("; ")}`)
  runtime.log(`Classification=${classification.statusCode}: ${classification.reason}`)
  runtime.log(`Registry receiver=${config.freezeRegistryAddress}; configured forwarder=${config.forwarderAddress}`)

  const encodedPayload = encodeRegistryReport(report, classification)
  const signedReport = runtime
    .report({
      encodedPayload: hexToBase64(encodedPayload),
      encoderName: "evm",
      signingAlgo: "ecdsa",
      hashingAlgo: "keccak256",
    })
    .result()

  const network = getNetwork({ chainFamily: "evm", chainSelectorName: config.chainName })
  if (!network) throw new Error(`CRE network not found: ${config.chainName}`)

  const writeResult = new EVMClient(network.chainSelector.selector)
    .writeReport(runtime, {
      receiver: config.freezeRegistryAddress,
      report: signedReport,
      gasConfig: { gasLimit: config.gasLimit },
    })
    .result()

  const writeTxHash = bytesToHex(writeResult.txHash || new Uint8Array(32))
  runtime.log(`CRE writeReport transaction: https://sepolia.etherscan.io/tx/${writeTxHash}`)
  return JSON.stringify({
    nftContract: report.nftContract,
    tokenId: report.tokenId.toString(),
    statusCode: classification.statusCode,
    reason: classification.reason,
    evidenceUrl: classification.evidenceUrl,
    writeTxHash,
  })
}

const initWorkflow = (config: Config) => {
  validateAddress(config.freezeRegistryAddress, "FreezeRegistry")
  validateAddress(config.forwarderAddress, "MockKeystoneForwarder")
  const network = getNetwork({ chainFamily: "evm", chainSelectorName: config.chainName })
  if (!network) throw new Error(`CRE network not found: ${config.chainName}`)

  const evmClient = new EVMClient(network.chainSelector.selector)
  return [
    handler(
      evmClient.logTrigger({
        addresses: [hexToBase64(config.freezeRegistryAddress)],
        topics: [{ values: [hexToBase64(FRAUD_REPORTED_TOPIC)] }],
      }),
      onFraudReported,
    ),
  ]
}

export async function main() {
  const runner = await Runner.newRunner<Config>()
  await runner.run(initWorkflow)
}
