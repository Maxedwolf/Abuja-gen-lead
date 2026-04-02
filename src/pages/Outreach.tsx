import React from 'react';
import { 
  Send, 
  CheckCircle2, 
  XCircle, 
  Edit3, 
  Mail, 
  MessageCircle, 
  ArrowRight,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  updateDoc, 
  doc, 
  deleteDoc,
  orderBy
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth, OperationType, handleFirestoreError } from '../contexts/AuthContext';

export default function Outreach() {
  const { user } = useAuth();
  const [messages, setMessages] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [sending, setSending] = React.useState(false);

  React.useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'messages'),
      where('ownerUid', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const messagesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMessages(messagesData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'messages');
    });

    return () => unsubscribe();
  }, [user]);

  const approveAndSend = async (messageId: string, leadId: string) => {
    setSending(true);
    try {
      // Simulate sending via Gmail/WhatsApp
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Update message status
      await updateDoc(doc(db, 'messages', messageId), {
        status: 'sent'
      });

      // Update lead status
      await updateDoc(doc(db, 'leads', leadId), {
        status: 'sent'
      });

      alert('Message sent successfully!');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `messages/${messageId}`);
    } finally {
      setSending(false);
    }
  };

  const deleteMessage = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this draft?')) return;
    try {
      await deleteDoc(doc(db, 'messages', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `messages/${id}`);
    }
  };

  const pendingMessages = messages.filter(m => m.status === 'draft');
  const sentMessages = messages.filter(m => m.status === 'sent');

  return (
    <div className="space-y-10">
      <header>
        <h2 className="text-3xl font-bold text-white tracking-tight">Outreach Review</h2>
        <p className="text-gray-500 mt-2">Review and approve AI-drafted messages before sending.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="space-y-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              <Clock size={20} className="text-gold" />
              Pending Review ({pendingMessages.length})
            </h3>
          </div>

          <div className="space-y-4">
            {loading ? (
              <div className="p-10 text-center text-gray-500">Loading messages...</div>
            ) : pendingMessages.length === 0 ? (
              <div className="p-10 bg-[#111] border border-[#222] rounded-2xl text-center text-gray-500">
                No messages pending review.
              </div>
            ) : (
              pendingMessages.map((msg) => (
                <motion.div 
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-[#111] border border-[#222] rounded-2xl p-6 shadow-lg space-y-4"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gold/10 rounded-xl flex items-center justify-center text-gold font-bold">
                        {msg.business_name?.[0] || 'B'}
                      </div>
                      <div>
                        <p className="font-bold text-white">{msg.business_name}</p>
                        <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                          {msg.type === 'email' ? <Mail size={12} /> : <MessageCircle size={12} />}
                          {msg.type.toUpperCase()}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button className="p-2 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-all">
                        <Edit3 size={16} />
                      </button>
                      <button 
                        onClick={() => deleteMessage(msg.id)}
                        className="p-2 hover:bg-red-500/10 rounded-lg text-gray-400 hover:text-red-500 transition-all"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="bg-[#0a0a0a] border border-[#222] p-4 rounded-xl text-sm text-gray-400 leading-relaxed italic">
                    "{msg.content}"
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button 
                      onClick={() => approveAndSend(msg.id, msg.leadId)}
                      disabled={sending}
                      className="flex-1 flex items-center justify-center gap-2 bg-gold text-black font-bold py-3 rounded-xl hover:bg-gold/90 transition-all active:scale-95 disabled:opacity-50"
                    >
                      {sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                      Approve & Send
                    </button>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              <CheckCircle2 size={20} className="text-green-500" />
              Sent History ({sentMessages.length})
            </h3>
          </div>

          <div className="space-y-4">
            {sentMessages.length === 0 ? (
              <div className="p-10 bg-[#111] border border-[#222] rounded-2xl text-center text-gray-500">
                No messages sent yet.
              </div>
            ) : (
              sentMessages.map((msg) => (
                <div key={msg.id} className="bg-[#111] border border-[#222] rounded-2xl p-6 shadow-lg opacity-60">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-green-500/10 rounded-xl flex items-center justify-center text-green-500 font-bold">
                        <CheckCircle2 size={20} />
                      </div>
                      <div>
                        <p className="font-bold text-white">{msg.business_name}</p>
                        <p className="text-xs text-gray-500 mt-1">Sent via {msg.type.toUpperCase()}</p>
                      </div>
                    </div>
                    <span className="text-xs text-gray-600">
                      {new Date(msg.createdAt?.seconds * 1000).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import { Clock, Trash2 } from 'lucide-react';
