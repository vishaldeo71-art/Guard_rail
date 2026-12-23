// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @notice Shared NFT status registry updated only by the configured report forwarder.
contract FreezeRegistry {
    enum Status {
        Safe,
        Suspicious,
        Frozen
    }

    struct NftRecord {
        Status status;
        string reason;
        string evidenceUrl;
        uint256 updatedAt;
    }

    mapping(address => mapping(uint256 => NftRecord)) public records;

    address public forwarderAddress;

    error OnlyForwarder(address caller, address expected);
    error InvalidAddress();
    error InvalidStatus(uint8 statusCode);

    event FraudReported(
        address indexed nftContract,
        uint256 indexed tokenId,
        address indexed reporter,
        string txHash,
        string note,
        uint256 timestamp
    );

    event StatusUpdated(
        address indexed nftContract,
        uint256 indexed tokenId,
        Status status,
        string reason,
        string evidenceUrl,
        uint256 timestamp
    );

    constructor(address _forwarderAddress) {
        if (_forwarderAddress == address(0)) revert InvalidAddress();
        forwarderAddress = _forwarderAddress;
    }

    modifier onlyForwarder() {
        if (msg.sender != forwarderAddress) {
            revert OnlyForwarder(msg.sender, forwarderAddress);
        }
        _;
    }

    /// @notice Emits a public fraud report for the CRE oracle; it does not change status.
    function reportFraud(
        address nftContract,
        uint256 tokenId,
        string calldata txHash,
        string calldata note
    ) external {
        if (nftContract == address(0)) revert InvalidAddress();

        emit FraudReported(
            nftContract,
            tokenId,
            msg.sender,
            txHash,
            note,
            block.timestamp
        );
    }

    /// @notice Accepts an encoded status report from the configured forwarder only.
    function onReport(bytes calldata /* metadata */, bytes calldata report)
        external
        onlyForwarder
    {
        (
            address nftContract,
            uint256 tokenId,
            uint8 statusCode,
            string memory reason,
            string memory evidenceUrl
        ) = abi.decode(report, (address, uint256, uint8, string, string));

        if (nftContract == address(0)) revert InvalidAddress();
        if (statusCode > uint8(Status.Frozen)) revert InvalidStatus(statusCode);

        Status status = Status(statusCode);
        uint256 timestamp = block.timestamp;
        records[nftContract][tokenId] = NftRecord({
            status: status,
            reason: reason,
            evidenceUrl: evidenceUrl,
            updatedAt: timestamp
        });

        emit StatusUpdated(
            nftContract,
            tokenId,
            status,
            reason,
            evidenceUrl,
            timestamp
        );
    }

    function isFrozen(address nftContract, uint256 tokenId)
        external
        view
        returns (bool)
    {
        return records[nftContract][tokenId].status == Status.Frozen;
    }

    function getStatus(address nftContract, uint256 tokenId)
        external
        view
        returns (
            Status status,
            string memory reason,
            string memory evidenceUrl,
            uint256 updatedAt
        )
    {
        NftRecord storage record = records[nftContract][tokenId];
        return (record.status, record.reason, record.evidenceUrl, record.updatedAt);
    }

    /// @notice Reports ERC-165 support.
    function supportsInterface(bytes4 interfaceId) external pure returns (bool) {
        return interfaceId == 0x01ffc9a7;
    }
}
