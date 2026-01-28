// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract DLottery is ReentrancyGuard {
    uint256 public constant TICKET_PRICE = 1e15; // 0.001 ether = 1e15 wei
    // TODO: 测试模式 - 临时改为1人即可开奖，验证完成后恢复为5
    // 生产环境应使用: uint8 public constant MAX_PARTICIPANTS = 5;
    uint8 public constant MAX_PARTICIPANTS = 1; // 测试模式：1人即可开奖
    uint8 public constant MAX_TICKETS = 10;

    struct Draw {
        uint256 id;
        uint256 createdAt;
        uint8 participantsCount;
        uint256 prize;
        bool drawn;
        uint8 luckyNumber;
        address winner;
        bool claimed;
        bool noWinner;
    }

    uint256 private _drawIdCounter;
    uint256 public currentDrawId;
    bool public hasActiveDraw;
    uint256 public currentPrizePool;

    mapping(uint256 => Draw) private _draws;
    mapping(uint256 => mapping(uint8 => address)) private _ticketsByDraw;
    mapping(uint256 => mapping(address => bool)) private _hasBought;
    mapping(address => bool) public isRegistered;

    event Registered(address indexed user);
    event DrawStarted(uint256 indexed drawId, uint256 createdAt, uint256 prize);
    event TicketPurchased(
        uint256 indexed drawId,
        uint8 indexed ticketNumber,
        address indexed buyer
    );
    event DrawPerformed(
        uint256 indexed drawId,
        uint8 indexed luckyNumber,
        address winner
    );
    event PrizeClaimed(uint256 indexed drawId, address indexed winner, uint256 prize);

    modifier onlyRegistered() {
        require(isRegistered[msg.sender], "Wallet not registered");
        _;
    }

    function register() external {
        require(!isRegistered[msg.sender], "Already registered");
        isRegistered[msg.sender] = true;
        emit Registered(msg.sender);
    }

    function startNewDraw() external returns (uint256 drawId) {
        if (hasActiveDraw) {
            Draw memory lastDraw = _draws[currentDrawId];
            require(
                lastDraw.drawn && (lastDraw.claimed || lastDraw.noWinner),
                "Previous draw not finished"
            );
        }

        _drawIdCounter += 1;
        currentDrawId = _drawIdCounter;
        hasActiveDraw = true;

        Draw storage draw = _draws[currentDrawId];
        draw.id = currentDrawId;
        draw.createdAt = block.timestamp;
        draw.prize = currentPrizePool;

        emit DrawStarted(currentDrawId, draw.createdAt, draw.prize);
        return currentDrawId;
    }

    function buyTicket()
        external
        payable
        onlyRegistered
        nonReentrant
        returns (uint256 drawId, uint8 ticketNumber, address buyer)
    {
        require(hasActiveDraw, "No active draw");
        Draw storage draw = _draws[currentDrawId];
        require(!draw.drawn, "Draw already performed");
        require(msg.value == TICKET_PRICE, "Incorrect ticket price");
        require(draw.participantsCount < MAX_PARTICIPANTS, "Draw is full");
        require(!_hasBought[currentDrawId][msg.sender], "Already bought");

        ticketNumber = _pickRandomAvailableTicket(currentDrawId, msg.sender);
        _ticketsByDraw[currentDrawId][ticketNumber] = msg.sender;
        _hasBought[currentDrawId][msg.sender] = true;
        draw.participantsCount += 1;

        currentPrizePool += msg.value;
        draw.prize = currentPrizePool;

        emit TicketPurchased(currentDrawId, ticketNumber, msg.sender);
        return (currentDrawId, ticketNumber, msg.sender);
    }

    function performDraw()
        external
        returns (uint256 drawId, uint8 luckyNumber, address winner)
    {
        require(hasActiveDraw, "No active draw");
        Draw storage draw = _draws[currentDrawId];
        require(!draw.drawn, "Draw already performed");
        // TODO: 测试模式 - 临时改为1人即可开奖，验证完成后恢复为5人要求
        require(draw.participantsCount == MAX_PARTICIPANTS, "Not enough players");

        luckyNumber = _randomNumber(1, MAX_TICKETS, msg.sender);
        winner = _ticketsByDraw[currentDrawId][luckyNumber];

        draw.drawn = true;
        draw.luckyNumber = luckyNumber;
        draw.winner = winner;
        draw.noWinner = winner == address(0);

        emit DrawPerformed(currentDrawId, luckyNumber, winner);
        return (currentDrawId, luckyNumber, winner);
    }

    function claimPrize(uint256 drawId) external nonReentrant {
        Draw storage draw = _draws[drawId];
        require(draw.drawn, "Draw not performed");
        require(!draw.noWinner, "No winner");
        require(!draw.claimed, "Prize already claimed");
        require(draw.winner == msg.sender, "Not the winner");

        draw.claimed = true;
        uint256 prize = draw.prize;
        currentPrizePool = currentPrizePool - prize;

        (bool success, ) = payable(msg.sender).call{value: prize}("");
        require(success, "Prize transfer failed");

        emit PrizeClaimed(drawId, msg.sender, prize);
    }

    function getCurrentDraw()
        external
        view
        returns (
            uint256 drawId,
            uint256 createdAt,
            uint8 participantsCount,
            uint256 prize,
            bool drawn,
            uint8 luckyNumber,
            address winner,
            bool claimed,
            bool noWinner
        )
    {
        if (!hasActiveDraw) {
            return (0, 0, 0, 0, false, 0, address(0), false, false);
        }
        Draw memory draw = _draws[currentDrawId];
        return (
            draw.id,
            draw.createdAt,
            draw.participantsCount,
            draw.prize,
            draw.drawn,
            draw.luckyNumber,
            draw.winner,
            draw.claimed,
            draw.noWinner
        );
    }

    function getDrawInfo(uint256 drawId)
        external
        view
        returns (
            uint256 id,
            uint256 createdAt,
            uint8 participantsCount,
            uint256 prize,
            bool drawn,
            uint8 luckyNumber,
            address winner,
            bool claimed,
            bool noWinner
        )
    {
        Draw memory draw = _draws[drawId];
        return (
            draw.id,
            draw.createdAt,
            draw.participantsCount,
            draw.prize,
            draw.drawn,
            draw.luckyNumber,
            draw.winner,
            draw.claimed,
            draw.noWinner
        );
    }

    function getDrawTickets(uint256 drawId)
        external
        view
        returns (address[10] memory tickets)
    {
        for (uint8 i = 1; i <= MAX_TICKETS; i++) {
            tickets[i - 1] = _ticketsByDraw[drawId][i];
        }
        return tickets;
    }

    function _pickRandomAvailableTicket(
        uint256 drawId,
        address buyer
    ) internal view returns (uint8) {
        uint8 availableCount = 0;
        uint8[10] memory available;
        for (uint8 i = 1; i <= MAX_TICKETS; i++) {
            if (_ticketsByDraw[drawId][i] == address(0)) {
                available[availableCount] = i;
                availableCount++;
            }
        }
        require(availableCount > 0, "No tickets available");
        uint8 randomIndex = _randomNumber(0, availableCount - 1, buyer);
        return available[randomIndex];
    }

    function _randomNumber(
        uint8 min,
        uint8 max,
        address sender
    ) internal view returns (uint8) {
        uint256 range = uint256(max) - uint256(min) + 1;
        uint256 rand = uint256(
            keccak256(
                abi.encodePacked(blockhash(block.number - 1), sender, block.timestamp)
            )
        ) % range;
        return uint8(uint256(min) + rand);
    }
}
