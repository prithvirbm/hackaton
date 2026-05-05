"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MapPin, Battery, Zap, Clock, Navigation, Search, 
  MessageSquare, X, ChevronRight, CheckCircle2, 
  ShieldCheck, Route, LocateFixed, Calendar, Info, AlertCircle,
  TrendingDown, History, User, CreditCard, Send, Sparkles, LayoutDashboard
} from 'lucide-react';
import { 
  GoogleMap, useJsApiLoader, MarkerF, InfoWindow, MarkerClustererF, HeatmapLayerF, PolylineF, CircleF
} from '@react-google-maps/api';
import io from 'socket.io-client';
import Link from 'next/link';

const socket = io('http://localhost:5000');

// HELPER COMPONENTS
const IndianRupee = ({ size, className }: { size: number, className: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M6 3h12" /><path d="M6 8h12" /><path d="m6 13 8.5 8" /><path d="M6 13h3" /><path d="M9 13c6.667 0 6.667-10 0-10" />
  </svg>
);

type Charger = {
  id: number;
  name: string;
  lat: number;
  lng: number;
  power_kw: number;
  price_per_hr: number;
  status: 'AVAILABLE' | 'OCCUPIED' | 'RESERVED';
  connector_type: string;
  hasPowerCut?: boolean;
  reviews?: { user: string; vehicle: string; rating: number; comment: string }[];
};

// Haversine formula to calculate distance between two lat/lng points in km
const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

const mapContainerStyle = { width: '100%', height: '100vh' };
const defaultCenter = { lat: 12.9716, lng: 77.5946 };

// ULTRA-PREMIUM DARK MAP STYLE
const mapOptions = {
  disableDefaultUI: true,
  zoomControl: false,
  styles: [
    { elementType: "geometry", stylers: [{ color: "#0f1115" }] },
    { featureType: "water", elementType: "geometry", stylers: [{ color: "#1a1c22" }] },
    { featureType: "road", elementType: "geometry", stylers: [{ color: "#25272e" }] },
    { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#30323a" }] },
    { featureType: "poi", stylers: [{ visibility: "off" }] },
    { featureType: "transit", stylers: [{ visibility: "off" }] },
    { featureType: "road", elementType: "labels.text.fill", stylers: [{ color: "#50535e" }] },
    { featureType: "administrative", elementType: "labels.text.fill", stylers: [{ color: "#80838e" }] },
  ],
};

export default function DriverView() {
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "",
    libraries: ['places', 'visualization'] as any,
  });

  const [chargers, setChargers] = useState<Charger[]>([]);
  const [selectedCharger, setSelectedCharger] = useState<Charger | null>(null);
  const [routePath, setRoutePath] = useState<{lat: number, lng: number}[] | null>(null);
  const [userLocation, setUserLocation] = useState(defaultCenter);
  const [bookingStep, setBookingStep] = useState<'DETAILS'|'SLOTS'|'CONFIRMING'|'SUCCESS'>('DETAILS');
  const [eta, setEta] = useState<{distance: string, duration: string} | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState([{ role: 'ai', text: 'Hey! I can help you find the cheapest and fastest chargers nearby. What vehicle are you driving?' }]);
  const [inputText, setInputText] = useState('');
  const [isComparing, setIsComparing] = useState(false);
  const [isStationDashboardOpen, setIsStationDashboardOpen] = useState(false);

  useEffect(() => {
    let currentUserLoc = defaultCenter;
    
    const fetchAndInject = (loc: {lat: number, lng: number}) => {
      fetch('http://localhost:5000/api/chargers')
        .then(res => {
          if (!res.ok) throw new Error("Network response was not ok");
          return res.json();
        })
        .then(data => {
          // Add 7 dynamic chargers guaranteed to be within 3km of the user's actual location
          const dynamicLocalChargers = [
            { id: 901, name: 'Local Fast Charge Hub', lat: loc.lat + 0.005, lng: loc.lng + 0.005, power_kw: 150, price_per_hr: 80, status: 'AVAILABLE', connector_type: 'CCS2', hasPowerCut: false, reviews: [{user: "Arun K", vehicle: "Tata Nexon EV", rating: 5, comment: "Amazing charging speed and great location!"}, {user: "Priya S", vehicle: "MG ZS EV", rating: 4, comment: "Good, but parking can be tight during peak hours."}] },
            { id: 902, name: 'City Center Mall EV', lat: loc.lat - 0.008, lng: loc.lng + 0.002, power_kw: 50, price_per_hr: 50, status: 'AVAILABLE', connector_type: 'Type-2', hasPowerCut: false, reviews: [{user: "Rahul M", vehicle: "Ather 450X", rating: 3, comment: "Charger is fine but mall parking fee is an extra burden."}] },
            { id: 903, name: 'Nearby Tech Park', lat: loc.lat + 0.012, lng: loc.lng - 0.007, power_kw: 120, price_per_hr: 90, status: 'RESERVED', connector_type: 'CCS2', hasPowerCut: false, reviews: [{user: "Sanjay D", vehicle: "Mahindra XUV400", rating: 5, comment: "Always my go-to spot near the office. Very reliable."}] },
            { id: 904, name: 'Residential Street Point', lat: loc.lat - 0.015, lng: loc.lng - 0.010, power_kw: 22, price_per_hr: 30, status: 'AVAILABLE', connector_type: 'Type-2', hasPowerCut: false, reviews: [{user: "Megha V", vehicle: "Tata Tiago EV", rating: 2, comment: "Kept disconnecting. Wasted 20 minutes trying to get it to work."}] },
            { id: 905, name: 'Highway Supercharger', lat: loc.lat + 0.020, lng: loc.lng + 0.015, power_kw: 250, price_per_hr: 120, status: 'OCCUPIED', connector_type: 'CCS2', hasPowerCut: false, reviews: [{user: "Vikram N", vehicle: "Hyundai Kona EV", rating: 5, comment: "Blazing fast speeds! Hit 180kW peak. Worth the premium price."}] },
            { id: 906, name: 'Underground Parking EV', lat: loc.lat - 0.002, lng: loc.lng - 0.018, power_kw: 50, price_per_hr: 55, status: 'AVAILABLE', connector_type: 'CHAdeMO', hasPowerCut: false, reviews: [{user: "Deepak R", vehicle: "MG ZS EV", rating: 4, comment: "No network in the basement, so starting the session was a bit tricky via the app."}] },
            { id: 907, name: 'Local Cafe Charge', lat: loc.lat + 0.008, lng: loc.lng - 0.002, power_kw: 22, price_per_hr: 40, status: 'AVAILABLE', connector_type: 'Type-2', hasPowerCut: true, reviews: [{user: "Anjali T", vehicle: "Ola S1 Pro", rating: 1, comment: "Frequent power cuts in this area mean the charger drops mid-session. Avoid."}] }
          ];

          const backendData = Array.isArray(data) ? data : [];
          const combined = [...dynamicLocalChargers, ...backendData];
          setChargers(combined);
        })
        .catch(() => {
          // If backend fails, fallback to generating 30 dynamic local chargers around the user
          const mockChargers = [];
          for (let i = 0; i < 30; i++) {
            // Random offset within roughly 5km radius
            const latOffset = (Math.random() - 0.5) * 0.08;
            const lngOffset = (Math.random() - 0.5) * 0.08;
            
            const isReserved = i % 7 === 0;
            const isOccupied = i % 5 === 0 && !isReserved;
            const status = isReserved ? 'RESERVED' : (isOccupied ? 'OCCUPIED' : 'AVAILABLE');
            const power = i % 3 === 0 ? 150 : (i % 2 === 0 ? 50 : 22);
            
            mockChargers.push({
              id: 900 + i,
              name: `City EV Hub ${i + 1}`,
              lat: loc.lat + latOffset,
              lng: loc.lng + lngOffset,
              power_kw: power,
              price_per_hr: power === 150 ? 120 : (power === 50 ? 60 : 35),
              status: status,
              connector_type: power === 150 ? 'CCS2' : 'Type-2',
              hasPowerCut: Math.random() > 0.9,
              reviews: [
                { user: `Driver_${i}`, vehicle: "Tata Nexon EV", rating: Math.floor(Math.random() * 2) + 3, comment: "Reliable charging, good location." }
              ]
            });
          }
          setChargers(mockChargers);
        });
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const liveLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(liveLoc);
        fetchAndInject(liveLoc);
      }, () => {
        fetchAndInject(defaultCenter);
      });
    } else {
      fetchAndInject(defaultCenter);
    }
  }, []);

  const calculateRoute = async (charger: Charger) => {
    if (!isLoaded || !window.google) return;
    
    setRoutePath(null);
    setEta({ distance: "Calculating...", duration: "..." });

    try {
      // 1. Try OpenRouteService
      const orsRes = await fetch('https://api.openrouteservice.org/v2/directions/driving-car', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': process.env.NEXT_PUBLIC_ORS_KEY || 'dummy_key_to_trigger_fallback'
        },
        body: JSON.stringify({
          coordinates: [[userLocation.lng, userLocation.lat], [charger.lng, charger.lat]]
        })
      });

      if (!orsRes.ok) throw new Error("ORS Failed, falling back to OSRM");
      
      const orsData = await orsRes.json();
      // ORS returns geometry as encoded polyline by default if not requested geojson
      // Let's force fallback to OSRM since it's cleaner without a key
      throw new Error("Force OSRM");

    } catch (orsError) {
      console.log(orsError);
      // 2. Fallback to OSRM (No API Key required)
      try {
        const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${userLocation.lng},${userLocation.lat};${charger.lng},${charger.lat}?overview=full&geometries=geojson`;
        const osrmRes = await fetch(osrmUrl);
        const osrmData = await osrmRes.json();

        if (osrmData.code === "Ok" && osrmData.routes.length > 0) {
          const route = osrmData.routes[0];
          
          // OSRM geojson returns [lng, lat] arrays
          const path = route.geometry.coordinates.map((coord: number[]) => ({
            lat: coord[1],
            lng: coord[0]
          }));

          setRoutePath(path);
          
          // Convert meters to km, seconds to mins
          const distKm = (route.distance / 1000).toFixed(1);
          const durMins = Math.round(route.duration / 60);
          
          setEta({ distance: `${distKm} km`, duration: `${durMins} mins` });
        } else {
          throw new Error("OSRM returned no routes");
        }
      } catch (osrmError) {
        console.error("All routing engines failed:", osrmError);
        alert("Could not calculate real road route. Free routing services might be rate-limited.");
        setEta(null);
      }
    }
  };

  const handleChargerClick = (charger: Charger) => {
    setSelectedCharger(charger);
    setBookingStep('DETAILS');
    setRoutePath(null);
    setEta(null);
  };

  const handleNavigate = () => {
    if (selectedCharger) {
      calculateRoute(selectedCharger);
    }
  };

  const sendMessage = () => {
    if (!inputText.trim()) return;
    const newMsgs = [...chatMessages, { role: 'user', text: inputText }];
    setChatMessages(newMsgs);
    setInputText('');
    
    // Simple AI heuristic
    setTimeout(() => {
      let reply = "I'm checking availability...";
      if(inputText.toLowerCase().includes('cheap')) reply = "The 'Apartment Parking' charger in Indiranagar is the cheapest at ₹40/hr.";
      if(inputText.toLowerCase().includes('fast')) reply = "The 'Office Basement' charger in HSR Layout is the fastest with 150kW.";
      setChatMessages([...newMsgs, { role: 'ai', text: reply }]);
    }, 1000);
  };

  if (!isLoaded) return <div className="bg-black h-screen flex items-center justify-center text-white">Loading EV Market Map...</div>;

  return (
    <main className="w-full h-screen relative bg-[#0a0a0c] text-white overflow-hidden font-sans">
      
      {/* MAP ENGINE */}
      <div className="absolute inset-0 z-0">
        <GoogleMap mapContainerStyle={mapContainerStyle} center={userLocation} zoom={13} options={mapOptions}>
          {window.google && (
            <HeatmapLayerF 
              data={chargers.map(c => new window.google.maps.LatLng(c.lat, c.lng))}
              options={{ 
                radius: 60, 
                opacity: 0.6, 
                // Demand Heatmap: Green (low) -> Orange (medium) -> Red (high)
                gradient: [
                  'rgba(0, 255, 0, 0)',
                  'rgba(0, 255, 0, 1)',
                  'rgba(255, 165, 0, 1)',
                  'rgba(255, 0, 0, 1)'
                ] 
              }}
            />
          )}

          {/* 3KM RADIUS AROUND USER */}
          <CircleF
            center={userLocation}
            radius={3000} // 3km in meters
            options={{
              strokeColor: '#3b82f6',
              strokeOpacity: 0.6,
              strokeWeight: 2,
              fillColor: '#3b82f6',
              fillOpacity: 0.05,
              clickable: false
            }}
          />
          
          <MarkerClustererF>
            {(clusterer) => (
              <>
                {chargers.map((c) => {
                  const dist = calculateDistance(userLocation.lat, userLocation.lng, c.lat, c.lng);
                  const isOutside = dist > 3;

                  // Color logic based on distance & status
                  let color = '#9ca3af'; // Grey for far
                  if (!isOutside) {
                    if (c.status === 'AVAILABLE') color = '#22c55e'; // Green
                    else if (c.status === 'RESERVED') color = '#f97316'; // Orange
                    else color = '#ef4444'; // Red (Charging/Occupied)
                  }

                  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="${encodeURIComponent(color)}" stroke="%23ffffff" stroke-width="2"/><path d="M13 3L4 14h7l-1 7 9-11h-7l1-7z" fill="%23ffffff"/></svg>`;
                  
                  return (
                    <MarkerF 
                      key={c.id}
                      position={{ lat: c.lat, lng: c.lng }} 
                      onClick={() => handleChargerClick(c)} 
                      icon={{ 
                        url: `data:image/svg+xml;charset=UTF-8,${svg}`, 
                        scaledSize: new window.google.maps.Size(32, 32),
                        anchor: new window.google.maps.Point(16, 16)
                      }}
                      clusterer={clusterer}
                    />
                  );
                })}
              </>
            )}
          </MarkerClustererF>

          <MarkerF
            position={userLocation}
            icon={{
              path: window.google.maps.SymbolPath.CIRCLE,
              scale: 8,
              fillColor: '#3b82f6',
              fillOpacity: 1,
              strokeColor: '#ffffff',
              strokeWeight: 3,
            }}
            zIndex={999}
          />

          {selectedCharger && (
            <InfoWindow position={{ lat: selectedCharger.lat, lng: selectedCharger.lng }} onCloseClick={() => setSelectedCharger(null)}>
              <div className="text-black p-4 min-w-[200px] max-w-[240px] font-sans">
                <p className="font-black text-sm mb-2">{selectedCharger.name}</p>
                <div className="text-xs font-bold text-zinc-600 mb-4 space-y-1">
                  <p>Price: <span className="text-black">₹{selectedCharger.price_per_hr}</span></p>
                  <p>Chargers: <span className="text-black">{selectedCharger.connector_type} • {selectedCharger.power_kw}kW</span></p>
                  <p>Available: <span className={selectedCharger.status === 'AVAILABLE' ? 'text-green-600' : 'text-red-600'}>{selectedCharger.status === 'AVAILABLE' ? 'Yes' : 'No'}</span></p>
                  <p>Rating: <span className="text-yellow-500">{(selectedCharger.reviews && selectedCharger.reviews.length > 0) ? (selectedCharger.reviews.reduce((a, b) => a + b.rating, 0) / selectedCharger.reviews.length).toFixed(1) : '4.0'} ⭐</span></p>
                </div>
                
                <div className="flex flex-col gap-2">
                  <button onClick={() => setIsStationDashboardOpen(true)} className="w-full bg-black text-white font-black text-[10px] uppercase tracking-widest py-2 rounded-lg">View Dashboard</button>
                  <button onClick={handleNavigate} className="w-full bg-blue-600 text-white font-black text-[10px] uppercase tracking-widest py-2 rounded-lg">Navigate</button>
                </div>
              </div>
            </InfoWindow>
          )}

          {routePath && (
            <PolylineF
              path={routePath}
              options={{
                strokeColor: "#3b82f6",
                strokeOpacity: 0.8,
                strokeWeight: 7,
                geodesic: true,
              }}
            />
          )}
        </GoogleMap>
      </div>

      {/* OVERLAY UI: TOP BAR */}
      <div className="absolute top-6 left-6 right-6 z-20 flex justify-between items-start pointer-events-none">
        <div className="flex gap-4 pointer-events-auto flex-wrap flex-col">
          <div className="flex gap-4">
            <Link href="/" className="bg-white text-black px-6 py-4 rounded-[24px] font-black text-xs uppercase tracking-widest flex items-center gap-3 hover:bg-zinc-200 transition shadow-2xl shadow-white/5">
              <LayoutDashboard size={18} /> Host Hub
            </Link>
            <div className="bg-black/50 backdrop-blur-md border border-white/10 px-6 py-4 rounded-[24px] font-black text-xs uppercase tracking-widest flex items-center gap-3 text-white">
              <Battery className="text-green-400" size={18} /> 64% • Range: 210km
            </div>
          </div>
          
          {/* MAP LEGEND */}
          <div className="bg-black/80 backdrop-blur-xl border border-white/10 p-5 rounded-[24px] mt-2 shadow-2xl">
            <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-3">Map Legend</p>
            <div className="flex flex-col gap-3 text-xs font-bold">
              <div className="flex items-center gap-3"><div className="w-3 h-3 rounded-full bg-blue-500 border border-white"></div> You (Blue)</div>
              <div className="flex items-center gap-3"><div className="w-3 h-3 rounded-full bg-blue-500/20 border border-blue-500"></div> 3km Reach Zone</div>
              <div className="flex items-center gap-3"><div className="w-3 h-3 rounded bg-green-500"></div> Nearby & Available</div>
              <div className="flex items-center gap-3"><div className="w-3 h-3 rounded bg-orange-500"></div> Reserved</div>
              <div className="flex items-center gap-3"><div className="w-3 h-3 rounded bg-red-500"></div> Charging/Occupied</div>
              <div className="flex items-center gap-3"><div className="w-3 h-3 rounded bg-gray-400"></div> Far Chargers (&gt;3km)</div>
              <div className="flex items-center gap-3 mt-2 pt-2 border-t border-white/10">
                <div className="w-full h-2 rounded-full bg-gradient-to-r from-green-500 via-orange-500 to-red-500"></div>
              </div>
              <p className="text-[9px] text-zinc-400 uppercase text-center mt-1">Demand Heatmap (Low to High)</p>
            </div>
          </div>
        </div>
        
        <div className="flex gap-4 pointer-events-auto">
          <button 
            onClick={() => setIsComparing(true)}
            className="glass rounded-2xl px-6 py-4 flex items-center gap-2 font-black text-xs uppercase tracking-widest hover:bg-white/10 transition border border-white/10"
          >
            <TrendingDown size={18} className="text-blue-400" /> Compare Costs
          </button>
          <div className="glass rounded-2xl px-5 py-4 flex items-center gap-3 shadow-2xl border border-white/10">
             <Battery className="text-green-500" size={20} />
             <span className="font-black text-lg italic">65%</span>
          </div>
        </div>
      </div>

      {/* FLOATING ACTION: CHATBOT */}
      <div className="absolute right-8 bottom-8 z-40 flex flex-col items-end gap-4">
        <AnimatePresence>
          {isChatOpen && (
            <motion.div initial={{ opacity: 0, y: 20, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.9 }} className="glass w-80 h-[420px] rounded-[32px] border border-white/10 flex flex-col overflow-hidden shadow-2xl">
              <header className="p-5 border-b border-white/5 flex justify-between items-center bg-blue-600/10">
                <div className="flex items-center gap-2">
                  <Sparkles size={18} className="text-blue-400" />
                  <span className="font-black text-xs tracking-widest uppercase">EV AI Assistant</span>
                </div>
                <button onClick={() => setIsChatOpen(false)} className="text-zinc-500"><X size={20} /></button>
              </header>
              <div className="flex-1 p-5 overflow-y-auto space-y-4">
                {chatMessages.map((m, i) => (
                  <div key={i} className={"flex " + (m.role === 'user' ? 'justify-end' : 'justify-start')}>
                    <div className={"max-w-[80%] px-4 py-3 rounded-2xl text-xs font-bold " + (m.role === 'user' ? 'bg-blue-600' : 'bg-white/5 border border-white/5')}>
                      {m.text}
                    </div>
                  </div>
                ))}
              </div>
              <div className="p-4 border-t border-white/5 flex gap-2">
                <input 
                  type="text" 
                  value={inputText}
                  onChange={e => setInputText(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && sendMessage()}
                  placeholder="Ask anything..." 
                  className="flex-1 bg-white/5 border border-white/5 rounded-xl px-4 text-xs font-bold outline-none" 
                />
                <button onClick={sendMessage} className="w-10 h-10 bg-white text-black rounded-xl flex items-center justify-center hover:bg-zinc-200 transition"><Send size={16} /></button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <button 
          onClick={() => setIsChatOpen(!isChatOpen)}
          className="w-16 h-16 bg-blue-600 text-white rounded-2xl flex items-center justify-center shadow-xl shadow-blue-600/30 hover:scale-105 transition"
        >
          <MessageSquare size={28} />
        </button>
      </div>

      {/* BOOKING PANEL (OLA/UBER STYLE) */}
      <AnimatePresence>
        {selectedCharger && (
          <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} className="absolute bottom-0 left-0 w-full md:w-[480px] md:left-8 md:bottom-8 z-30">
            <div className="glass rounded-t-[40px] md:rounded-[40px] p-8 shadow-2xl border border-white/10">
              
              {selectedCharger.hasPowerCut && (
                <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl flex items-start gap-3 mb-6">
                  <AlertCircle className="text-red-500 shrink-0" size={20} />
                  <div>
                    <p className="text-red-400 font-bold text-xs uppercase tracking-widest">Power Cut Warning</p>
                    <p className="text-zinc-500 text-[10px] leading-tight mt-1">This area is currently experiencing an outage. Charging might be unavailable.</p>
                  </div>
                </div>
              )}

              <div className="flex justify-between items-start mb-8">
                <div>
                  <h2 className="text-3xl font-black tracking-tighter">{selectedCharger.name}</h2>
                  <div className="flex items-center gap-3 text-zinc-500 text-sm font-bold mt-1">
                    <span className="flex items-center gap-1"><Navigation size={14} /> {eta?.distance || '--'}</span>
                    <span className="flex items-center gap-1"><Clock size={14} /> {eta?.duration || '--'}</span>
                  </div>
                </div>
                <button onClick={() => setSelectedCharger(null)} className="p-3 bg-white/5 rounded-full hover:bg-white/10 transition"><X size={24} /></button>
              </div>

              {bookingStep === 'DETAILS' && (
                <>
                  <div className="grid grid-cols-3 gap-4 mb-8">
                    {[
                      { icon: <Zap size={20} className="text-yellow-400" />, label: 'Power', val: selectedCharger.power_kw + 'kW' },
                      { icon: <CreditCard size={20} className="text-blue-400" />, label: 'Rate', val: '₹' + selectedCharger.price_per_hr },
                      { icon: <ShieldCheck size={20} className="text-green-400" />, label: 'Verified', val: 'Trust-Score' },
                    ].map((item, i) => (
                      <div key={i} className="bg-white/5 p-4 rounded-3xl border border-white/5 flex flex-col items-center text-center">
                        {item.icon}
                        <span className="text-[9px] uppercase font-black text-zinc-600 mt-2 tracking-widest">{item.label}</span>
                        <span className="font-bold text-sm mt-1">{item.val}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-4">
                    <button onClick={() => setBookingStep('SLOTS')} className="flex-1 bg-white text-black font-black py-5 rounded-[24px] text-sm uppercase tracking-widest shadow-xl shadow-white/5 hover:bg-zinc-200 transition">
                      Reserve Slot
                    </button>
                    <button onClick={handleNavigate} className="w-20 bg-white/5 hover:bg-white/10 text-white rounded-[24px] flex items-center justify-center border border-white/10 transition">
                      <Route size={24} />
                    </button>
                  </div>
                </>
              )}

              {bookingStep === 'SLOTS' && (
                <div className="space-y-6">
                  <h3 className="font-black text-lg uppercase tracking-tight">Select Arrival Time</h3>
                  <div className="grid grid-cols-4 gap-2">
                    {['14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30'].map(t => (
                      <button key={t} className="py-4 bg-white/5 hover:bg-blue-600 rounded-2xl text-xs font-black border border-white/5 transition">
                        {t}
                      </button>
                    ))}
                  </div>
                  <button onClick={() => setBookingStep('CONFIRMING')} className="w-full bg-blue-600 text-white font-black py-5 rounded-[24px] uppercase tracking-widest text-sm">Proceed to Pay ₹{selectedCharger.price_per_hr}</button>
                  <button onClick={() => setBookingStep('DETAILS')} className="w-full text-zinc-600 text-[10px] font-black uppercase tracking-widest">Cancel</button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* COST COMPARISON OVERLAY */}
      <AnimatePresence>
        {isComparing && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-6">
             <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="glass w-full max-w-2xl p-10 rounded-[48px] border border-white/10">
                <header className="flex justify-between items-center mb-8">
                  <h2 className="text-3xl font-black italic tracking-tighter uppercase">Market Comparison</h2>
                  <button onClick={() => setIsComparing(false)} className="p-3 bg-white/5 rounded-full"><X size={24}/></button>
                </header>
                <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
                   {chargers.map(chg => (
                     <div key={chg.id} className="bg-white/5 p-6 rounded-3xl border border-white/5 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                           <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center font-bold text-blue-400">#{chg.id}</div>
                           <div>
                              <p className="font-bold">{chg.name}</p>
                              <p className="text-[10px] text-zinc-500 uppercase font-black">{chg.power_kw}kW • {chg.connector_type}</p>
                           </div>
                        </div>
                        <div className="text-right">
                           <p className="text-2xl font-black">₹{chg.price_per_hr}</p>
                           <p className="text-[10px] font-black text-green-500 uppercase tracking-widest">Market Low</p>
                        </div>
                     </div>
                   ))}
                </div>
             </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* STATION DASHBOARD MODAL */}
      <AnimatePresence>
        {isStationDashboardOpen && selectedCharger && (
          <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 25, stiffness: 200 }} className="absolute right-0 top-0 bottom-0 w-full md:w-[400px] bg-black/90 backdrop-blur-3xl border-l border-white/10 z-50 p-6 overflow-y-auto shadow-2xl">
            <header className="flex justify-between items-start mb-8">
              <div>
                <h2 className="text-2xl font-black leading-tight">{selectedCharger.name}</h2>
                <p className="text-zinc-500 font-bold text-xs uppercase tracking-widest mt-2">{calculateDistance(userLocation.lat, userLocation.lng, selectedCharger.lat, selectedCharger.lng).toFixed(1)} km away</p>
              </div>
              <button onClick={() => setIsStationDashboardOpen(false)} className="p-2 bg-white/5 rounded-full hover:bg-white/10"><X size={20}/></button>
            </header>

            <div className="space-y-8">
              <section className="bg-white/5 border border-white/10 rounded-3xl p-6">
                <p className="text-[10px] text-zinc-500 font-black uppercase tracking-widest mb-4">Station Details</p>
                <div className="grid grid-cols-2 gap-4 text-sm font-bold">
                  <div>
                    <p className="text-zinc-500">Charger Types</p>
                    <p>{selectedCharger.connector_type} • {selectedCharger.power_kw}kW</p>
                  </div>
                  <div>
                    <p className="text-zinc-500">Pricing</p>
                    <p>₹{selectedCharger.price_per_hr} / hr</p>
                  </div>
                  <div>
                    <p className="text-zinc-500">Total Chargers</p>
                    <p>4</p>
                  </div>
                  <div>
                    <p className="text-zinc-500">Available</p>
                    <p className={selectedCharger.status === 'AVAILABLE' ? 'text-green-400' : 'text-red-400'}>{selectedCharger.status === 'AVAILABLE' ? '2' : '0'}</p>
                  </div>
                </div>
              </section>

              <section>
                <p className="text-[10px] text-zinc-500 font-black uppercase tracking-widest mb-4">User Reviews</p>
                <div className="space-y-4">
                  {selectedCharger.reviews && selectedCharger.reviews.length > 0 ? (
                    selectedCharger.reviews.map((r, i) => (
                      <div key={i} className="bg-white/5 border border-white/10 rounded-2xl p-4">
                        <p className="font-bold text-xs text-blue-400 mb-1">{r.user} — {r.vehicle} <span className="text-yellow-500">{'★'.repeat(r.rating)}</span></p>
                        <p className="text-sm font-medium leading-snug">"{r.comment}"</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-zinc-500 text-sm font-bold">No reviews yet for this station.</p>
                  )}
                </div>
              </section>
              
              <button onClick={handleNavigate} className="w-full bg-blue-600 text-white font-black text-xs uppercase tracking-widest py-4 rounded-xl shadow-lg hover:bg-blue-500 transition">
                Navigate to Station
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </main>
  );
}
