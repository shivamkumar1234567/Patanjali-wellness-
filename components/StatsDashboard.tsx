import React, { useMemo } from 'react';
import { PatientRecord } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { Users, UserCheck, Activity, Crown } from 'lucide-react';

interface StatsDashboardProps {
  data: PatientRecord[];
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

const StatsDashboard: React.FC<StatsDashboardProps> = ({ data }) => {
  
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

    return { total, vips, arrivingToday, departingToday, genderData, blockData };
  }, [data]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500 font-medium">Total Guests</p>
            <h3 className="text-2xl font-bold text-gray-800">{stats.total}</h3>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-full">
            <Users size={24} />
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500 font-medium">VIP Guests</p>
            <h3 className="text-2xl font-bold text-gray-800">{stats.vips}</h3>
          </div>
          <div className="p-3 bg-yellow-50 text-yellow-600 rounded-full">
            <Crown size={24} />
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500 font-medium">Arriving Today</p>
            <h3 className="text-2xl font-bold text-gray-800">{stats.arrivingToday}</h3>
          </div>
          <div className="p-3 bg-green-50 text-green-600 rounded-full">
            <UserCheck size={24} />
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500 font-medium">Departing Today</p>
            <h3 className="text-2xl font-bold text-gray-800">{stats.departingToday}</h3>
          </div>
          <div className="p-3 bg-red-50 text-red-600 rounded-full">
            <Activity size={24} />
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h4 className="text-lg font-semibold mb-4 text-gray-700">Gender Distribution</h4>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.genderData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  fill="#8884d8"
                  paddingAngle={5}
                  dataKey="value"
                >
                  {stats.genderData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h4 className="text-lg font-semibold mb-4 text-gray-700">Occupancy by Block</h4>
          <div className="h-64">
             <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.blockData}>
                <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}`} />
                <Tooltip />
                <Bar dataKey="count" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatsDashboard;