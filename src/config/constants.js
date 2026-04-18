// ─────────────────────────────────────────────────────────────────
//  HeLa Blockchain Configuration
// ─────────────────────────────────────────────────────────────────
export const HELA_TESTNET = {
  chainId: '0xA2EB8', // 666888 in hex
  chainIdDecimal: 666888,
  chainName: 'HeLa Testnet',
  nativeCurrency: {
    name: 'HLUSD',
    symbol: 'HLUSD',
    decimals: 18,
  },
  rpcUrls: ['https://testnet-rpc.helachain.com'],
  blockExplorerUrls: ['https://testnet-blockexplorer.helachain.com'],
};

// ─────────────────────────────────────────────────────────────────
//  Smart Contract Configuration  ← FILL IN AFTER DEPLOYMENT
// ─────────────────────────────────────────────────────────────────

/**
 * @notice Replace this with your deployed IntentSwap contract address
 *         on HeLa Testnet (Chain ID: 666888).
 *
 * Example: '0xAbCdEf1234567890AbCdEf1234567890AbCdEf12'
 */
export const INTENT_SWAP_CONTRACT_ADDRESS =
  '0x88cd9D44146D4Cc6528889900FA108AC71Ca7973'; // ← PLACEHOLDER

/**
 * @notice ABI for the IntentSwap.sol contract.
 *         Copy the full ABI from your Hardhat/Foundry build artifacts
 *         after compiling IntentSwap.sol.
 *
 * Location of compiled ABI:
 *   Hardhat  → artifacts/contracts/IntentSwap.sol/IntentSwap.json
 *   Foundry  → out/IntentSwap.sol/IntentSwap.json
 */
export const INTENT_SWAP_ABI = [
  {
    "inputs": [
      {
        "components": [
          {
            "internalType": "bytes32",
            "name": "intentId",
            "type": "bytes32"
          },
          {
            "internalType": "address",
            "name": "tokenIn",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "tokenOut",
            "type": "address"
          },
          {
            "internalType": "uint256",
            "name": "amountIn",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "amountOutMin",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "deadline",
            "type": "uint256"
          },
          {
            "components": [
              {
                "internalType": "address",
                "name": "router",
                "type": "address"
              },
              {
                "internalType": "address",
                "name": "tokenIn",
                "type": "address"
              },
              {
                "internalType": "address",
                "name": "tokenOut",
                "type": "address"
              },
              {
                "internalType": "uint24",
                "name": "fee",
                "type": "uint24"
              },
              {
                "internalType": "bytes",
                "name": "routeData",
                "type": "bytes"
              }
            ],
            "internalType": "struct IntentSwap.RouteHop[]",
            "name": "route",
            "type": "tuple[]"
          }
        ],
        "internalType": "struct IntentSwap.SwapIntent",
        "name": "intent",
        "type": "tuple"
      }
    ],
    "name": "executeSwap",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "amountOut",
        "type": "uint256"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "owner",
        "type": "address"
      }
    ],
    "name": "OwnableInvalidOwner",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      }
    ],
    "name": "OwnableUnauthorizedAccount",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ReentrancyGuardReentrantCall",
    "type": "error"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "token",
        "type": "address"
      }
    ],
    "name": "SafeERC20FailedOperation",
    "type": "error"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "newFee",
        "type": "uint256"
      }
    ],
    "name": "FeeUpdated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": false,
        "internalType": "address",
        "name": "token",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "FeesWithdrawn",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "previousOwner",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "newOwner",
        "type": "address"
      }
    ],
    "name": "OwnershipTransferred",
    "type": "event"
  },
  {
    "inputs": [],
    "name": "renounceOwnership",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "router",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "bool",
        "name": "status",
        "type": "bool"
      }
    ],
    "name": "RouterWhitelisted",
    "type": "event"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "newFee",
        "type": "uint256"
      }
    ],
    "name": "setFee",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "router",
        "type": "address"
      },
      {
        "internalType": "bool",
        "name": "status",
        "type": "bool"
      }
    ],
    "name": "setRouterWhitelist",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "token",
        "type": "address"
      },
      {
        "internalType": "bool",
        "name": "status",
        "type": "bool"
      }
    ],
    "name": "setTokenWhitelist",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "user",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "tokenIn",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "tokenOut",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amountIn",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amountOutMin",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amountOutActual",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "address",
        "name": "router",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "bytes32",
        "name": "intentId",
        "type": "bytes32"
      }
    ],
    "name": "SwapExecuted",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "token",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "bool",
        "name": "status",
        "type": "bool"
      }
    ],
    "name": "TokenWhitelisted",
    "type": "event"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "newOwner",
        "type": "address"
      }
    ],
    "name": "transferOwnership",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "token",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "withdrawFees",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "collectedFees",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "feeBasisPoints",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "token",
        "type": "address"
      }
    ],
    "name": "getCollectedFees",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "router",
        "type": "address"
      }
    ],
    "name": "isRouterWhitelisted",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "token",
        "type": "address"
      }
    ],
    "name": "isTokenWhitelisted",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "MAX_SLIPPAGE_BPS",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "owner",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "whitelistedRouters",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "name": "whitelistedTokens",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  }
]

