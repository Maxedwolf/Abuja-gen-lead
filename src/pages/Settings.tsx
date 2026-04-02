import React from 'react';
import { 
  Settings as SettingsIcon, 
  Mail, 
  MessageCircle, 
  Sparkles, 
  Shield, 
  Save, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  Key,
  Smartphone,
  Globe
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth, OperationType, handleFirestoreError } from '../contexts/AuthContext';

export default function Settings() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = React.useState<'general' | 'api' | 'outreach'>('general');
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [status, setStatus] = React.useState<{ type: 'success' | 'error', message: string } | null>(null);

  const [config, setConfig] = React.useState({
    gmail_address: '',
    gmail_app_password: '',
    whatsapp_connected: false,
    gemini_key_1: '',
    gemini_key_2: '',
    gemini_key_3: '',
    telegram_bot_token: '',
    telegram_chat_id: '',
    username: '',
    bio: ''
  });

  React.useEffect(() => {
    if (!user) return;

    const fetchConfig = async () => {
      try {
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setConfig(prev => ({ ...prev, ...data }));
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
      } finally {
        setLoading(false);
      }
    };

    fetchConfig();
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setSaving(true);
    setStatus(null);

    try {
      await setDoc(doc(db, 'users', user.uid), {
        ...config,
        updatedAt: serverTimestamp()
      }, { merge: true });
      
      setStatus({ type: 'success', message: 'Settings saved successfully!' });
      setTimeout(() => setStatus(null), 3000);
    } catch (error) {
      setStatus({ type: 'error', message: 'Failed to save settings.' });
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: 'general', label: 'General', icon: SettingsIcon },
    { id: 'api', label: 'API Keys', icon: Key },
    { id: 'outreach', label: 'Outreach', icon: Send },
  ];

  if (loading) return <div className="p-10 text-center text-gray-500">Loading settings...</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-10">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight">Settings</h2>
          <p className="text-gray-500 mt-2">Configure your LeadGen Abuja system.</p>
        </div>
        <AnimatePresence>
          {status && (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold ${
                status.type === 'success' ? 'bg-green-500/10 text-green-500 border border-green-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'
              }`}
            >
              {status.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
              {status.message}
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <div className="flex flex-col md:flex-row gap-10">
        <aside className="md:w-48 space-y-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-bold transition-all ${
                  activeTab === tab.id 
                    ? 'bg-gold/10 text-gold border border-gold/20' 
                    : 'text-gray-500 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon size={18} />
                {tab.label}
              </button>
            );
          })}
        </aside>

        <form onSubmit={handleSave} className="flex-1 space-y-8 bg-[#111] border border-[#222] p-8 rounded-3xl shadow-xl">
          {activeTab === 'general' && (
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <SettingsIcon size={20} className="text-gold" />
                General Configuration
              </h3>
              <div className="grid grid-cols-1 gap-6">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Display Name</label>
                  <input 
                    type="text" 
                    value={config.username}
                    onChange={(e) => setConfig({ ...config, username: e.target.value })}
                    className="w-full bg-[#0a0a0a] border border-[#222] rounded-xl py-3 px-4 text-sm text-white focus:border-gold outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Bio / Freelancer Description</label>
                  <textarea 
                    rows={4}
                    value={config.bio}
                    onChange={(e) => setConfig({ ...config, bio: e.target.value })}
                    className="w-full bg-[#0a0a0a] border border-[#222] rounded-xl py-3 px-4 text-sm text-white focus:border-gold outline-none transition-all resize-none"
                    placeholder="Tell leads about your web design services..."
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'api' && (
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <Key size={20} className="text-gold" />
                API Configuration
              </h3>
              <div className="space-y-6">
                <div className="p-4 bg-gold/5 border border-gold/10 rounded-xl flex items-start gap-3">
                  <Sparkles size={20} className="text-gold flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-gray-400 leading-relaxed">
                    Gemini API keys are rotated automatically. Add multiple keys to avoid daily rate limits.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-4">
                  <input 
                    type="password" 
                    placeholder="Gemini Key 1"
                    value={config.gemini_key_1}
                    onChange={(e) => setConfig({ ...config, gemini_key_1: e.target.value })}
                    className="w-full bg-[#0a0a0a] border border-[#222] rounded-xl py-3 px-4 text-sm text-white focus:border-gold outline-none transition-all"
                  />
                  <input 
                    type="password" 
                    placeholder="Gemini Key 2"
                    value={config.gemini_key_2}
                    onChange={(e) => setConfig({ ...config, gemini_key_2: e.target.value })}
                    className="w-full bg-[#0a0a0a] border border-[#222] rounded-xl py-3 px-4 text-sm text-white focus:border-gold outline-none transition-all"
                  />
                </div>
                <div className="pt-4 border-t border-[#222]">
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-4">Telegram Notifications</label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input 
                      type="text" 
                      placeholder="Bot Token"
                      value={config.telegram_bot_token}
                      onChange={(e) => setConfig({ ...config, telegram_bot_token: e.target.value })}
                      className="w-full bg-[#0a0a0a] border border-[#222] rounded-xl py-3 px-4 text-sm text-white focus:border-gold outline-none transition-all"
                    />
                    <input 
                      type="text" 
                      placeholder="Chat ID"
                      value={config.telegram_chat_id}
                      onChange={(e) => setConfig({ ...config, telegram_chat_id: e.target.value })}
                      className="w-full bg-[#0a0a0a] border border-[#222] rounded-xl py-3 px-4 text-sm text-white focus:border-gold outline-none transition-all"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'outreach' && (
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <Send size={20} className="text-gold" />
                Outreach Channels
              </h3>
              <div className="space-y-8">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Mail size={18} className="text-blue-500" />
                    Gmail Configuration
                  </div>
                  <div className="grid grid-cols-1 gap-4">
                    <input 
                      type="email" 
                      placeholder="Gmail Address"
                      value={config.gmail_address}
                      onChange={(e) => setConfig({ ...config, gmail_address: e.target.value })}
                      className="w-full bg-[#0a0a0a] border border-[#222] rounded-xl py-3 px-4 text-sm text-white focus:border-gold outline-none transition-all"
                    />
                    <input 
                      type="password" 
                      placeholder="App Password"
                      value={config.gmail_app_password}
                      onChange={(e) => setConfig({ ...config, gmail_app_password: e.target.value })}
                      className="w-full bg-[#0a0a0a] border border-[#222] rounded-xl py-3 px-4 text-sm text-white focus:border-gold outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-4 pt-6 border-t border-[#222]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-bold text-white">
                      <MessageCircle size={18} className="text-green-500" />
                      WhatsApp Automation
                    </div>
                    <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      config.whatsapp_connected ? 'bg-green-500/10 text-green-500 border border-green-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'
                    }`}>
                      {config.whatsapp_connected ? 'Connected' : 'Disconnected'}
                    </div>
                  </div>
                  <button 
                    type="button"
                    className="w-full flex items-center justify-center gap-2 bg-[#0a0a0a] border border-[#222] text-white font-bold py-4 rounded-xl hover:bg-white/5 transition-all"
                  >
                    <Smartphone size={18} />
                    Scan QR Code to Connect
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="pt-6 border-t border-[#222]">
            <button 
              type="submit"
              disabled={saving}
              className="w-full flex items-center justify-center gap-2 bg-gold text-black font-bold py-4 rounded-xl hover:bg-gold/90 transition-all active:scale-95 disabled:opacity-50"
            >
              {saving ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />}
              Save All Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import { Send } from 'lucide-react';
