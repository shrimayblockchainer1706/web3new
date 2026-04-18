import { Activity, ExternalLink } from 'lucide-react';
import WalletConnect from './WalletConnect';
import { HELA_TESTNET } from '../config/constants';

export default function Header() {
  return (
    <header className="app-header" id="app-header">
      <div className="header-inner">

        {/* Logo */}
        <div className="header-logo">
          <div className="logo-icon">
            <Activity size={18} />
          </div>
          <div className="logo-text">
            <span className="logo-brand">IntentSwap</span>
            <span className="logo-chain">
              <span className="chain-dot" />
              HeLa Testnet
            </span>
          </div>
        </div>

        {/* Center Nav */}
        <nav className="header-nav">
          <a
            href={HELA_TESTNET.blockExplorerUrls[0]}
            target="_blank"
            rel="noopener noreferrer"
            className="nav-link"
          >
            Explorer <ExternalLink size={11} />
          </a>
          <a
            href="https://helachain.com"
            target="_blank"
            rel="noopener noreferrer"
            className="nav-link"
          >
            HeLa Docs <ExternalLink size={11} />
          </a>
        </nav>

        {/* Right: Wallet */}
        <div className="header-right">
          <div className="network-status">
            <span className="net-dot pulse" />
            <span className="net-label">Chain {HELA_TESTNET.chainIdDecimal}</span>
          </div>
          <WalletConnect />
        </div>
      </div>
    </header>
  );
}
