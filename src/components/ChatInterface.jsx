import { useState, useRef, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import {
  Send, Bot, User, Sparkles, ArrowRight,
  Lightbulb, RotateCcw, Loader2, AlertCircle,
} from 'lucide-react';
import { parseIntentWithMistral } from '../services/mistralService';
import { executeSwap } from '../services/blockchainService';
import { useWallet } from '../context/WalletContext';
import SwapSimulator from './SwapSimulator';
import { HELA_TESTNET, MISTRAL_API_KEY } from '../config/constants';
import { Key } from 'lucide-react';

// ─────────────────────────────────────────────────────────────────
//  Example prompts shown to user
// ─────────────────────────────────────────────────────────────────
const EXAMPLE_INTENTS = [
  'Swap 10 HLUSD for USDC',
  'Convert 500 USDC to USDT',
  'Exchange 0.5 WETH to HELA',
  'Buy 100 USDC with HLUSD',
  'Trade 1000 HELA for USDT',
];

// ─────────────────────────────────────────────────────────────────
//  Message types
// ─────────────────────────────────────────────────────────────────
function BotMessage({ content, timestamp, isTyping }) {
  return (
    <div className="chat-message bot">
      <div className="chat-avatar bot-avatar">
        <Bot size={14} />
      </div>
      <div className="chat-bubble bot-bubble">
        {isTyping ? (
          <div className="typing-indicator">
            <span /><span /><span />
          </div>
        ) : (
          <>
            <p dangerouslySetInnerHTML={{ __html: content }} />
            {timestamp && <span className="chat-time">{timestamp}</span>}
          </>
        )}
      </div>
    </div>
  );
}

function UserMessage({ content, timestamp }) {
  return (
    <div className="chat-message user">
      <div className="chat-bubble user-bubble">
        <p>{content}</p>
        {timestamp && <span className="chat-time">{timestamp}</span>}
      </div>
      <div className="chat-avatar user-avatar">
        <User size={14} />
      </div>
    </div>
  );
}

function SystemMessage({ content, type = 'info' }) {
  return (
    <div className={`chat-message system-msg ${type}`}>
      <AlertCircle size={13} />
      <span dangerouslySetInnerHTML={{ __html: content }} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
//  Main Chat Interface
// ─────────────────────────────────────────────────────────────────
export default function ChatInterface() {
  const { address, signer, isCorrectNetwork, connect } = useWallet();
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'bot',
      content: `Hello! I'm your <strong>HeLa AI Swap Agent</strong> powered by Mistral AI. 🌐<br/><br/>
        Tell me what you want to swap in plain English — I'll find the best route and handle everything for you.<br/><br/>
        Try: <em>"Swap 10 HLUSD for USDC"</em>`,
      timestamp: now(),
    },
  ]);

  const [parsedIntent, setParsedIntent] = useState(null);
  const [swapStatus, setSwapStatus] = useState('idle'); // idle | approving | executing | success | error
  const [txHash, setTxHash] = useState(null);
  const [isParsing, setIsParsing] = useState(false);
  const [showSimulator, setShowSimulator] = useState(false);
  const [userApiKey, setUserApiKey] = useState(localStorage.getItem('MISTRAL_API_KEY_LOCAL') || '');
  const [showApiPrompt, setShowApiPrompt] = useState(!MISTRAL_API_KEY || MISTRAL_API_KEY === 'YOUR_MISTRAL_API_KEY_HERE');

  const chatEndRef = useRef(null);
  const inputRef = useRef(null);

  const { register, handleSubmit, reset, setValue, watch, formState: { isValid } } = useForm({
    defaultValues: { intent: '' },
  });

  const intentValue = watch('intent');

  function now() {
    return new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  }

  const addMessage = useCallback((msg) => {
    setMessages(prev => [...prev, { id: Date.now() + Math.random(), ...msg }]);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, showSimulator]);

  // ──────────────────────────────────────────
  //  Handle Intent Submission
  // ──────────────────────────────────────────
  const onSubmit = async ({ intent }) => {
    if (!intent.trim()) return;

    const userText = intent.trim();
    reset();

    // Add user message
    addMessage({ type: 'user', content: userText, timestamp: now() });

    // Typing indicator
    const typingId = Date.now();
    setMessages(prev => [...prev, { id: typingId, type: 'bot', isTyping: true }]);
    setIsParsing(true);
    setParsedIntent(null);
    setShowSimulator(false);
    setSwapStatus('idle');
    setTxHash(null);

    try {
      const result = await parseIntentWithMistral(userText, userApiKey);

      // Remove typing indicator
      setMessages(prev => prev.filter(m => m.id !== typingId));
      setIsParsing(false);

      if (!result.tokenIn || !result.tokenOut || !result.amountIn) {
        addMessage({
          type: 'bot',
          content: `I couldn't understand that swap intent. Could you try phrasing it like:<br/><em>"Swap 10 HLUSD for USDC"</em> or <em>"Convert 500 USDC to USDT"</em>?`,
          timestamp: now(),
        });
        return;
      }

      const engine = result.source === 'mistral' ? 'Mistral AI' : 'Local Engine';
      const apiStatus = '';

      addMessage({
        type: 'bot',
        content: `✅ Intent parsed via <strong>${engine}</strong>! ${apiStatus}<br/><br/>
          Routing <strong>${result.amountIn} ${result.tokenIn}</strong> → <strong>${result.tokenOut}</strong><br/>
          Estimated output: <strong>≈ ${result.totalEstimatedOutput?.toFixed(4)} ${result.tokenOut}</strong><br/>
          Best route via <strong>${result.route?.[0]?.dex || 'Cytoswap'}</strong> (${result.route?.length} hop${result.route?.length > 1 ? 's' : ''})<br/><br/>
          Review the swap details below and confirm when ready. 👇`,
        timestamp: now(),
      });

      setParsedIntent(result);
      setShowSimulator(true);

    } catch (err) {
      setMessages(prev => prev.filter(m => m.id !== typingId));
      setIsParsing(false);
      addMessage({
        type: 'bot',
        content: `⚠️ Error processing intent: <em>${err.message}</em>. Please try again.`,
        timestamp: now(),
      });
    }
  };

  // ──────────────────────────────────────────
  //  Handle Swap Execution
  // ──────────────────────────────────────────
  const handleConfirmSwap = async (slippage) => {
    if (!address) {
      addMessage({
        type: 'bot',
        content: '🔒 Please connect your wallet first to execute the swap.',
        timestamp: now(),
      });
      return;
    }

    if (!isCorrectNetwork) {
      addMessage({
        type: 'bot',
        content: '⚠️ Please switch to <strong>HeLa Testnet</strong> to proceed.',
        timestamp: now(),
      });
      return;
    }

    setSwapStatus('approving');
    addMessage({
      type: 'bot',
      content: '🔐 Requesting token approval from your wallet...',
      timestamp: now(),
    });

    try {
      setSwapStatus('executing');
      addMessage({
        type: 'bot',
        content: '⚡ Submitting swap transaction to HeLa Testnet...',
        timestamp: now(),
      });

      const tx = await executeSwap(parsedIntent, signer, slippage * 100);
      setTxHash(tx.hash);

      addMessage({
        type: 'bot',
        content: `🎉 Transaction submitted!<br/>Hash: <code>${tx.hash.slice(0, 20)}...</code><br/>Waiting for confirmation...`,
        timestamp: now(),
      });

      await tx.wait();
      setSwapStatus('success');

      addMessage({
        type: 'bot',
        content: `✅ Swap confirmed on HeLa Testnet!<br/>
          You received approximately <strong>${parsedIntent.totalEstimatedOutput?.toFixed(4)} ${parsedIntent.tokenOut}</strong>.<br/><br/>
          Want to make another swap? Just type your next intent!`,
        timestamp: now(),
      });

    } catch (err) {
      setSwapStatus('error');
      const msg = err.message?.includes('not configured')
        ? '⚠️ Contract not deployed yet. Update <code>INTENT_SWAP_CONTRACT_ADDRESS</code> in <code>src/config/constants.js</code> after deployment.'
        : `❌ Transaction failed: <em>${err.message}</em>`;

      addMessage({ type: 'bot', content: msg, timestamp: now() });
    }
  };

  const handleCancelSwap = () => {
    setShowSimulator(false);
    setParsedIntent(null);
    setSwapStatus('idle');
    addMessage({
      type: 'bot',
      content: 'Swap cancelled. Type a new intent anytime!',
      timestamp: now(),
    });
  };

  const handleReset = () => {
    setMessages([{
      id: 1,
      type: 'bot',
      content: `Session reset. Ready for a new swap intent! 🚀`,
      timestamp: now(),
    }]);
    setParsedIntent(null);
    setShowSimulator(false);
    setSwapStatus('idle');
    setTxHash(null);
  };

  const handleApiKeyChange = (e) => {
    const key = e.target.value;
    setUserApiKey(key);
    localStorage.setItem('MISTRAL_API_KEY_LOCAL', key);
    if (key.trim()) {
      setShowApiPrompt(false);
    }
  };

  return (
    <div className="chat-interface" id="chat-interface">

      {/* Messages Area */}
      <div className="chat-messages" id="chat-messages">
        {messages.map(msg => {
          if (msg.type === 'user') return <UserMessage key={msg.id} {...msg} />;
          if (msg.type === 'system') return <SystemMessage key={msg.id} {...msg} />;
          return <BotMessage key={msg.id} {...msg} />;
        })}

        {/* Inline Swap Simulator */}
        {showSimulator && parsedIntent && (
          <div className="simulator-wrapper">
            <SwapSimulator
              intent={parsedIntent}
              status={swapStatus}
              txHash={txHash}
              onConfirm={handleConfirmSwap}
              onCancel={handleCancelSwap}
              isExecuting={swapStatus === 'executing' || swapStatus === 'approving'}
              explorerUrl={HELA_TESTNET.blockExplorerUrls[0]}
            />
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Example Intents */}
      {messages.length <= 2 && !showSimulator && (
        <div className="example-intents">
          <div className="examples-label">
            <Lightbulb size={12} />
            <span>Try these examples</span>
          </div>
          <div className="examples-list">
            {EXAMPLE_INTENTS.map((ex, i) => (
              <button
                key={i}
                className="example-chip"
                onClick={() => setValue('intent', ex)}
              >
                <ArrowRight size={10} />
                {ex}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="chat-input-area">
        <div className="chat-input-row">
          <button
            className="reset-btn"
            onClick={handleReset}
            title="Reset conversation"
          >
            <RotateCcw size={15} />
          </button>

          <form onSubmit={handleSubmit(onSubmit)} className="input-form">
            <div className="input-wrapper">
              <Sparkles size={15} className="input-sparkle" />
              <input
                {...register('intent', { required: true, minLength: 3 })}
                ref={(e) => {
                  register('intent').ref(e);
                  inputRef.current = e;
                }}
                type="text"
                placeholder='Type your swap intent... e.g. "Swap 10 HLUSD for USDC"'
                className="chat-input"
                id="chat-input"
                autoComplete="off"
                disabled={isParsing}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit(onSubmit)();
                  }
                }}
              />
            </div>
            <button
              type="submit"
              className="send-btn"
              disabled={isParsing || !intentValue?.trim()}
              id="send-intent-btn"
            >
              {isParsing ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
            </button>
          </form>
        </div>

        {!address && (
          <div className="wallet-prompt">
            <span>Connect your wallet to execute swaps on HeLa Testnet</span>
            <button onClick={connect} className="inline-connect-btn">
              Connect Wallet
            </button>
          </div>
        )}

        {showApiPrompt && !userApiKey && (
          <div className="wallet-prompt" style={{ marginTop: '10px', background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.5)' }}>
            <Key size={14} style={{ color: '#f59e0b', marginRight: '8px' }} />
            <input 
              type="text" 
              placeholder="Enter Mistral API Key to use real AI routing..." 
              value={userApiKey} 
              onChange={handleApiKeyChange}
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                color: 'white',
                outline: 'none',
                fontSize: '14px'
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
