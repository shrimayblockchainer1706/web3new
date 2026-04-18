import {
  ArrowRight,
  Zap,
  Route,
  TrendingDown,
  Fuel,
  Shield,
  CheckCircle2,
  XCircle,
  Loader2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { useState } from 'react';
import { TOKENS } from '../config/constants';
import { formatAmount } from '../services/blockchainService';

const TOKEN_COLORS = {
  HLUSD: '#6366f1',
  USDC: '#2775CA',
  USDT: '#26A17B',
  WETH: '#627EEA',
  HELA: '#a855f7',
  ETH: '#627EEA',
};

function TokenBadge({ symbol, size = 'md' }) {
  const color = TOKEN_COLORS[symbol] || '#6366f1';
  const sz = size === 'sm' ? 24 : 32;
  return (
    <div
      className="token-badge"
      style={{
        background: `${color}22`,
        border: `1.5px solid ${color}55`,
        color,
        width: sz,
        height: sz,
        fontSize: size === 'sm' ? 9 : 11,
      }}
    >
      {symbol?.slice(0, 4)}
    </div>
  );
}

function ConfidenceBar({ value }) {
  const color = value >= 85 ? '#22c55e' : value >= 65 ? '#f59e0b' : '#ef4444';
  return (
    <div className="confidence-bar-wrapper">
      <div className="confidence-bar-track">
        <div
          className="confidence-bar-fill"
          style={{ width: `${value}%`, background: color }}
        />
      </div>
      <span style={{ color }} className="confidence-value">{value}%</span>
    </div>
  );
}

export default function SwapSimulator({
  intent,
  status,
  txHash,
  onConfirm,
  onCancel,
  isExecuting,
  explorerUrl,
}) {
  const [showRoute, setShowRoute] = useState(true);
  const [slippage, setSlippage] = useState(intent?.slippageBps / 100 || 0.5);
  const [customSlippage, setCustomSlippage] = useState('');

  if (!intent) return null;

  const { tokenIn, tokenOut, amountIn, totalEstimatedOutput, totalPriceImpact,
    estimatedGas, route, confidence, reasoning, source } = intent;

  const minReceived = (totalEstimatedOutput * ((10000 - (slippage * 100)) / 10000)).toFixed(6);
  const isHighImpact = totalPriceImpact > 1;
  const isVeryHighImpact = totalPriceImpact > 3;

  const SLIPPAGE_PRESETS = [0.1, 0.5, 1.0];

  return (
    <div className="swap-simulator" id="swap-simulator">

      {/* Header */}
      <div className="sim-header">
        <div className="sim-title">
          <Zap size={16} className="text-accent" />
          <span>Swap Preview</span>
          <span className={`sim-source-badge ${source === 'mistral' ? 'ai' : 'local'}`}>
            {source === 'mistral' ? '✦ Mistral AI' : '⚡ Local Engine'}
          </span>
        </div>
        {status === 'idle' && (
          <button className="sim-close-btn" onClick={onCancel} title="Cancel">
            <XCircle size={16} />
          </button>
        )}
      </div>

      {/* Token Flow */}
      <div className="token-flow">
        <div className="token-flow-side">
          <TokenBadge symbol={tokenIn} />
          <div className="token-flow-detail">
            <span className="token-flow-amount">{formatAmount(amountIn, 6)}</span>
            <span className="token-flow-symbol">{tokenIn}</span>
          </div>
        </div>

        <div className="token-flow-arrow">
          <ArrowRight size={20} />
        </div>

        <div className="token-flow-side right">
          <div className="token-flow-detail right">
            <span className="token-flow-amount highlight">{formatAmount(totalEstimatedOutput, 6)}</span>
            <span className="token-flow-symbol">{tokenOut}</span>
          </div>
          <TokenBadge symbol={tokenOut} />
        </div>
      </div>

      {/* AI Confidence */}
      <div className="sim-section">
        <div className="sim-row">
          <span className="sim-label">
            <Shield size={12} />
            AI Confidence
          </span>
          <ConfidenceBar value={confidence} />
        </div>
        {reasoning && (
          <div className="sim-reasoning">
            <Info size={11} />
            <span>{reasoning}</span>
          </div>
        )}
      </div>

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <TrendingDown size={13} />
          <span className="stat-label">Price Impact</span>
          <span className={`stat-value ${isVeryHighImpact ? 'danger' : isHighImpact ? 'warn' : 'safe'}`}>
            {totalPriceImpact?.toFixed(2)}%
          </span>
        </div>
        <div className="stat-card">
          <Fuel size={13} />
          <span className="stat-label">Network Fee</span>
          <span className="stat-value">{estimatedGas}</span>
        </div>
        <div className="stat-card">
          <Route size={13} />
          <span className="stat-label">Route Hops</span>
          <span className="stat-value">{route?.length || 1}</span>
        </div>
        <div className="stat-card">
          <CheckCircle2 size={13} />
          <span className="stat-label">Min. Received</span>
          <span className="stat-value">{formatAmount(minReceived, 4)} {tokenOut}</span>
        </div>
      </div>

      {/* Slippage */}
      <div className="sim-section">
        <div className="sim-section-label">Slippage Tolerance</div>
        <div className="slippage-controls">
          {SLIPPAGE_PRESETS.map(s => (
            <button
              key={s}
              className={`slippage-btn ${slippage === s ? 'active' : ''}`}
              onClick={() => { setSlippage(s); setCustomSlippage(''); }}
            >
              {s}%
            </button>
          ))}
          <input
            type="number"
            placeholder="Custom"
            className="slippage-input"
            value={customSlippage}
            min="0.01"
            max="50"
            step="0.1"
            onChange={e => {
              setCustomSlippage(e.target.value);
              if (e.target.value) setSlippage(parseFloat(e.target.value));
            }}
          />
        </div>
      </div>

      {/* Route Details */}
      <div className="route-section">
        <button
          className="route-toggle"
          onClick={() => setShowRoute(!showRoute)}
        >
          <Route size={13} />
          <span>Route Details</span>
          {showRoute ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>

        {showRoute && route && (
          <div className="route-hops">
            {route.map((hop, i) => (
              <div key={i} className="route-hop">
                <TokenBadge symbol={hop.tokenIn} size="sm" />
                <div className="hop-connector">
                  <div className="hop-line" />
                  <div className="hop-dex-badge">
                    <span>{hop.dex}</span>
                    <span className="hop-fee">{(hop.fee / 10000).toFixed(2)}%</span>
                  </div>
                  <div className="hop-line" />
                </div>
                <TokenBadge symbol={hop.tokenOut} size="sm" />
                <span className="hop-out">≈ {formatAmount(hop.estimatedOutput, 4)} {hop.tokenOut}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Warnings */}
      {isHighImpact && (
        <div className={`impact-warning ${isVeryHighImpact ? 'high' : 'medium'}`}>
          <AlertTriangle size={14} />
          <span>
            {isVeryHighImpact
              ? 'Very high price impact! You may receive significantly less than expected.'
              : 'Price impact above 1%. Consider splitting the trade.'}
          </span>
        </div>
      )}

      {/* Status / Actions */}
      {status === 'idle' && (
        <div className="sim-actions">
          <button className="sim-cancel-btn" onClick={onCancel}>
            Cancel
          </button>
          <button
            className="sim-confirm-btn"
            onClick={() => onConfirm(slippage)}
            id="confirm-swap-btn"
          >
            <Zap size={15} />
            Confirm & Execute Swap
          </button>
        </div>
      )}

      {status === 'approving' && (
        <div className="sim-status pending">
          <Loader2 size={18} className="spin" />
          <span>Approving token spend...</span>
        </div>
      )}

      {status === 'executing' && (
        <div className="sim-status pending">
          <Loader2 size={18} className="spin" />
          <span>Executing swap on HeLa Testnet...</span>
        </div>
      )}

      {status === 'success' && (
        <div className="sim-status success">
          <CheckCircle2 size={18} />
          <div className="status-detail">
            <span>Swap successful!</span>
            {txHash && (
              <a
                href={`${explorerUrl}/tx/${txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="tx-link"
              >
                View Transaction <ExternalLink size={11} />
              </a>
            )}
          </div>
        </div>
      )}

      {status === 'error' && (
        <div className="sim-status error">
          <XCircle size={18} />
          <span>Transaction failed. Please try again.</span>
        </div>
      )}
    </div>
  );
}
