"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Settings, BarChart2, Zap, Clock, ShieldCheck, 
  Plus, LayoutDashboard, Wallet, Calendar as CalendarIcon, 
  Edit3, Trash2, Map, X, ChevronRight, History, User,
  Camera, Save, CreditCard, ArrowUpRight, ArrowDownRight, Sparkles
} from 'lucide-react';
import Link from 'next/link';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
);

export default function OwnerDashboard() {
  const [activeTab, setActiveTab] = useState<'overview'|'chargers'|'revenue'|'profile'>('overview');
  const [isAddingCharger, setIsAddingCharger] = useState(false);
  const [isSmartPricingOpen, setIsSmartPricingOpen] = useState(false);
  const [chargers, setChargers] = useState<any[]>([]);

  const [newCharger, setNewCharger] = useState({ name: '', power: '50', price: '60', type: 'CCS2' });
  const [profile, setProfile] = useState({ name: 'Prithvi Raj', email: 'prithvi@evmarketplace.com', phone: '+91 98765 43210', bio: 'Passionate EV enthusiast and charger host in Bangalore.' });

  const activeChargerCount = chargers.filter(c => c.status === 'AVAILABLE' || c.status === 'OCCUPIED' || c.status === 'RESERVED').length;
  
  // Use state to avoid hydration errors caused by Math.random during SSR
  const [todaysBookings, setTodaysBookings] = useState(14);
  const [todaysRevenue, setTodaysRevenue] = useState(1680);

  useEffect(() => {
    // Optionally randomize only on client after hydration
    const randomBookings = Math.floor(Math.random() * 15) + 5;
    setTodaysBookings(randomBookings);
    setTodaysRevenue(randomBookings * 120);
  }, []);

  const fetchChargers = () => {
    fetch('http://localhost:5000/api/chargers')
      .then(res => res.json())
      .then(data => {
        if(data && data.length > 0) {
          const mapped = data.map((d: any) => ({
            id: `CHG-${d.id}`,
            name: d.name,
            loc: 'Bangalore',
            status: d.status,
            power: `${d.power_kw} kW`,
            price: d.price_per_hr
          }));
          setChargers(mapped);
        }
      })
      .catch(console.error);
  };

  useEffect(() => {
    fetchChargers();
  }, []);

  const handleAddCharger = async () => {
    if(!newCharger.name) return;
    const chargerData = {
      name: newCharger.name,
      lat: 12.9716 + (Math.random() - 0.5) * 0.05,
      lng: 77.5946 + (Math.random() - 0.5) * 0.05,
      power_kw: parseInt(newCharger.power),
      price_per_hr: parseFloat(newCharger.price),
      status: 'AVAILABLE',
      connector_type: newCharger.type
    };

    try {
      await fetch('http://localhost:5000/api/chargers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(chargerData)
      });
      fetchChargers();
    } catch (e) {
      setChargers([...chargers, { id: `CHG-${Date.now()}`, ...chargerData, loc: 'Bangalore', power: `${chargerData.power_kw} kW`, price: chargerData.price_per_hr } as any]);
    }
    setIsAddingCharger(false);
    setNewCharger({ name: '', power: '50', price: '60', type: 'CCS2' });
  };

  return (
    <main className="w-full h-screen bg-[#0a0a0c] text-white flex font-sans overflow-hidden">
      
      {/* SIDEBAR */}
      <aside className="w-80 bg-[#0e0e11] border-r border-white/5 p-8 flex flex-col gap-10">
        <div className="flex items-center gap-3 px-2">
          <div className="w-12 h-12 bg-blue-600 rounded-[18px] flex items-center justify-center shadow-lg shadow-blue-600/20">
            <Zap size={28} className="text-white" />
          </div>
          <span className="text-2xl font-black tracking-tighter italic">HUB.</span>
        </div>

        <nav className="flex flex-col gap-2">
          {[
            { id: 'overview', icon: <LayoutDashboard size={20}/>, label: 'Overview' },
            { id: 'chargers', icon: <Zap size={20}/>, label: 'Manage Units' },
            { id: 'revenue', icon: <History size={20}/>, label: 'Transactions' },
            { id: 'profile', icon: <User size={20}/>, label: 'Edit Profile' },
          ].map(item => (
            <button 
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={"flex items-center gap-4 px-5 py-4 rounded-[20px] font-bold transition " + (activeTab === item.id ? "bg-white text-black shadow-xl" : "text-zinc-500 hover:text-white hover:bg-white/5")}
            >
              {item.icon} {item.label}
            </button>
          ))}

          <div className="h-px bg-white/5 my-6" />

          <Link 
            href="/driver" 
            className="flex items-center gap-4 px-5 py-4 rounded-[20px] font-bold text-blue-400 bg-blue-400/5 border border-blue-400/10 hover:bg-blue-400/10 transition group"
          >
            <Map size={20} className="group-hover:scale-110 transition" /> Switch to Driver
          </Link>
        </nav>

        <div className="mt-auto bg-gradient-to-br from-indigo-600 to-blue-700 p-6 rounded-[32px] relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition">
             <ShieldCheck size={80} />
          </div>
          <p className="text-xs text-blue-100 font-bold uppercase tracking-widest mb-1">Host Rating</p>
          <p className="text-3xl font-black text-white">4.9 ★</p>
          <p className="text-[10px] text-blue-200 mt-2 font-bold uppercase tracking-widest">Top 5% Verified Host</p>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <section className="flex-1 p-12 overflow-y-auto bg-gradient-to-br from-[#0a0a0c] via-[#0e0e11] to-[#0a0a0c]">
        <header className="flex justify-between items-center mb-16">
          <div>
            <h1 className="text-5xl font-black tracking-tighter capitalize">{activeTab.replace('overview', 'Dashboard')}</h1>
            <p className="text-zinc-500 font-bold text-sm mt-2 uppercase tracking-widest">Marketplace Control Center</p>
          </div>
          {activeTab === 'chargers' && (
            <button 
              onClick={() => setIsAddingCharger(true)}
              className="bg-white text-black px-8 py-4 rounded-[22px] font-black text-xs uppercase tracking-widest flex items-center gap-3 hover:bg-zinc-200 transition shadow-2xl shadow-white/5"
            >
              <Plus size={18} /> New Station
            </button>
          )}
        </header>

        {activeTab === 'overview' && (
          <div className="space-y-10">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="glass p-10 rounded-[40px] border border-white/5 relative overflow-hidden group">
                <div className="absolute -right-4 -bottom-4 p-4 text-white/5 group-hover:scale-110 transition">
                   <Wallet size={120} />
                </div>
                <p className="text-zinc-500 font-black text-[10px] uppercase tracking-widest mb-3">Total Earnings</p>
                <p className="text-6xl font-black tracking-tighter">₹18.4K</p>
                <div className="mt-8 flex items-center gap-2 text-green-500 text-xs font-black uppercase tracking-widest">
                  <ArrowUpRight size={16} /> +24% growth
                </div>
              </div>

              <div className="glass p-10 rounded-[40px] border border-white/5">
                <p className="text-zinc-500 font-black text-[10px] uppercase tracking-widest mb-3">Today's Revenue</p>
                <p className="text-6xl font-black tracking-tighter">₹{todaysRevenue}</p>
                <p className="mt-8 text-zinc-500 text-[10px] font-black uppercase tracking-widest">{todaysBookings} bookings today</p>
              </div>

              <div className="glass p-10 rounded-[40px] border border-white/5 bg-gradient-to-br from-indigo-900/10 to-blue-900/5 flex flex-col justify-between">
                <div>
                   <div className="flex items-center gap-2 text-indigo-400 mb-3">
                    <Sparkles size={16} />
                    <span className="font-black text-[10px] uppercase tracking-widest">AI Market Insights</span>
                  </div>
                  <p className="text-lg font-bold leading-tight">High demand detected in your area.</p>
                </div>
                <button onClick={() => setIsSmartPricingOpen(true)} className="mt-8 w-full bg-indigo-600 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-indigo-600/20 hover:bg-indigo-500 transition">Apply Smart Pricing</button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="glass p-10 rounded-[40px] border border-white/5">
                <h3 className="font-black text-2xl uppercase tracking-tighter mb-6">Charging Station Usage</h3>
                <Bar 
                  data={{
                    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                    datasets: [{
                      label: 'Sessions',
                      data: [12, 18, 9, 22, 30, 40, 35],
                      backgroundColor: '#3b82f6',
                      borderRadius: 8
                    }]
                  }}
                  options={{ scales: { y: { grid: { color: '#ffffff10' } }, x: { grid: { display: false } } }, plugins: { legend: { display: false } } }}
                />
              </div>

              <div className="glass p-10 rounded-[40px] border border-white/5">
                <h3 className="font-black text-2xl uppercase tracking-tighter mb-6">Weekly Revenue (₹)</h3>
                <Line 
                  data={{
                    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                    datasets: [{
                      label: 'Revenue ₹',
                      data: [1440, 2160, 1080, 2640, 3600, 4800, 4200],
                      borderColor: '#10b981',
                      tension: 0.4,
                      borderWidth: 4,
                      pointBackgroundColor: '#10b981'
                    }]
                  }}
                  options={{ scales: { y: { grid: { color: '#ffffff10' } }, x: { grid: { display: false } } }, plugins: { legend: { display: false } } }}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'chargers' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {chargers.map(chg => (
              <div key={chg.id} className="glass p-10 rounded-[48px] border border-white/5 flex flex-col gap-8 hover:border-white/10 transition group">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-3xl font-black tracking-tighter">{chg.name}</h3>
                    <p className="text-zinc-500 font-bold text-xs uppercase tracking-widest mt-1">{chg.loc} • {chg.power}</p>
                  </div>
                  <div className={"px-5 py-2 rounded-full text-[10px] font-black tracking-widest shadow-xl " + (chg.status === 'AVAILABLE' ? 'bg-green-500 text-white' : 'bg-blue-600 text-white')}>
                    {chg.status}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="bg-white/5 p-6 rounded-[32px] border border-white/5 text-center group-hover:bg-white/10 transition">
                    <p className="text-[10px] text-zinc-600 uppercase font-black mb-1 tracking-widest">Rate</p>
                    <p className="text-3xl font-black">₹{chg.price}</p>
                  </div>
                  <div className="bg-white/5 p-6 rounded-[32px] border border-white/5 text-center group-hover:bg-white/10 transition">
                    <p className="text-[10px] text-zinc-600 uppercase font-black mb-1 tracking-widest">Active Hits</p>
                    <p className="text-3xl font-black">1.2K</p>
                  </div>
                </div>

                <div className="flex gap-4">
                  <button className="flex-1 bg-white/5 hover:bg-white/10 text-white font-black py-5 rounded-[24px] flex items-center justify-center gap-3 border border-white/10 transition uppercase text-xs tracking-widest">
                    <Edit3 size={18} /> Edit Listing
                  </button>
                  <button onClick={() => setChargers(chargers.filter(c => c.id !== chg.id))} className="w-20 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-[24px] flex items-center justify-center border border-red-500/10 transition">
                    <Trash2 size={20} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'revenue' && (
          <div className="glass p-10 rounded-[48px] border border-white/5">
             <div className="flex justify-between items-center mb-12">
                <h3 className="text-3xl font-black tracking-tighter uppercase">Transaction History</h3>
                <button className="flex items-center gap-2 text-zinc-500 text-[10px] font-black uppercase tracking-widest border border-white/10 px-4 py-2 rounded-full"><ArrowDownRight size={14}/> Export CSV</button>
             </div>
             <div className="space-y-4">
                {[1,2,3,4,5].map(i => (
                  <div key={i} className="flex items-center justify-between p-6 bg-white/5 rounded-[32px] border border-white/5 hover:bg-white/10 transition cursor-pointer">
                     <div className="flex items-center gap-6">
                        <div className="w-14 h-14 bg-green-500/10 rounded-2xl flex items-center justify-center text-green-500">
                           <ArrowUpRight size={24} />
                        </div>
                        <div>
                           <p className="font-black text-lg">Booking Payout • #{1042 + i}</p>
                           <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">Sent to Bank • May {i + 1}, 2024</p>
                        </div>
                     </div>
                     <div className="text-right">
                        <p className="text-2xl font-black">₹{(120 * i).toFixed(2)}</p>
                        <p className="text-[10px] font-black text-green-500 uppercase tracking-widest">Completed</p>
                     </div>
                  </div>
                ))}
             </div>
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="max-w-3xl glass p-12 rounded-[48px] border border-white/5 mx-auto">
             <div className="flex flex-col items-center mb-12">
                <div className="relative group">
                   <div className="w-40 h-40 bg-zinc-800 rounded-[48px] flex items-center justify-center text-5xl font-black border-4 border-blue-600 shadow-2xl shadow-blue-600/20 overflow-hidden">
                      {profile.name.split(' ').map(n => n[0]).join('')}
                   </div>
                   <button className="absolute bottom-2 right-2 p-3 bg-white text-black rounded-2xl shadow-xl hover:scale-110 transition"><Camera size={20}/></button>
                </div>
                <h3 className="mt-8 text-3xl font-black tracking-tighter">{profile.name}</h3>
                <p className="text-zinc-500 font-bold text-xs uppercase tracking-widest mt-1">Certified Power Host</p>
             </div>

             <div className="space-y-8">
                <div className="grid grid-cols-2 gap-8">
                   <div className="space-y-3">
                      <label className="text-[10px] font-black text-zinc-600 uppercase tracking-widest ml-1">Full Name</label>
                      <input 
                        type="text" 
                        value={profile.name}
                        onChange={e => setProfile({...profile, name: e.target.value})}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 outline-none font-bold focus:border-blue-600 transition" 
                      />
                   </div>
                   <div className="space-y-3">
                      <label className="text-[10px] font-black text-zinc-600 uppercase tracking-widest ml-1">Email Address</label>
                      <input 
                        type="email" 
                        value={profile.email}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 outline-none font-bold" 
                        readOnly
                      />
                   </div>
                </div>
                <div className="space-y-3">
                   <label className="text-[10px] font-black text-zinc-600 uppercase tracking-widest ml-1">Bio / Host Description</label>
                   <textarea 
                     value={profile.bio}
                     onChange={e => setProfile({...profile, bio: e.target.value})}
                     className="w-full bg-white/5 border border-white/10 rounded-3xl px-6 py-4 outline-none font-bold h-32 resize-none"
                   />
                </div>
                <button className="w-full bg-blue-600 text-white font-black py-6 rounded-[28px] flex items-center justify-center gap-3 uppercase tracking-widest text-xs shadow-xl shadow-blue-600/20 hover:bg-blue-500 transition">
                   <Save size={18} /> Update Marketplace Profile
                </button>
             </div>
          </div>
        )}
      </section>

      {/* ADD CHARGER MODAL OVERLAY */}
      <AnimatePresence>
        {isAddingCharger && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xl flex items-center justify-center p-6">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="glass w-full max-w-xl p-12 rounded-[56px] border border-white/10 shadow-2xl">
              <header className="flex justify-between items-center mb-10">
                <h2 className="text-4xl font-black tracking-tighter uppercase">List Station</h2>
                <button onClick={() => setIsAddingCharger(false)} className="p-4 bg-white/5 rounded-full hover:bg-white/10 transition"><X size={28}/></button>
              </header>
              <div className="space-y-8">
                 <div className="space-y-2">
                   <label className="text-[10px] text-zinc-600 font-black uppercase tracking-widest ml-1">Unique Station Name</label>
                   <input 
                    type="text" 
                    value={newCharger.name}
                    onChange={e => setNewCharger({...newCharger, name: e.target.value})}
                    placeholder="e.g. NeoFast Prime" 
                    className="w-full bg-white/5 border border-white/10 rounded-[24px] px-8 py-5 outline-none focus:border-blue-600 transition font-bold" 
                   />
                 </div>
                 <div className="grid grid-cols-2 gap-8">
                   <div className="space-y-2">
                     <label className="text-[10px] text-zinc-600 font-black uppercase tracking-widest ml-1">Port Type</label>
                     <select 
                        value={newCharger.type}
                        onChange={e => setNewCharger({...newCharger, type: e.target.value})}
                        className="w-full bg-white/5 border border-white/10 rounded-[24px] px-8 py-5 outline-none appearance-none cursor-pointer font-bold"
                     >
                        <option>CCS2</option>
                        <option>Type 2</option>
                        <option>CHAdeMO</option>
                     </select>
                   </div>
                   <div className="space-y-2">
                     <label className="text-[10px] text-zinc-600 font-black uppercase tracking-widest ml-1">Power Output (kW)</label>
                     <input 
                      type="number" 
                      value={newCharger.power}
                      onChange={e => setNewCharger({...newCharger, power: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-[24px] px-8 py-5 outline-none font-bold" 
                     />
                   </div>
                 </div>
                 <div className="space-y-2">
                   <label className="text-[10px] text-zinc-600 font-black uppercase tracking-widest ml-1">Pricing (₹ per Hour)</label>
                   <input 
                    type="number" 
                    value={newCharger.price}
                    onChange={e => setNewCharger({...newCharger, price: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-[24px] px-8 py-5 outline-none font-bold" 
                   />
                 </div>
                 <button onClick={handleAddCharger} className="w-full bg-white text-black font-black py-6 rounded-[28px] text-sm uppercase tracking-[0.2em] shadow-2xl hover:bg-zinc-200 transition flex items-center justify-center gap-3">
                   Confirm Listing <ChevronRight size={20} />
                 </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SMART PRICING MODAL */}
      <AnimatePresence>
        {isSmartPricingOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xl flex items-center justify-center p-6">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="glass w-full max-w-xl p-12 rounded-[56px] border border-white/10 shadow-2xl">
              <header className="flex justify-between items-center mb-10">
                <h2 className="text-4xl font-black tracking-tighter uppercase flex items-center gap-3"><Sparkles className="text-indigo-400"/> Smart Pricing</h2>
                <button onClick={() => setIsSmartPricingOpen(false)} className="p-4 bg-white/5 rounded-full hover:bg-white/10 transition"><X size={28}/></button>
              </header>
              <div className="space-y-8">
                 <div className="bg-indigo-600/10 border border-indigo-500/20 p-6 rounded-3xl">
                    <p className="text-indigo-400 font-bold text-xs uppercase tracking-widest mb-2">Market Analysis (3km Radius)</p>
                    <div className="flex justify-between items-end">
                       <div>
                          <p className="text-sm font-bold text-zinc-300">Nearby Chargers: <span className="text-white">4 Stations</span></p>
                          <p className="text-sm font-bold text-zinc-300">Demand Level: <span className="text-red-400">HIGH</span></p>
                       </div>
                       <div className="text-right">
                          <p className="text-xs font-black uppercase text-zinc-500 tracking-widest">Average Rate</p>
                          <p className="text-3xl font-black">₹68/hr</p>
                       </div>
                    </div>
                 </div>

                 <div className="space-y-4">
                    <p className="font-bold text-lg">AI Recommendation:</p>
                    <div className="bg-white/5 border border-white/10 p-6 rounded-3xl">
                       <p className="text-4xl font-black text-green-400 mb-2">₹72/hr</p>
                       <p className="text-sm text-zinc-400 font-bold">Reason: High demand and low competitor availability allow for a 15% rate increase without losing utilization.</p>
                    </div>
                 </div>

                 <div className="flex gap-4">
                   <button onClick={() => setIsSmartPricingOpen(false)} className="flex-1 bg-white text-black font-black py-6 rounded-[28px] text-xs uppercase tracking-widest shadow-2xl hover:bg-zinc-200 transition">
                     Apply ₹72/hr
                   </button>
                   <button onClick={() => setIsSmartPricingOpen(false)} className="flex-1 bg-white/5 text-white font-black py-6 rounded-[28px] text-xs uppercase tracking-widest hover:bg-white/10 transition border border-white/10">
                     Keep Current
                   </button>
                 </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
