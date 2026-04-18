import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { connectWallet, getCurrentAccount, getNativeBalance, formatAddress } from '../services/blockchainService';
import { switchToHeLaTestnet } from '../services/blockchainService';
import { ethers } from 'ethers';
import { HELA_TESTNET } from '../config/constants';

const WalletContext = createContext(null);

export function WalletProvider({ children }) {
  const [address, setAddress] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [balance, setBalance] = useState('0.00');
  const [chainId, setChainId] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState(null);

  const isCorrectNetwork = chainId === HELA_TESTNET.chainIdDecimal;

  const refreshBalance = useCallback(async (addr, prov) => {
    if (!addr || !prov) return;
    try {
      const bal = await getNativeBalance(addr, prov);
      setBalance(parseFloat(bal).toFixed(4));
    } catch { /* silent */ }
  }, []);

  const connect = useCallback(async () => {
    setIsConnecting(true);
    setError(null);
    try {
      const { provider: prov, signer: sign, address: addr } = await connectWallet();
      setProvider(prov);
      setSigner(sign);
      setAddress(addr);
      const network = await prov.getNetwork();
      setChainId(Number(network.chainId));
      await refreshBalance(addr, prov);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsConnecting(false);
    }
  }, [refreshBalance]);

  const disconnect = useCallback(() => {
    setAddress(null);
    setProvider(null);
    setSigner(null);
    setBalance('0.00');
    setChainId(null);
  }, []);

  // Auto-connect if already authorized
  useEffect(() => {
    const tryAutoConnect = async () => {
      const account = await getCurrentAccount();
      if (account && window.ethereum) {
        try {
          const prov = new ethers.BrowserProvider(window.ethereum);
          const sign = await prov.getSigner();
          const network = await prov.getNetwork();
          setProvider(prov);
          setSigner(sign);
          setAddress(account);
          setChainId(Number(network.chainId));
          await refreshBalance(account, prov);
        } catch { /* silent */ }
      }
    };
    tryAutoConnect();
  }, [refreshBalance]);

  // Listen for account and chain changes
  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = async (accounts) => {
      if (accounts.length === 0) {
        disconnect();
      } else {
        setAddress(accounts[0]);
        if (provider) await refreshBalance(accounts[0], provider);
      }
    };

    const handleChainChanged = (chainIdHex) => {
      setChainId(parseInt(chainIdHex, 16));
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);

    return () => {
      window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
      window.ethereum.removeListener('chainChanged', handleChainChanged);
    };
  }, [provider, disconnect, refreshBalance]);

  return (
    <WalletContext.Provider
      value={{
        address,
        provider,
        signer,
        balance,
        chainId,
        isConnecting,
        isCorrectNetwork,
        error,
        connect,
        disconnect,
        refreshBalance: () => refreshBalance(address, provider),
        formatAddress: () => formatAddress(address),
        switchNetwork: switchToHeLaTestnet,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used within WalletProvider');
  return ctx;
}
