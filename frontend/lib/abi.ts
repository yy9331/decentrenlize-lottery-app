export const DLOTTERY_ABI = [
  {
    type: "function",
    name: "register",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: []
  },
  {
    type: "function",
    name: "isRegistered",
    stateMutability: "view",
    inputs: [{ name: "", type: "address" }],
    outputs: [{ name: "", type: "bool" }]
  },
  {
    type: "function",
    name: "startNewDraw",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [{ name: "drawId", type: "uint256" }]
  },
  {
    type: "function",
    name: "buyTicket",
    stateMutability: "payable",
    inputs: [],
    outputs: [
      { name: "drawId", type: "uint256" },
      { name: "ticketNumber", type: "uint8" },
      { name: "buyer", type: "address" }
    ]
  },
  {
    type: "function",
    name: "performDraw",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [
      { name: "drawId", type: "uint256" },
      { name: "luckyNumber", type: "uint8" },
      { name: "winner", type: "address" }
    ]
  },
  {
    type: "function",
    name: "claimPrize",
    stateMutability: "nonpayable",
    inputs: [{ name: "drawId", type: "uint256" }],
    outputs: []
  },
  {
    type: "function",
    name: "getCurrentDraw",
    stateMutability: "view",
    inputs: [],
    outputs: [
      { name: "drawId", type: "uint256" },
      { name: "createdAt", type: "uint256" },
      { name: "participantsCount", type: "uint8" },
      { name: "prize", type: "uint256" },
      { name: "drawn", type: "bool" },
      { name: "luckyNumber", type: "uint8" },
      { name: "winner", type: "address" },
      { name: "claimed", type: "bool" },
      { name: "noWinner", type: "bool" }
    ]
  },
  {
    type: "function",
    name: "getDrawInfo",
    stateMutability: "view",
    inputs: [{ name: "drawId", type: "uint256" }],
    outputs: [
      { name: "id", type: "uint256" },
      { name: "createdAt", type: "uint256" },
      { name: "participantsCount", type: "uint8" },
      { name: "prize", type: "uint256" },
      { name: "drawn", type: "bool" },
      { name: "luckyNumber", type: "uint8" },
      { name: "winner", type: "address" },
      { name: "claimed", type: "bool" },
      { name: "noWinner", type: "bool" }
    ]
  },
  {
    type: "function",
    name: "getDrawTickets",
    stateMutability: "view",
    inputs: [{ name: "drawId", type: "uint256" }],
    outputs: [{ name: "tickets", type: "address[10]" }]
  },
  {
    type: "event",
    name: "Registered",
    inputs: [
      { name: "user", type: "address", indexed: true }
    ]
  },
  {
    type: "event",
    name: "DrawStarted",
    inputs: [
      { name: "drawId", type: "uint256", indexed: true },
      { name: "createdAt", type: "uint256" },
      { name: "prize", type: "uint256" }
    ]
  },
  {
    type: "event",
    name: "TicketPurchased",
    inputs: [
      { name: "drawId", type: "uint256", indexed: true },
      { name: "ticketNumber", type: "uint8", indexed: true },
      { name: "buyer", type: "address", indexed: true }
    ]
  },
  {
    type: "event",
    name: "DrawPerformed",
    inputs: [
      { name: "drawId", type: "uint256", indexed: true },
      { name: "luckyNumber", type: "uint8", indexed: true },
      { name: "winner", type: "address" }
    ]
  },
  {
    type: "event",
    name: "PrizeClaimed",
    inputs: [
      { name: "drawId", type: "uint256", indexed: true },
      { name: "winner", type: "address", indexed: true },
      { name: "prize", type: "uint256" }
    ]
  }
] as const;
