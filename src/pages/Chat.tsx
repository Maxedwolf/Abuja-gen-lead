import React from 'react';
import { 
  MessageSquare, 
  Send, 
  Sparkles, 
  Loader2, 
  Search, 
  MapPin,
  Bot,
  User as UserIcon,
  CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from '@google/genai';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  type?: 'search' | 'text';
}

export default function Chat() {
  const { user } = useAuth();
  const [messages, setMessages] = React.useState<Message[]>([
    { role: 'assistant', content: "Hello! I'm your LeadGen Abuja assistant. Type something like 'Search for salons in Wuse' to find new business leads." }
  ]);
  const [input, setInput] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [searching, setSearching] = React.useState(false);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) throw new Error('Gemini API key is missing');
      
      const ai = new GoogleGenAI({ apiKey });
      const model = 'gemini-3-flash-preview';

      // Use Gemini to parse the search intent
      const prompt = `The user said: "${userMsg}". 
      Is the user asking to search for business leads? 
      If yes, extract the business category and the city/area in Abuja.
      Respond ONLY with a JSON object like: {"isSearch": true, "category": "salon", "city": "Wuse"}
      If no, respond with: {"isSearch": false, "reply": "Your helpful reply here"}`;

      const response = await ai.models.generateContent({
        model,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          responseMimeType: "application/json"
        }
      });

      const result = JSON.parse(response.text || '{}');

      if (result.isSearch) {
        setSearching(true);
        setMessages(prev => [...prev, { role: 'assistant', content: `Searching for ${result.category} in ${result.city}...`, type: 'search' }]);
        
        // Call the backend scraper
        const scrapeRes = await axios.post('/api/scrape', {
          query: result.category,
          city: result.city
        });

        const leads = scrapeRes.data.leads;
        
        // Save leads to Firestore
        for (const lead of leads) {
          await addDoc(collection(db, 'leads'), {
            ...lead,
            ownerUid: user?.uid,
            createdAt: serverTimestamp()
          });
        }

        setMessages(prev => [...prev, { 
          role: 'assistant', 
          content: `Found ${leads.length} ${result.category} businesses in ${result.city} without websites. I've added them to your Leads page.`,
          type: 'text'
        }]);
        setSearching(false);
      } else {
        setMessages(prev => [...prev, { role: 'assistant', content: result.reply || "I'm not sure how to help with that. Try asking me to search for businesses." }]);
      }
    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => [...prev, { role: 'assistant', content: "Sorry, I encountered an error. Please try again." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-[calc(100vh-120px)] flex flex-col bg-[#111] border border-[#222] rounded-3xl overflow-hidden shadow-2xl">
      <div className="p-6 border-b border-[#222] flex items-center justify-between bg-[#1a1a1a]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gold/10 rounded-xl flex items-center justify-center text-gold">
            <Bot size={24} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">AI LeadGen Assistant</h3>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-xs text-green-500 font-bold uppercase tracking-wider">Online</span>
            </div>
          </div>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 scroll-smooth">
        <AnimatePresence initial={false}>
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`flex gap-3 max-w-[80%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  msg.role === 'user' ? 'bg-gold text-black' : 'bg-[#222] text-gold'
                }`}>
                  {msg.role === 'user' ? <UserIcon size={16} /> : <Bot size={16} />}
                </div>
                <div className={`p-4 rounded-2xl text-sm leading-relaxed ${
                  msg.role === 'user' 
                    ? 'bg-gold text-black font-medium rounded-tr-none' 
                    : 'bg-[#1a1a1a] border border-[#222] text-gray-300 rounded-tl-none'
                }`}>
                  {msg.type === 'search' && (
                    <div className="flex items-center gap-2 mb-2 text-gold font-bold">
                      <Loader2 size={14} className="animate-spin" />
                      <span>Scraping Google Maps...</span>
                    </div>
                  )}
                  {msg.content}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        {loading && !searching && (
          <div className="flex justify-start">
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#222] text-gold flex items-center justify-center">
                <Bot size={16} />
              </div>
              <div className="bg-[#1a1a1a] border border-[#222] p-4 rounded-2xl rounded-tl-none flex gap-1">
                <div className="w-1.5 h-1.5 bg-gray-600 rounded-full animate-bounce" />
                <div className="w-1.5 h-1.5 bg-gray-600 rounded-full animate-bounce [animation-delay:0.2s]" />
                <div className="w-1.5 h-1.5 bg-gray-600 rounded-full animate-bounce [animation-delay:0.4s]" />
              </div>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleSend} className="p-6 bg-[#1a1a1a] border-t border-[#222]">
        <div className="relative">
          <input 
            type="text" 
            placeholder="Type a search command (e.g. Find hotels in Garki)..." 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            className="w-full bg-[#0a0a0a] border border-[#222] rounded-2xl py-4 pl-6 pr-16 text-sm text-white focus:border-gold outline-none transition-all placeholder:text-gray-600"
          />
          <button 
            type="submit"
            disabled={loading || !input.trim()}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-12 h-12 bg-gold text-black rounded-xl flex items-center justify-center hover:bg-gold/90 transition-all active:scale-95 disabled:opacity-50"
          >
            <Send size={20} />
          </button>
        </div>
      </form>
    </div>
  );
}
