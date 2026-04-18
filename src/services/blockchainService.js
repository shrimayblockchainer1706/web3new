import { ethers } from 'ethers';
import {
  HELA_TESTNET,
  INTENT_SWAP_CONTRACT_ADDRESS,
  INTENT_SWAP_ABI,
  TOKENS,
} from '../config/constants';

// ─────────────────────────────────────────────────────────────────
//  Wallet & Chain Helpers
// ─────────────────────────────────────────────────────────────────

/**
 * Connect MetaMask and switch/add the HeLa Testnet.
 * @returns {{ provider, signer, address }} — ethers v6 objects
 */
export async function connectWallet() {
  if (!window.ethereum) {
    throw new Error('MetaMask not detected. Please install MetaMask.');
  }

  const provider = new ethers.BrowserProvider(window.ethereum);

  // Request accounts
  await provider.send('eth_requestAccounts', []);

  // Switch or add HeLa Testnet
  await switchToHeLaTestnet();

  const signer = await provider.getSigner();
  const address = await signer.getAddress();

  return { provider, signer, address };
}

/**
 * Switch MetaMask to HeLa Testnet, adding it if not already present.
 */
export async function switchToHeLaTestnet() {
  try {
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: HELA_TESTNET.chainId }],
    });
  } catch (switchError) {
    // Chain not added yet — add it
    if (switchError.code === 4902) {
      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [
          {
            chainId: HELA_TESTNET.chainId,
            chainName: HELA_TESTNET.chainName,
            nativeCurrency: HELA_TESTNET.nativeCurrency,
            rpcUrls: HELA_TESTNET.rpcUrls,
            blockExplorerUrls: HELA_TESTNET.blockExplorerUrls,
          },
        ],
      });
    } else {
      throw switchError;
    }
  }
}

/**
 * Get the current connected account address.
 * @returns {string|null}
 */
export async function getCurrentAccount() {
  if (!window.ethereum) return null;
  const accounts = await window.ethereum.request({ method: 'eth_accounts' });
  return accounts[0] || null;
}

/**
 * Get the native HLUSD balance for an address.
 * @param {string} address
 * @param {ethers.BrowserProvider} provider
 * @returns {string} Formatted balance
 */
export async function getNativeBalance(address, provider) {
  const balance = await provider.getBalance(address);
  return ethers.formatEther(balance);
}

/**
 * Get ERC-20 token balance.
 * @param {string} tokenAddress
 * @param {string} walletAddress
 * @param {ethers.BrowserProvider} provider
 * @param {number} decimals
 * @returns {string} Formatted balance
 */
export async function getTokenBalance(tokenAddress, walletAddress, provider, decimals = 18) {
  if (!tokenAddress || tokenAddress.includes('__')) return '0.00';
  try {
    const erc20Abi = [
      'function balanceOf(address) view returns (uint256)',
      'function decimals() view returns (uint8)',
    ];
    const contract = new ethers.Contract(tokenAddress, erc20Abi, provider);
    const balance = await contract.balanceOf(walletAddress);
    return ethers.formatUnits(balance, decimals);
  } catch {
    return '0.00';
  }
}

// ─────────────────────────────────────────────────────────────────
//  ERC-20 Approval
// ─────────────────────────────────────────────────────────────────

/**
 * Approve the IntentSwap contract to spend a token.
 * @param {string} tokenAddress
 * @param {ethers.Signer} signer
 * @param {BigInt} amount - in wei
 * @returns {ethers.TransactionResponse}
 */
export async function approveToken(tokenAddress, signer, amount) {
  const erc20Abi = [
    'function approve(address spender, uint256 amount) returns (bool)',
    'function allowance(address owner, address spender) view returns (uint256)',
  ];

  const tokenContract = new ethers.Contract(tokenAddress, erc20Abi, signer);

  // Check existing allowance
  const owner = await signer.getAddress();
  const currentAllowance = await tokenContract.allowance(owner, INTENT_SWAP_CONTRACT_ADDRESS);

  if (currentAllowance >= amount) {
    return null; // Already approved
  }

  const tx = await tokenContract.approve(INTENT_SWAP_CONTRACT_ADDRESS, amount);
  await tx.wait();
  return tx;
}