// ─────────────────────────────────────────────────────────────────
//  Token Registry (HeLa Testnet)
// ─────────────────────────────────────────────────────────────────
export const TOKENS = {
  HLUSD: {
    symbol: 'HLUSD',
    name: 'HeLa USD',
    address: '0x__HLUSD_TOKEN_ADDRESS__', // ← PLACEHOLDER
    decimals: 18,
    logoColor: '#6366f1',
    isNative: true,
  },
  USDC: {
    symbol: 'USDC',
    name: 'USD Coin',
    address: '0x__USDC_TOKEN_ADDRESS__', // ← PLACEHOLDER
    decimals: 6,
    logoColor: '#2775CA',
    isNative: false,
  },
  USDT: {
    symbol: 'USDT',
    name: 'Tether USD',
    address: '0x__USDT_TOKEN_ADDRESS__', // ← PLACEHOLDER
    decimals: 6,
    logoColor: '#26A17B',
    isNative: false,
  },
  WETH: {
    symbol: 'WETH',
    name: 'Wrapped Ether',
    address: '0x__WETH_TOKEN_ADDRESS__', // ← PLACEHOLDER
    decimals: 18,
    logoColor: '#627EEA',
    isNative: false,
  },
  HELA: {
    symbol: 'HELA',
    name: 'HeLa Token',
    address: '0x__HELA_TOKEN_ADDRESS__', // ← PLACEHOLDER
    decimals: 18,
    logoColor: '#a855f7',
    isNative: false,
  },
};

// ─────────────────────────────────────────────────────────────────
//  Mistral AI Configuration  ← ADD YOUR KEY
// ─────────────────────────────────────────────────────────────────

/**
 * @notice Your Mistral AI API key.
 *         Get one at: https://console.mistral.ai/
 *
 * SECURITY: In production, never expose this in frontend code.
 *           Use a backend proxy or environment variable.
 *
 * For local dev: set VITE_MISTRAL_API_KEY in your .env file
 */
export const MISTRAL_API_KEY =
  import.meta.env.VITE_MISTRAL_API_KEY || 'lsNlNok3dbMpwdwTXL6l1TKpOP3JymZ6'; // ← PLACEHOLDER

export const MISTRAL_MODEL = 'mistral-large-latest';

// ─────────────────────────────────────────────────────────────────
//  DEX Router Registry (Whitelisted)
// ─────────────────────────────────────────────────────────────────
export const DEX_ROUTERS = {
  CYTOSWAP: {
    name: 'Cytoswap',
    address: '0x__CYTOSWAP_ROUTER_ADDRESS__', // ← PLACEHOLDER
    type: 'UniswapV2',
    logo: '🔄',
  },
  HELA_DEX: {
    name: 'HeLa DEX',
    address: '0x__HELA_DEX_ROUTER_ADDRESS__', // ← PLACEHOLDER
    type: 'UniswapV3',
    logo: '⚡',
  },
};
