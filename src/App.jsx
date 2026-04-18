import { WalletProvider } from './context/WalletContext';
import Header from './components/Header';
import ChatInterface from './components/ChatInterface';

export default function App() {
  return (
    <WalletProvider>
      <div className="app-root">
        {/* Animated background */}
        <div className="bg-gradient" aria-hidden="true" />
        <div className="bg-grid" aria-hidden="true" />
        <div className="bg-orb orb-1" aria-hidden="true" />
        <div className="bg-orb orb-2" aria-hidden="true" />
        <div className="bg-orb orb-3" aria-hidden="true" />

        <Header />

        <main className="app-main">
          <div className="main-content">

            {/* Page Heading */}
            <div className="hero-section">
              <div className="hero-badge">
                <span className="badge-dot" />
                Powered by Mistral AI + HeLa Blockchain
              </div>
              <h1 className="hero-title">
                Swap Tokens with
                <span className="gradient-text"> Natural Language</span>
              </h1>
              <p className="hero-subtitle">
                Type your intent in plain English. Our AI agent finds the optimal route,
                simulates the trade, and executes it on HeLa Testnet — all in one conversation.
              </p>
            </div>

            {/* Chat */}
            <ChatInterface />

          </div>
        </main>

        <footer className="app-footer">
          <span>IntentSwap © 2025 — Built on HeLa Blockchain</span>
          <span className="footer-sep">·</span>
          <span>Chain ID: 666888</span>
          <span className="footer-sep">·</span>
          <a href="https://testnet-rpc.helachain.com" target="_blank" rel="noopener noreferrer">
            RPC Endpoint
          </a>
        </footer>
      </div>
    </WalletProvider>
  );
}
