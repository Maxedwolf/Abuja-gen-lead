import React from 'react';
import { 
  Users, 
  Search, 
  Filter, 
  Plus, 
  MoreVertical, 
  Trash2, 
  Edit3, 
  Sparkles,
  CheckCircle2,
  XCircle,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  deleteDoc, 
  doc, 
  updateDoc, 
  addDoc, 
  serverTimestamp,
  getDocs
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth, OperationType, handleFirestoreError } from '../contexts/AuthContext';
import { GoogleGenAI } from '@google/genai';

export default function Leads() {
  const { user } = useAuth();
  const [leads, setLeads] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [drafting, setDrafting] = React.useState(false);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [filterStatus, setFilterStatus] = React.useState('all');

  React.useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'leads'),
      where('ownerUid', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const leadsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setLeads(leadsData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'leads');
    });

    return () => unsubscribe();
  }, [user]);

  const deleteLead = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this lead?')) return;
    try {
      await deleteDoc(doc(db, 'leads', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `leads/${id}`);
    }
  };

  const draftAll = async () => {
    const leadsToDraft = leads.filter(l => l.status === 'found');
    if (leadsToDraft.length === 0) return;

    setDrafting(true);
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) throw new Error('Gemini API key is missing');
      
      const ai = new GoogleGenAI({ apiKey });
      const model = 'gemini-3-flash-preview';

      for (const lead of leadsToDraft) {
        const prompt = `Write a personalized, professional outreach message for a web design freelancer in Abuja to a local business named "${lead.business_name}" in the "${lead.category}" category. The business currently has no website on Google Maps. The goal is to offer a high-quality, affordable website. Keep it concise, friendly, and relevant to the Abuja market. Mention their rating of ${lead.rating || 'N/A'} if it's good.`;
        
        const response = await ai.models.generateContent({
          model,
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          config: {
            systemInstruction: "You are a professional web design freelancer in Abuja, Nigeria. Your tone is respectful, persuasive, and local."
          }
        });

        const content = response.text || "Failed to generate message.";

        // Create message draft
        await addDoc(collection(db, 'messages'), {
          leadId: lead.id,
          business_name: lead.business_name,
          content,
          status: 'draft',
          type: 'email', // Default to email
          ownerUid: user?.uid,
          createdAt: serverTimestamp()
        });

        // Update lead status
        await updateDoc(doc(db, 'leads', lead.id), {
          status: 'pending_review'
        });
      }
      alert(`Successfully drafted ${leadsToDraft.length} messages! Go to Outreach page to review.`);
    } catch (error) {
      console.error('Drafting error:', error);
      alert('Failed to draft messages. Check console for details.');
    } finally {
      setDrafting(false);
    }
  };

  const filteredLeads = leads.filter(lead => {
    const matchesSearch = lead.business_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         lead.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || lead.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight">Leads Management</h2>
          <p className="text-gray-500 mt-2">Manage and review businesses found in Abuja.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={draftAll}
            disabled={drafting || leads.filter(l => l.status === 'found').length === 0}
            className="flex items-center gap-2 bg-gold text-black font-bold px-6 py-3 rounded-xl hover:bg-gold/90 transition-all active:scale-95 disabled:opacity-50"
          >
            {drafting ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
            Draft Messages
          </button>
          <button className="flex items-center gap-2 bg-[#111] border border-[#222] text-white font-bold px-6 py-3 rounded-xl hover:bg-white/5 transition-all active:scale-95">
            <Plus size={18} />
            Add Lead
          </button>
        </div>
      </header>

      <div className="bg-[#111] border border-[#222] rounded-2xl shadow-xl overflow-hidden">
        <div className="p-6 border-b border-[#222] flex flex-col md:flex-row md:items-center gap-4">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
            <input 
              type="text" 
              placeholder="Search leads..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#0a0a0a] border border-[#222] rounded-xl py-3 pl-12 pr-4 text-sm text-white focus:border-gold outline-none transition-all"
            />
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-[#0a0a0a] border border-[#222] rounded-xl px-4 py-3">
              <Filter size={16} className="text-gray-500" />
              <select 
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="bg-transparent text-sm text-white outline-none cursor-pointer"
              >
                <option value="all">All Status</option>
                <option value="found">Found</option>
                <option value="pending_review">Pending Review</option>
                <option value="approved">Approved</option>
                <option value="sent">Sent</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-[#1a1a1a] border-b border-[#222]">
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Business Name</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Category</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">City</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Rating</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#222]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-gray-500">Loading leads...</td>
                </tr>
              ) : filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-gray-500">No leads found matching your criteria.</td>
                </tr>
              ) : (
                filteredLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-white/5 transition-colors group">
                    <td className="px-6 py-4">
                      <p className="font-bold text-white">{lead.business_name}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{lead.phone || 'No phone'}</p>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-400">{lead.category}</td>
                    <td className="px-6 py-4 text-sm text-gray-400">{lead.city}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 text-gold text-sm font-bold">
                        {lead.rating || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        lead.status === 'found' ? 'bg-blue-500/10 text-blue-500 border border-blue-500/20' :
                        lead.status === 'pending_review' ? 'bg-gold/10 text-gold border border-gold/20' :
                        lead.status === 'approved' ? 'bg-green-500/10 text-green-500 border border-green-500/20' :
                        'bg-purple-500/10 text-purple-500 border border-purple-500/20'
                      }`}>
                        {lead.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button className="p-2 hover:bg-white/10 rounded-lg text-gray-400 hover:text-white transition-all">
                          <Edit3 size={16} />
                        </button>
                        <button 
                          onClick={() => deleteLead(lead.id)}
                          className="p-2 hover:bg-red-500/10 rounded-lg text-gray-400 hover:text-red-500 transition-all"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
