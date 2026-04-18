// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title IntentSwap
 * @dev Intent-based token swap contract for HeLa Blockchain.
 *      Accepts pre-computed routes (from AI agent) and executes swaps
 *      through whitelisted DEX routers only.
 *
 * Deployment Target: HeLa Testnet (Chain ID: 666888)
 * RPC: https://testnet-rpc.helachain.com
 */
contract IntentSwap is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ─────────────────────────────────────────────────────
    //  Events
    // ─────────────────────────────────────────────────────
    event SwapExecuted(
        address indexed user,
        address indexed tokenIn,
        address indexed tokenOut,
        uint256 amountIn,
        uint256 amountOutMin,
        uint256 amountOutActual,
        address router,
        bytes32 intentId
    );
    event RouterWhitelisted(address indexed router, bool status);
    event TokenWhitelisted(address indexed token, bool status);
    event FeeUpdated(uint256 newFee);
    event FeesWithdrawn(address token, uint256 amount);

    // ─────────────────────────────────────────────────────
    //  State
    // ─────────────────────────────────────────────────────

    /// @notice Whitelisted DEX routers (e.g., Cytoswap)
    mapping(address => bool) public whitelistedRouters;

    /// @notice Whitelisted tokens allowed for swapping
    mapping(address => bool) public whitelistedTokens;

    /// @notice Protocol fee in basis points (e.g., 30 = 0.30%)
    uint256 public feeBasisPoints = 30;

    /// @notice Maximum slippage allowed in basis points (e.g., 500 = 5%)
    uint256 public constant MAX_SLIPPAGE_BPS = 500;

    /// @notice Collected fees per token
    mapping(address => uint256) public collectedFees;

    // ─────────────────────────────────────────────────────
    //  Structs
    // ─────────────────────────────────────────────────────

    /**
     * @dev Represents a single hop in the swap route.
     *      Populated by the AI routing engine off-chain.
     */
    struct RouteHop {
        address router;       // DEX router address for this hop
        address tokenIn;      // Token going into this hop
        address tokenOut;     // Token coming out of this hop
        uint24  fee;          // Pool fee tier (e.g., 3000 = 0.3%)
        bytes   routeData;    // Encoded extra route data (pool address, etc.)
    }

    /**
     * @dev Full swap intent passed from the frontend AI agent.
     */
    struct SwapIntent {
        bytes32   intentId;       // Unique ID from the AI agent
        address   tokenIn;        // Input token address
        address   tokenOut;       // Final output token address
        uint256   amountIn;       // Exact input amount (in tokenIn units)
        uint256   amountOutMin;   // Minimum acceptable output (slippage guard)
        uint256   deadline;       // Unix timestamp deadline
        RouteHop[] route;         // Ordered list of hops from AI router
    }

    // ─────────────────────────────────────────────────────
    //  Constructor
    // ─────────────────────────────────────────────────────

    constructor() Ownable(msg.sender) {}

    // ─────────────────────────────────────────────────────
    //  External: Swap Entry Point
    // ─────────────────────────────────────────────────────

    /**
     * @notice Execute a token swap using an AI-generated route.
     * @dev    Only performs token swaps. Does not hold funds after execution.
     *         The AI agent computes the best route off-chain and passes it here.
     *         Each hop is executed sequentially through whitelisted routers.
     *
     * @param intent  The full SwapIntent struct with route and parameters.
     */
    function executeSwap(SwapIntent calldata intent)
        external
        nonReentrant
        returns (uint256 amountOut)
    {
        // ── Validations ──
        require(intent.deadline >= block.timestamp, "IntentSwap: Deadline passed");
        require(intent.amountIn > 0, "IntentSwap: Zero amount");
        require(intent.route.length > 0, "IntentSwap: Empty route");
        require(
            whitelistedTokens[intent.tokenIn],
            "IntentSwap: TokenIn not whitelisted"
        );
        require(
            whitelistedTokens[intent.tokenOut],
            "IntentSwap: TokenOut not whitelisted"
        );

        // ── Calculate fee and net amount ──
        uint256 feeAmount = (intent.amountIn * feeBasisPoints) / 10_000;
        uint256 netAmountIn = intent.amountIn - feeAmount;

        // ── Pull tokens from user ──
        IERC20(intent.tokenIn).safeTransferFrom(
            msg.sender,
            address(this),
            intent.amountIn
        );

        // ── Collect protocol fee ──
        collectedFees[intent.tokenIn] += feeAmount;

        // ── Execute route hops ──
        uint256 currentAmount = netAmountIn;
        address currentToken = intent.tokenIn;

        for (uint256 i = 0; i < intent.route.length; i++) {
            RouteHop calldata hop = intent.route[i];

            require(
                whitelistedRouters[hop.router],
                "IntentSwap: Router not whitelisted"
            );
            require(
                hop.tokenIn == currentToken,
                "IntentSwap: Route token mismatch"
            );

            // Approve router to spend current token
            IERC20(currentToken).forceApprove(hop.router, currentAmount);

            // Execute the hop via the router
            uint256 balanceBefore = IERC20(hop.tokenOut).balanceOf(address(this));

            _executeHop(hop, currentAmount);

            uint256 balanceAfter = IERC20(hop.tokenOut).balanceOf(address(this));
            currentAmount = balanceAfter - balanceBefore;
            currentToken = hop.tokenOut;
        }

        amountOut = currentAmount;

        // ── Slippage check ──
        require(
            amountOut >= intent.amountOutMin,
            "IntentSwap: Slippage exceeded"
        );

        // ── Send output tokens to user ──
        IERC20(intent.tokenOut).safeTransfer(msg.sender, amountOut);

        emit SwapExecuted(
            msg.sender,
            intent.tokenIn,
            intent.tokenOut,
            intent.amountIn,
            intent.amountOutMin,
            amountOut,
            intent.route[0].router,
            intent.intentId
        );

        return amountOut;
    }

    // ─────────────────────────────────────────────────────
    //  Internal: Execute Single Hop
    // ─────────────────────────────────────────────────────

    /**
     * @dev Executes a single swap hop through a DEX router.
     *      Uses a low-level call with ABI-encoded data from the route.
     *      The routeData must encode the exact calldata for the router.
     */
    function _executeHop(RouteHop calldata hop, uint256 amountIn) internal {
        // Build calldata: router-specific swap call is encoded in hop.routeData
        // The AI agent pre-encodes this based on the DEX type (Uniswap V2/V3, etc.)
        (bool success, ) = hop.router.call(hop.routeData);
        require(success, "IntentSwap: Hop execution failed");
    }

    // ─────────────────────────────────────────────────────
    //  Admin: Whitelist Management
    // ─────────────────────────────────────────────────────

    /**
     * @notice Add or remove a DEX router from the whitelist.
     * @param router  Router contract address.
     * @param status  True to whitelist, false to remove.
     */
    function setRouterWhitelist(address router, bool status) external onlyOwner {
        require(router != address(0), "IntentSwap: Zero address");
        whitelistedRouters[router] = status;
        emit RouterWhitelisted(router, status);
    }

    /**
     * @notice Add or remove a token from the whitelist.
     * @param token   ERC20 token address.
     * @param status  True to whitelist, false to remove.
     */
    function setTokenWhitelist(address token, bool status) external onlyOwner {
        require(token != address(0), "IntentSwap: Zero address");
        whitelistedTokens[token] = status;
        emit TokenWhitelisted(token, status);
    }

    /**
     * @notice Update the protocol fee in basis points.
     * @param newFee  New fee in BPS (max 100 = 1%).
     */
    function setFee(uint256 newFee) external onlyOwner {
        require(newFee <= 100, "IntentSwap: Fee too high");
        feeBasisPoints = newFee;
        emit FeeUpdated(newFee);
    }

    /**
     * @notice Withdraw collected protocol fees.
     * @param token   Token address to withdraw.
     * @param amount  Amount to withdraw.
     */
    function withdrawFees(address token, uint256 amount) external onlyOwner {
        require(amount <= collectedFees[token], "IntentSwap: Insufficient fees");
        collectedFees[token] -= amount;
        IERC20(token).safeTransfer(owner(), amount);
        emit FeesWithdrawn(token, amount);
    }

    // ─────────────────────────────────────────────────────
    //  View Helpers
    // ─────────────────────────────────────────────────────

    /**
     * @notice Check if a router is whitelisted.
     */
    function isRouterWhitelisted(address router) external view returns (bool) {
        return whitelistedRouters[router];
    }

    /**
     * @notice Check if a token is whitelisted.
     */
    function isTokenWhitelisted(address token) external view returns (bool) {
        return whitelistedTokens[token];
    }

    /**
     * @notice Get collected fee balance for a token.
     */
    function getCollectedFees(address token) external view returns (uint256) {
        return collectedFees[token];
    }
}
