import React from 'react';
import { 
  Users, 
  Send, 
  CheckCircle2, 
  TrendingUp, 
  ArrowUpRight,
  Clock,
  MapPin
} from 'lucide-react';
import { motion } from 'motion/react';
import { collection, query, where, getDocs, limit, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';

const StatCard: React.FC<{ title: string; value: string | number; icon: any; color: string; trend?: string }> = ({ title, value, icon: Icon, color, trend }) => (
  <motion.div 
    whileHover={{ y: -4 }}
    className="bg-[#111] border border-[#222] p-6 rounded-2xl shadow-lg"
  >
    <div className="flex justify-between items-start mb-4">
      <div className={`p-3 rounded-xl ${color} bg-opacity-10`}>
        <Icon size={24} className={color.replace('bg-', 'text-')} />
      </div>
      {trend && (
        <span className="text-xs font-bold text-green-500 flex items-center gap-1">
          <TrendingUp size={12} /> {trend}
        </span>
      )}
    </div>
    <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
    <h3 className="text-3xl font-bold text-white tracking-tight">{value}</h3>
  </motion.div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = React.useState({
    totalLeads: 0,
    pendingReview: 0,
    approved: 0,
    sent: 0
  });
  const [recentLeads, setRecentLeads] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (!user) return;

    const leadsQuery = query(
      collection(db, 'leads'),
      where('ownerUid', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(5)
    );

    const unsubscribe = onSnapshot(leadsQuery, (snapshot) => {
      const leads = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setRecentLeads(leads);
      setLoading(false);
    });

    // Simple count fetch for stats
    const fetchStats = async () => {
      const q = query(collection(db, 'leads'), where('ownerUid', '==', user.uid));
      const snap = await getDocs(q);
      const allLeads = snap.docs.map(d => d.data());
      
      setStats({
        totalLeads: allLeads.length,
        pendingReview: allLeads.filter(l => l.status === 'pending_review').length,
        approved: allLeads.filter(l => l.status === 'approved').length,
        sent: allLeads.filter(l => l.status === 'sent').length,
      });
    };

    fetchStats();
    return () => unsubscribe();
  }, [user]);

  return (
    <div className="space-y-10">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight">Welcome back, {user?.username}</h2>
          <p className="text-gray-500 mt-2">Here's what's happening with your Abuja leads today.</p>
        </div>
        <div className="flex items-center gap-3 bg-[#111] border border-[#222] p-2 rounded-xl">
          <div className="p-2 bg-gold/10 rounded-lg">
            <Clock size={16} className="text-gold" />
          </div>
          <span className="text-sm font-medium text-gray-400 pr-4">
            {new Date().toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long' })}
          </span>
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Leads" value={stats.totalLeads} icon={Users} color="bg-blue-500" trend="+12%" />
        <StatCard title="Pending Review" value={stats.pendingReview} icon={Clock} color="bg-gold" trend="+5%" />
        <StatCard title="Approved" value={stats.approved} icon={CheckCircle2} color="bg-green-500" trend="+8%" />
        <StatCard title="Messages Sent" value={stats.sent} icon={Send} color="bg-purple-500" trend="+15%" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-[#111] border border-[#222] rounded-2xl overflow-hidden shadow-xl">
          <div className="p-6 border-b border-[#222] flex justify-between items-center">
            <h3 className="text-lg font-bold text-white">Recent Leads</h3>
            <Link to="/leads" className="text-xs font-bold text-gold hover:underline flex items-center gap-1">
              View All <ArrowUpRight size={12} />
            </Link>
          </div>
          <div className="divide-y divide-[#222]">
            {loading ? (
              <div className="p-10 text-center text-gray-500">Loading leads...</div>
            ) : recentLeads.length === 0 ? (
              <div className="p-10 text-center text-gray-500">No leads found yet. Start a search in AI Chat!</div>
            ) : (
              recentLeads.map((lead) => (
                <div key={lead.id} className="p-6 flex items-center justify-between hover:bg-white/5 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gold/10 rounded-xl flex items-center justify-center text-gold font-bold">
                      {lead.business_name[0]}
                    </div>
                    <div>
                      <p className="font-bold text-white">{lead.business_name}</p>
                      <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                        <MapPin size={12} /> {lead.city} • {lead.category}
                      </div>
                    </div>
                  </div>
                  <div className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    lead.status === 'found' ? 'bg-blue-500/10 text-blue-500 border border-blue-500/20' :
                    lead.status === 'pending_review' ? 'bg-gold/10 text-gold border border-gold/20' :
                    'bg-green-500/10 text-green-500 border border-green-500/20'
                  }`}>
                    {lead.status.replace('_', ' ')}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-[#111] border border-[#222] rounded-2xl p-8 shadow-xl flex flex-col justify-center items-center text-center">
          <div className="w-20 h-20 bg-gold/10 rounded-3xl flex items-center justify-center mb-6 border border-gold/20">
            <TrendingUp size={40} className="text-gold" />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">Growth Insights</h3>
          <p className="text-gray-500 text-sm leading-relaxed mb-8">
            Your outreach success rate is up 15% this week. Keep targeting businesses in Wuse and Garki for better conversion.
          </p>
          <button className="w-full bg-gold text-black font-bold py-4 rounded-xl hover:bg-gold/90 transition-all active:scale-95">
            View Analytics
          </button>
        </div>
      </div>
    </div>
  );
}

import { Link } from 'react-router-dom';
