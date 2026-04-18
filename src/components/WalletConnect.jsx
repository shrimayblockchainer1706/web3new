import { useState } from 'react';
import { useWallet } from '../context/WalletContext';
import { Wallet, ChevronDown, LogOut, AlertTriangle, Loader2, ExternalLink } from 'lucide-react';
import { HELA_TESTNET } from '../config/constants';

export default function WalletConnect() {
  const {
    address,
    balance,
    isConnecting,
    isCorrectNetwork,
    chainId,
    connect,
    disconnect,
    formatAddress,
    switchNetwork,
    error,
  } = useWallet();

  const [showDropdown, setShowDropdown] = useState(false);

  if (!address) {
    return (
      <button
        onClick={connect}
        disabled={isConnecting}
        className="connect-btn"
        id="connect-wallet-btn"
      >
        {isConnecting ? (
          <>
            <Loader2 size={16} className="spin" />
            <span>Connecting...</span>
          </>
        ) : (
          <>
            <Wallet size={16} />
            <span>Connect Wallet</span>
          </>
        )}
      </button>
    );
  }

  return (
    <div className="wallet-connected-wrapper">
      {!isCorrectNetwork && (
        <button
          onClick={switchNetwork}
          className="wrong-network-btn"
          title={`Connected to chain ${chainId}. Click to switch to HeLa Testnet`}
        >
          <AlertTriangle size={14} />
          <span>Wrong Network</span>
        </button>
      )}

      <div className="wallet-dropdown-container">
        <button
          className="wallet-address-btn"
          onClick={() => setShowDropdown(!showDropdown)}
          id="wallet-address-btn"
        >
          <div className="wallet-avatar">
            {address.slice(2, 4).toUpperCase()}
          </div>
          <div className="wallet-info">
            <span className="wallet-addr">{formatAddress()}</span>
            <span className="wallet-balance">{balance} HLUSD</span>
          </div>
          <ChevronDown size={14} className={`chevron ${showDropdown ? 'open' : ''}`} />
        </button>

        {showDropdown && (
          <div className="wallet-dropdown" id="wallet-dropdown">
            <div className="wallet-dropdown-header">
              <div className="wallet-full-addr">{address}</div>
              <div className="wallet-network-badge">
                <span className={`network-dot ${isCorrectNetwork ? 'connected' : 'disconnected'}`} />
                {isCorrectNetwork ? HELA_TESTNET.chainName : `Chain ${chainId}`}
              </div>
            </div>

            <div className="wallet-dropdown-balance">
              <span className="balance-label">Balance</span>
              <span className="balance-value">{balance} HLUSD</span>
            </div>

            <div className="wallet-dropdown-actions">
              <a
                href={`${HELA_TESTNET.blockExplorerUrls[0]}/address/${address}`}
                target="_blank"
                rel="noopener noreferrer"
                className="dropdown-action-btn"
              >
                <ExternalLink size={13} />
                <span>View Explorer</span>
              </a>
              <button
                onClick={() => { disconnect(); setShowDropdown(false); }}
                className="dropdown-action-btn danger"
                id="disconnect-wallet-btn"
              >
                <LogOut size={13} />
                <span>Disconnect</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
