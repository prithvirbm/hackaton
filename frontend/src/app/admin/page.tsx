"use client";

import React from 'react';
import { motion } from 'framer-motion';
import { Map, AlertCircle, TrendingUp, Users } from 'lucide-react';

export default function AdminDashboard() {
  return (
    <main className="w-full min-h-screen bg-[#0a0a0c] text-white p-8 font-sans">
      <header className="mb-10">
        <h1 className="text-4xl font-black text-red-500">Admin Controls</h1>
        <p className="text-zinc-400 mt-2">Platform-wide analytics and demand heatmap.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {[
          { title: 'Total Users', val: '12,450', icon: <Users /> },
          { title: 'Active Chargers', val: '840', icon: <Map /> },
          { title: 'Transactions (24h)', val: '₹1.2M', icon: <TrendingUp /> },
          { title: 'Flagged Listings', val: '12', icon: <AlertCircle className="text-red-500" /> }
        ].map((stat, i) => (
          <div key={i} className="glass p-6 rounded-3xl shadow-xl flex flex-col justify-between h-32 border border-white/5">
            <div className="flex justify-between text-zinc-400">
              <span className="font-bold">{stat.title}</span>
              {stat.icon}
            </div>
            <p className="text-3xl font-black">{stat.val}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 glass p-6 rounded-3xl shadow-xl relative overflow-hidden h-[500px]">
          <h3 className="font-bold text-xl mb-4 relative z-10 flex items-center gap-2">
            <Map size={20} className="text-red-500"/> Demand Heatmap
          </h3>
          
          {/* FAKE HEATMAP */}
          <div className="absolute inset-0 top-16 bg-[#111] rounded-b-3xl overflow-hidden"
               style={{ backgroundImage: 'radial-gradient(#333 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
            
            <motion.div 
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 0.6 }}
              transition={{ duration: 1 }}
              className="absolute top-1/4 left-1/4 w-[300px] h-[300px] bg-red-600 blur-[60px] rounded-full"
            />
            <motion.div 
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 0.4 }}
              transition={{ duration: 1, delay: 0.2 }}
              className="absolute top-1/2 left-2/3 w-[250px] h-[250px] bg-orange-500 blur-[50px] rounded-full"
            />
             <motion.div 
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 0.5 }}
              transition={{ duration: 1, delay: 0.4 }}
              className="absolute bottom-1/4 left-1/2 w-[200px] h-[200px] bg-yellow-500 blur-[40px] rounded-full"
            />

            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <p className="text-white/50 font-bold bg-black/40 px-4 py-2 rounded-full backdrop-blur-md">
                Live High-Demand Zones
              </p>
            </div>
          </div>
        </div>

        <div className="glass p-6 rounded-3xl shadow-xl flex flex-col">
          <h3 className="font-bold text-xl mb-6">Action Items</h3>
          
          <div className="space-y-4 flex-1">
            <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl">
              <h4 className="font-bold text-red-400 text-sm">Approve Pending Chargers</h4>
              <p className="text-xs text-zinc-400 mt-1">45 listings awaiting verification</p>
              <button className="mt-3 w-full bg-red-500 hover:bg-red-600 text-white font-bold py-2 rounded-xl transition text-sm">Review Now</button>
            </div>

            <div className="bg-white/5 p-4 rounded-2xl">
              <h4 className="font-bold text-blue-400 text-sm">Capacity Warning</h4>
              <p className="text-xs text-zinc-400 mt-1">Zone C is operating at 95% utilization. Recommend owners to increase pricing.</p>
              <button className="mt-3 w-full bg-white/10 hover:bg-white/20 text-white font-bold py-2 rounded-xl transition text-sm">Send Push Notification</button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
