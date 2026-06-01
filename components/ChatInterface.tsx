import React, { useState, useRef, useEffect } from 'react';
import { PatientRecord, ChatMessage } from '../types';
import { chatWithDataset } from '../services/geminiService';
import { Send, Bot, User, Loader2, Sparkles, Trash2 } from 'lucide-react';

interface ChatInterfaceProps {
  data: PatientRecord[];
  activeFilters?: { search: string; block: string };
}

const ChatInterface: React.FC<ChatInterfaceProps> = ({ data, activeFilters }) => {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const DEFAULT_MESSAGE: ChatMessage = {
    id: 'welcome',
    role: 'model',
    text: 'Hello! I am your Shatkarma AI assistant. I can analyze the guest registry for you. Try asking:\n\n• "Who is arriving today?"\n• "List all guests with Special Diet"\n• "How many VIPs in Block 7?"',
    timestamp: new Date()
  };

  // Initialize state from localStorage if available
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem('shatkarma_chat_history');
      if (saved) {
        // Parse and convert timestamp strings back to Date objects
        return JSON.parse(saved).map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        }));
      }
    } catch (e) {
      console.error("Failed to load chat history", e);
    }
    return [DEFAULT_MESSAGE];
  });

  // Save to localStorage whenever messages change
  useEffect(() => {
    localStorage.setItem('shatkarma_chat_history', JSON.stringify(messages));
    
    // Auto-scroll to bottom
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    // Prepare history for API
    const history = messages.map(m => ({
      role: m.role,
      parts: [{ text: m.text }]
    }));

    try {
      const contextInfo = activeFilters ? 
        `The user currently has these filters active in the Guest Registry:\n- Block Filter: ${activeFilters.block}\n- Search Term: "${activeFilters.search}"` 
        : '';

      const responseText = await chatWithDataset(data, userMsg.text, history, contextInfo);
      
      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
        timestamp: new Date()
      };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: "I'm having trouble connecting right now. Please try again.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearChat = () => {
    if (window.confirm("Are you sure you want to clear the chat history?")) {
      setMessages([DEFAULT_MESSAGE]);
      localStorage.removeItem('shatkarma_chat_history');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-[700px] bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden relative">
      {/* Header */}
      <div className="p-5 bg-gradient-to-r from-violet-600 to-indigo-600 text-white flex items-center justify-between shadow-md z-10">
        <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-xl backdrop-blur-md">
                <Sparkles size={20} className="text-yellow-300" />
            </div>
            <div>
                <h3 className="font-bold text-lg leading-tight">Shatkarma AI</h3>
                <p className="text-xs text-indigo-100 opacity-90">Powered by Gemini 1.5</p>
            </div>
        </div>
        <div className="flex items-center gap-3">
            <div className="text-xs bg-black/20 px-3 py-1 rounded-full font-medium hidden sm:block">
                {data.length} Records Active
            </div>
            <button 
                onClick={handleClearChat}
                className="p-2 hover:bg-white/10 rounded-full transition-colors text-indigo-100 hover:text-white"
                title="Clear Chat History"
            >
                <Trash2 size={18} />
            </button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gray-50/50 scroll-smooth" ref={scrollRef}>
        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`flex max-w-[85%] gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              
              <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm border ${msg.role === 'user' ? 'bg-indigo-100 text-indigo-600 border-indigo-200' : 'bg-white text-violet-600 border-violet-100'}`}>
                {msg.role === 'user' ? <User size={18} /> : <Bot size={18} />}
              </div>
              
              <div className={`p-4 rounded-2xl text-sm shadow-sm relative ${
                msg.role === 'user' 
                  ? 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white rounded-tr-none' 
                  : 'bg-white text-gray-800 border border-gray-100 rounded-tl-none'
              }`}>
                <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                <span className={`text-[10px] block mt-2 font-medium ${msg.role === 'user' ? 'text-indigo-200' : 'text-gray-400'}`}>
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          </div>
        ))}
        
        {isLoading && (
           <div className="flex w-full justify-start animate-pulse">
            <div className="flex max-w-[80%] gap-3 flex-row">
              <div className="w-9 h-9 rounded-full flex items-center justify-center bg-white border border-violet-100 text-violet-600 shadow-sm">
                <Bot size={18} />
              </div>
              <div className="bg-white p-4 rounded-2xl rounded-tl-none border border-gray-100 shadow-sm flex items-center gap-3">
                <Loader2 size={18} className="animate-spin text-violet-600" />
                <span className="text-gray-500 text-sm font-medium">Analyzing data...</span>
              </div>
            </div>
           </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-4 bg-white border-t border-gray-100">
        <div className="relative flex items-center gap-2 max-w-4xl mx-auto">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about guests, rooms, therapies..."
            className="flex-1 pl-5 pr-12 py-4 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-gray-50 hover:bg-white transition-all shadow-inner text-sm"
            disabled={isLoading}
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !input.trim()}
            className="absolute right-2 p-2.5 bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-lg hover:shadow-lg hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none transition-all"
          >
            <Send size={18} />
          </button>
        </div>
        <p className="text-center text-[10px] text-gray-400 mt-2">
            AI can make mistakes. Please verify important details in the Guest Registry.
        </p>
      </div>
    </div>
  );
};

export default ChatInterface;