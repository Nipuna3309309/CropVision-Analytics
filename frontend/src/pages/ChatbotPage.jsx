import { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import './ChatbotPage.css'

const API = 'http://localhost:8001/api'

const SUGGESTIONS = [
  'Which region has the highest average yield?',
  'How does fertilizer affect crop yield?',
  'What is the best soil type for growing crops?',
  'Compare irrigated vs non-irrigated yields',
  'How does weather impact production?',
  'What factors influence yield the most?',
  'Show me rainfall vs yield correlation',
  'Which crop has the shortest harvest time?',
]

export default function ChatbotPage({ onNavigate }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Hello! I\'m **CropVision AI** 🌾, your intelligent analytics assistant. I can help you explore and understand the crop yield dataset.\n\nTry asking me about regions, crops, soil types, weather impact, or fertilizer effects!',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const chatEndRef = useRef(null)

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => { scrollToBottom() }, [messages])

  const handleSend = async (text) => {
    const query = text || input
    if (!query.trim() || loading) return

    const userMsg = {
      role: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const res = await axios.post(`${API}/chat`, { message: query })
      const data = res.data

      const aiMsg = {
        role: 'assistant',
        content: data.response,
        suggested_chart: data.suggested_chart,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }
      setMessages(prev => [...prev, aiMsg])
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Sorry, I\'m having trouble connecting to the analytics server. Please make sure the backend is running on port 8001.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }])
    }
    setLoading(false)
  }

  // Simple markdown-like formatting
  const formatContent = (text) => {
    if (!text) return ''
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br/>')
  }

  const PAGE_LABELS = {
    'dashboard': '📊 Dashboard',
    'yield-analytics': '📈 Yield Analytics',
    'comparison': '⚖️ Comparison',
    'data-table': '📋 Data Table',
  }

  return (
    <div className="chatbot-page" id="chatbot-page">
      <div className="chat-container glass-card">
        {/* Header */}
        <div className="chat-header-bar">
          <div className="chat-header-left">
            <div className="chat-avatar">🤖</div>
            <div>
              <h2>CropVision AI</h2>
              <p>Intelligent Analytics Assistant</p>
            </div>
          </div>
          <div className="chat-status-indicator">
            <span className="chat-status-dot" />
            Online
          </div>
        </div>

        {/* Messages */}
        <div className="chat-messages-area">
          {messages.map((msg, i) => (
            <div key={i} className={`chat-msg-row ${msg.role}`}>
              <div className={`chat-msg-bubble ${msg.role}`}>
                <div className="chat-msg-content" dangerouslySetInnerHTML={{ __html: formatContent(msg.content) }} />
                
                {msg.suggested_chart && msg.role === 'assistant' && (
                  <button
                    className="chat-navigate-btn"
                    onClick={() => onNavigate && onNavigate(msg.suggested_chart)}
                  >
                    {PAGE_LABELS[msg.suggested_chart] || '📊 View'} →
                  </button>
                )}

                <span className="chat-msg-time">{msg.timestamp}</span>
              </div>
            </div>
          ))}

          {loading && (
            <div className="chat-msg-row assistant">
              <div className="chat-msg-bubble assistant chat-typing">
                <span className="typing-dot" />
                <span className="typing-dot" />
                <span className="typing-dot" />
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Suggestions */}
        {messages.length <= 1 && (
          <div className="chat-suggestions">
            <p className="chat-suggestions-label">💡 Suggested questions:</p>
            <div className="chat-suggestion-pills">
              {SUGGESTIONS.map((s, i) => (
                <button key={i} className="chat-pill" onClick={() => handleSend(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="chat-input-bar">
          <input
            type="text"
            placeholder="Ask about crop yield data..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSend()}
            disabled={loading}
            id="chat-input"
          />
          <button className="chat-send" onClick={() => handleSend()} disabled={!input.trim() || loading} id="chat-send-btn">
            {loading ? '⏳' : '➤'}
          </button>
        </div>
      </div>
    </div>
  )
}
