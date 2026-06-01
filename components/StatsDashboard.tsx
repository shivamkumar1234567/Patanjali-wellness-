
import React, { useMemo, useState, useEffect } from 'react';
import { PatientRecord } from '../types';
import { generateDashboardInsights } from '../services/geminiService';
import { formatDate } from '../utils';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { Users, UserCheck, Activity, Crown, Sparkles, Plus, ArrowUpRight } from 'lucide-react';

interface StatsDashboardProps {
  data: PatientRecord[];
  isAdmin?: boolean;
  onAddClick?: () => void;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

const StatsDashboard: React.FC<StatsDashboardProps> = ({ data, isAdmin, onAddClick }) => {
  const [aiInsights, setAiInsights] = useState<string>('');
  const [loadingInsights, setLoadingInsights] = useState(false);
  
  const stats = useMemo(() => {
    const total = data.length;
    const vips = data.filter(r => r.remark?.toUpperCase().includes('VIP')).length;
    
    const today = new Date().toISOString().split('T')[0];
    const arrivingToday = data.filter(r => r.arrivalDate === today).length;
    const departingToday = data.filter(r => r.departureDate === today).length;

    // Gender Distribution
    const genderData = [
      { name: 'Male', value: data.filter(r => r.gender === 'M').length },
      { name: 'Female', value: data.filter(r => r.gender === 'F').length },
    ];

    // Block Distribution
    const blockCounts: Record<string, number> = {};
    data.forEach(r => {
      const block = r.blockName || 'Unknown';
      blockCounts[block] = (blockCounts[block] || 0) + 1;
    });
    const blockData = Object.keys(blockCounts).map(key => ({ name: key, count: blockCounts[key] }));

    return { total, vips, arrivingToday, departingToday, genderData, blockData, today };
  }, [data]);

  // Fetch AI Insights when data changes, with simple debouncing logic
  useEffect(() => {
    if (data.length === 0) return;

    let isMounted = true;
    setLoadingInsights(true);
    
    // Slight delay to prevent firing on every keystroke/minor update instantly
    const timer = setTimeout(async () => {
      try {
        const insights = await generateDashboardInsights(data);
        if (isMounted) setAiInsights(insights);
      } catch (e) {
        console.error("Failed to load insights");
      } finally {
        if (isMounted) setLoadingInsights(false);
      }
    }, 1000);

    return () => { isMounted = false; clearTimeout(timer); };
  }, [data]);

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Hero Section with Ashram Theme & Images */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-orange-600 via-amber-500 to-yellow-500 shadow-xl text-white p-8 md:p-12 flex flex-col md:flex-row items-center justify-between gap-8">
        {/* Abstract Shapes */}
        <div className="absolute top-0 left-0 w-96 h-96 bg-white/10 rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 right-0 w-80 h-80 bg-red-600/20 rounded-full translate-x-1/3 translate-y-1/3 blur-3xl pointer-events-none"></div>

        <div className="relative z-10 text-center md:text-left flex-1">
           <div className="inline-block px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-bold tracking-widest uppercase mb-3 border border-white/20">
             Om Namah Shivay
           </div>
           <h2 className="text-4xl md:text-5xl font-extrabold mb-3 drop-shadow-sm leading-tight">
             Shatkarma <br/>Management
           </h2>
           <p className="text-orange-100 text-lg font-medium opacity-90 max-w-md">
             Advanced digital tracking for Patanjali Yogpeeth patient therapies and stay.
           </p>
           
           {isAdmin && onAddClick && (
             <button
                onClick={onAddClick}
                className="mt-8 px-8 py-3 bg-white text-orange-600 font-bold rounded-full shadow-lg hover:shadow-xl hover:bg-orange-50 transition-all transform hover:-translate-y-1 flex items-center gap-2 mx-auto md:mx-0 group"
            >
                <Plus size={20} className="group-hover:rotate-90 transition-transform" />
                Add New Details
            </button>
           )}
        </div>

        {/* Gurus Images */}
        <div className="flex items-center gap-6 md:gap-8 relative z-10 mt-4 md:mt-0">
            <div className="flex flex-col items-center group">
                <div className="w-28 h-28 md:w-36 md:h-36 rounded-full border-4 border-white/40 shadow-2xl overflow-hidden bg-gradient-to-b from-orange-100 to-white transform transition-transform group-hover:scale-105 group-hover:border-white">
                    <img 
                        src="https://upload.wikimedia.org/wikipedia/commons/thumb/1/1d/Baba_Ramdev_1.jpg/220px-Baba_Ramdev_1.jpg" 
                        alt="Swami Ramdev"
                        className="w-full h-full object-cover"
                        onError={(e) => {e.currentTarget.src='https://ui-avatars.com/api/?name=Swami+Ramdev&background=ff9900&color=fff&size=128'}}
                    />
                </div>
                <div className="mt-3 bg-black/30 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/10">
                    <span className="font-bold text-sm text-white">Swami Ramdev</span>
                </div>
            </div>
             <div className="flex flex-col items-center group">
                <div className="w-28 h-28 md:w-36 md:h-36 rounded-full border-4 border-white/40 shadow-2xl overflow-hidden bg-gradient-to-b from-orange-100 to-white transform transition-transform group-hover:scale-105 group-hover:border-white">
                    <img 
                        src="https://upload.wikimedia.org/wikipedia/commons/9/9f/Acharya_Balkrishna.jpg" 
                        alt="Acharya Balkrishna"
                        className="w-full h-full object-cover"
                        onError={(e) => {e.currentTarget.src='https://ui-avatars.com/api/?name=Acharya+Balkrishna&background=ff9900&color=fff&size=128'}}
                    />
                </div>
                <div className="mt-3 bg-black/30 backdrop-blur-md px-4 py-1.5 rounded-full border border-white/10">
                    <span className="font-bold text-sm text-white">Acharya Balkrishna</span>
                </div>
            </div>
        </div>
      </div>

      {/* KPI Cards with Vivid Gradients */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Guests */}
        <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-6 rounded-2xl shadow-lg text-white relative overflow-hidden group hover:-translate-y-1 transition-all duration-300">
           <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity transform group-hover:scale-110">
              <Users size={100} />
           </div>
           <div className="relative z-10">
             <div className="bg-white/20 w-12 h-12 rounded-xl flex items-center justify-center backdrop-blur-sm mb-4">
                <Users size={24} className="text-white" />
             </div>
             <p className="text-blue-100 font-medium text-sm uppercase tracking-wide">Total Guests</p>
             <h3 className="text-4xl font-extrabold mt-1">{stats.total}</h3>
           </div>
        </div>

        {/* VIP Guests */}
        <div className="bg-gradient-to-br from-amber-400 to-orange-600 p-6 rounded-2xl shadow-lg text-white relative overflow-hidden group hover:-translate-y-1 transition-all duration-300">
           <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity transform group-hover:scale-110">
              <Crown size={100} />
           </div>
           <div className="relative z-10">
             <div className="bg-white/20 w-12 h-12 rounded-xl flex items-center justify-center backdrop-blur-sm mb-4">
                <Crown size={24} className="text-white" />
             </div>
             <p className="text-amber-100 font-medium text-sm uppercase tracking-wide">VIP Guests</p>
             <h3 className="text-4xl font-extrabold mt-1">{stats.vips}</h3>
           </div>
        </div>

        {/* Arriving */}
        <div className="bg-gradient-to-br from-emerald-400 to-teal-600 p-6 rounded-2xl shadow-lg text-white relative overflow-hidden group hover:-translate-y-1 transition-all duration-300">
           <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity transform group-hover:scale-110">
              <UserCheck size={100} />
           </div>
           <div className="relative z-10">
             <div className="bg-white/20 w-12 h-12 rounded-xl flex items-center justify-center backdrop-blur-sm mb-4">
                <UserCheck size={24} className="text-white" />
             </div>
             <p className="text-emerald-100 font-medium text-sm uppercase tracking-wide">
                 Arriving Today ({formatDate(stats.today).split(',')[0]})
             </p>
             <h3 className="text-4xl font-extrabold mt-1">{stats.arrivingToday}</h3>
           </div>
        </div>

        {/* Departing */}
        <div className="bg-gradient-to-br from-rose-400 to-pink-600 p-6 rounded-2xl shadow-lg text-white relative overflow-hidden group hover:-translate-y-1 transition-all duration-300">
           <div className="absolute right-0 top-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity transform group-hover:scale-110">
              <Activity size={100} />
           </div>
           <div className="relative z-10">
             <div className="bg-white/20 w-12 h-12 rounded-xl flex items-center justify-center backdrop-blur-sm mb-4">
                <ArrowUpRight size={24} className="text-white" />
             </div>
             <p className="text-rose-100 font-medium text-sm uppercase tracking-wide">
                 Departing Today ({formatDate(stats.today).split(',')[0]})
             </p>
             <h3 className="text-4xl font-extrabold mt-1">{stats.departingToday}</h3>
           </div>
        </div>
      </div>

      {/* AI Insights Card */}
      <div className="bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 rounded-2xl shadow-lg p-8 text-white relative overflow-hidden border border-purple-400/30">
        <div className="absolute top-0 right-0 p-4 opacity-10">
            <Sparkles size={150} />
        </div>
        <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-yellow-400/20 rounded-lg">
                    <Sparkles size={24} className="text-yellow-300" />
                </div>
                <h3 className="font-bold text-xl tracking-tight">AI Operational Insights</h3>
            </div>
            {loadingInsights ? (
                <div className="h-20 flex items-center gap-3 text-indigo-100 text-lg">
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                    Generating strategic analysis...
                </div>
            ) : (
                <div 
                    className="prose prose-invert prose-lg max-w-none [&>ul]:list-none [&>ul]:pl-0 [&>ul>li]:mb-3 [&>ul>li]:flex [&>ul>li]:items-start [&>ul>li]:gap-2 [&>ul>li:before]:content-['✨'] [&>ul>li:before]:mr-2"
                    dangerouslySetInnerHTML={{ __html: aiInsights }} 
                />
            )}
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <h4 className="text-xl font-bold text-gray-800">Gender Distribution</h4>
            <div className="bg-blue-50 text-blue-600 px-3 py-1 rounded-full text-xs font-bold">Live Data</div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.genderData}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={90}
                  fill="#8884d8"
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {stats.genderData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
                <Legend iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <h4 className="text-xl font-bold text-gray-800">Occupancy by Block</h4>
             <div className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full text-xs font-bold">Capacity</div>
          </div>
          <div className="h-72">
             <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.blockData}>
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} dy={10} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}`} />
                <Tooltip 
                    cursor={{fill: '#f1f5f9'}}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
                <Bar dataKey="count" fill="url(#colorCount)" radius={[6, 6, 0, 0]}>
                    <defs>
                        <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#6366f1" stopOpacity={1}/>
                            <stop offset="100%" stopColor="#a855f7" stopOpacity={1}/>
                        </linearGradient>
                    </defs>
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatsDashboard;
