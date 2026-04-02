import React from 'react';
import { 
  Briefcase, 
  Plus, 
  ExternalLink, 
  Trash2, 
  FileText, 
  Globe, 
  Image as ImageIcon,
  Loader2,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  doc, 
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth, OperationType, handleFirestoreError } from '../contexts/AuthContext';

export default function Portfolio() {
  const { user } = useAuth();
  const [portfolios, setPortfolios] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [isAdding, setIsAdding] = React.useState(false);
  const [newPortfolio, setNewPortfolio] = React.useState({ name: '', description: '', url: '' });

  React.useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, 'portfolios'),
      where('ownerUid', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const portfoliosData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setPortfolios(portfoliosData);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'portfolios');
    });

    return () => unsubscribe();
  }, [user]);

  const addPortfolio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPortfolio.name || !newPortfolio.url) return;

    try {
      await addDoc(collection(db, 'portfolios'), {
        ...newPortfolio,
        ownerUid: user?.uid,
        createdAt: serverTimestamp()
      });
      setNewPortfolio({ name: '', description: '', url: '' });
      setIsAdding(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'portfolios');
    }
  };

  const deletePortfolio = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this portfolio item?')) return;
    try {
      await deleteDoc(doc(db, 'portfolios', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `portfolios/${id}`);
    }
  };

  return (
    <div className="space-y-10">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight">Portfolio Manager</h2>
          <p className="text-gray-500 mt-2">Manage your PDF portfolios and Canva links for outreach.</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 bg-gold text-black font-bold px-6 py-3 rounded-xl hover:bg-gold/90 transition-all active:scale-95"
        >
          <Plus size={18} />
          Add Portfolio
        </button>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
        <AnimatePresence>
          {isAdding && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-[#111] border border-gold/30 p-6 rounded-2xl shadow-xl relative"
            >
              <button 
                onClick={() => setIsAdding(false)}
                className="absolute top-4 right-4 text-gray-500 hover:text-white"
              >
                <X size={20} />
              </button>
              <h3 className="text-lg font-bold text-white mb-6">New Portfolio Item</h3>
              <form onSubmit={addPortfolio} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Real Estate Portfolio"
                    value={newPortfolio.name}
                    onChange={(e) => setNewPortfolio({ ...newPortfolio, name: e.target.value })}
                    className="w-full bg-[#0a0a0a] border border-[#222] rounded-xl py-3 px-4 text-sm text-white focus:border-gold outline-none transition-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-2">Description</label>
                  <input 
                    type="text" 
                    placeholder="Brief description..."
                    value={newPortfolio.description}
                    onChange={(e) => setNewPortfolio({ ...newPortfolio, description: e.target.value })}
                    className="w-full bg-[#0a0a0a] border border-[#222] rounded-xl py-3 px-4 text-sm text-white focus:border-gold outline-none transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-2">URL (Canva/PDF Link)</label>
                  <input 
                    type="url" 
                    placeholder="https://canva.com/..."
                    value={newPortfolio.url}
                    onChange={(e) => setNewPortfolio({ ...newPortfolio, url: e.target.value })}
                    className="w-full bg-[#0a0a0a] border border-[#222] rounded-xl py-3 px-4 text-sm text-white focus:border-gold outline-none transition-all"
                    required
                  />
                </div>
                <button 
                  type="submit"
                  className="w-full bg-gold text-black font-bold py-4 rounded-xl hover:bg-gold/90 transition-all active:scale-95 mt-4"
                >
                  Save Portfolio
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {loading ? (
          <div className="p-10 text-center text-gray-500 col-span-full">Loading portfolios...</div>
        ) : portfolios.length === 0 && !isAdding ? (
          <div className="p-10 bg-[#111] border border-[#222] rounded-2xl text-center text-gray-500 col-span-full">
            No portfolio items added yet.
          </div>
        ) : (
          portfolios.map((item) => (
            <motion.div 
              key={item.id}
              whileHover={{ y: -4 }}
              className="bg-[#111] border border-[#222] p-6 rounded-2xl shadow-lg group"
            >
              <div className="flex justify-between items-start mb-6">
                <div className="p-3 bg-gold/10 rounded-xl">
                  {item.url.includes('canva') ? <ImageIcon size={24} className="text-gold" /> : <FileText size={24} className="text-gold" />}
                </div>
                <button 
                  onClick={() => deletePortfolio(item.id)}
                  className="p-2 hover:bg-red-500/10 rounded-lg text-gray-400 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <h3 className="text-xl font-bold text-white mb-2">{item.name}</h3>
              <p className="text-gray-500 text-sm mb-6 line-clamp-2">{item.description || 'No description provided.'}</p>
              <a 
                href={item.url} 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full bg-white/5 border border-[#222] text-white font-bold py-3 rounded-xl hover:bg-white/10 transition-all"
              >
                <ExternalLink size={16} />
                View Link
              </a>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