// ─────────────────────────────────────────────────────────────────
//  Swap Execution
// ─────────────────────────────────────────────────────────────────

/**
 * Execute a swap using the IntentSwap contract.
 * Converts the AI-generated route JSON into the on-chain SwapIntent struct.
 *
 * @param {Object} parsedIntent — Output from Mistral AI / fallback parser
 * @param {ethers.Signer} signer
 * @param {number} slippageBps — Override slippage in BPS
 * @returns {ethers.TransactionResponse}
 */
export async function executeSwap(parsedIntent, signer, slippageBps = 50) {
  const isPlaceholderContract =
    !INTENT_SWAP_CONTRACT_ADDRESS ||
    INTENT_SWAP_CONTRACT_ADDRESS.includes('__');

  if (isPlaceholderContract) {
    throw new Error(
      'Contract address not configured. Update INTENT_SWAP_CONTRACT_ADDRESS in src/config/constants.js'
    );
  }

  const tokenInConfig = TOKENS[parsedIntent.tokenIn];
  const tokenOutConfig = TOKENS[parsedIntent.tokenOut];

  if (!tokenInConfig || !tokenOutConfig) {
    throw new Error('Unknown token in swap intent');
  }

  // Convert amounts to BigInt (wei)
  const amountInWei = ethers.parseUnits(
    String(parsedIntent.amountIn),
    tokenInConfig.decimals
  );

  const estimatedOut = parsedIntent.totalEstimatedOutput;
  const slippageMultiplier = (10000 - slippageBps) / 10000;
  const amountOutMinWei = ethers.parseUnits(
    (estimatedOut * slippageMultiplier).toFixed(tokenOutConfig.decimals),
    tokenOutConfig.decimals
  );

  // Build on-chain route hops from AI route JSON
  const routeHops = parsedIntent.route.map(hop => ({
    router: hop.router,
    tokenIn: TOKENS[hop.tokenIn]?.address || hop.tokenIn,
    tokenOut: TOKENS[hop.tokenOut]?.address || hop.tokenOut,
    fee: hop.fee || 3000,
    routeData: hop.routeData || '0x',
  }));

  // Generate unique intent ID
  const intentId = ethers.keccak256(
    ethers.toUtf8Bytes(`${Date.now()}-${parsedIntent.tokenIn}-${parsedIntent.tokenOut}`)
  );

  // Deadline: 20 minutes from now
  const deadline = Math.floor(Date.now() / 1000) + 20 * 60;

  const swapIntent = {
    intentId,
    tokenIn: tokenInConfig.address,
    tokenOut: tokenOutConfig.address,
    amountIn: amountInWei,
    amountOutMin: amountOutMinWei,
    deadline,
    route: routeHops,
  };

  // Step 1: Approve
  await approveToken(tokenInConfig.address, signer, amountInWei);

  // Step 2: Execute swap
  const contract = new ethers.Contract(INTENT_SWAP_CONTRACT_ADDRESS, INTENT_SWAP_ABI, signer);
  const tx = await contract.executeSwap(swapIntent);

  return tx;
}

/**
 * Format a wallet address to short form.
 * @param {string} address
 * @returns {string}
 */
export function formatAddress(address) {
  if (!address) return '';
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

/**
 * Format a number with commas and fixed decimal places.
 * @param {number|string} value
 * @param {number} decimals
 * @returns {string}
 */
export function formatAmount(value, decimals = 4) {
  const num = parseFloat(value);
  if (isNaN(num)) return '0.00';
  if (num === 0) return '0.00';
  if (num < 0.0001) return '<0.0001';
  return num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: decimals,
  });
}
