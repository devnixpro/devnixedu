import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Hero() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [isVideoOpen, setIsVideoOpen] = useState(false);

  return (
    <section className="relative overflow-hidden pt-6 pb-16 lg:pt-10 lg:pb-24 bg-gradient-to-b from-blue-50/40 via-white to-white text-[#12151C]">
      <div className="max-w-7xl mx-auto px-6 relative z-10 animate-hero-entrance">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Content */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-[#0077F5] text-xs font-bold tracking-wider uppercase shadow-sm">
              ⚡ SMART SCHOOL MANAGEMENT SOFTWARE
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#12151C] leading-[1.15]">
              Manage Your School Smarter with <span className="text-[#0077F5]">DevNixEdu</span>
            </h1>

            <p className="text-gray-700 text-sm sm:text-base font-semibold leading-relaxed">
              A Complete School Management System to Simplify Your Daily School Operations.
            </p>

            <p className="text-gray-600 text-xs sm:text-sm leading-relaxed">
              Manage students, teachers, attendance, fee collection, examinations, and academic records through one centralized platform. DevNixEdu brings essential school management tools together, helping educational institutions reduce paperwork, organize information, and manage everyday activities more efficiently.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="w-full sm:w-auto px-7 py-3.5 bg-[#0077F5] hover:bg-blue-600 font-bold rounded-xl shadow-xl shadow-[#0077F5]/20 transition-all duration-300 hover:-translate-y-0.5 text-sm text-white"
              >
                Request a Free Demo →
              </button>

              <button
                type="button"
                onClick={() => setIsVideoOpen(true)}
                className="w-full sm:w-auto px-6 py-3.5 bg-white hover:bg-gray-50 font-bold rounded-xl border border-gray-300 shadow-sm transition-all duration-300 hover:-translate-y-0.5 text-sm text-[#12151C] flex items-center justify-center gap-2"
              >
                <span className="w-6 h-6 rounded-full bg-blue-50 text-[#0077F5] flex items-center justify-center text-xs font-extrabold border border-blue-200">▶</span>
                Watch video
              </button>
            </div>

            {/* Supporting Highlights Badges */}
            <div className="pt-4 border-t border-gray-200">
              <div className="grid grid-cols-2 gap-2 text-xs font-medium text-gray-700">
                <div className="flex items-center gap-2">
                  <span className="text-[#0077F5] font-bold">✓</span> Complete School Management
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[#0077F5] font-bold">✓</span> Multi-School SaaS Platform
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[#0077F5] font-bold">✓</span> Centralized School Dashboard
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[#0077F5] font-bold">✓</span> Role-Based User Access
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Live Interactive Dashboard Preview */}
          <div className="lg:col-span-6">
            <div className="bg-white border border-gray-200 rounded-2xl shadow-2xl overflow-hidden ring-1 ring-black/5 transition-transform duration-500 hover:scale-[1.01]">
              <div className="bg-[#12151C] px-4 py-3 flex items-center justify-between border-b border-gray-800">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-red-500 inline-block shadow-inner" />
                  <span className="w-3 h-3 rounded-full bg-yellow-500 inline-block shadow-inner" />
                  <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block shadow-inner" />
                </div>
                <div className="bg-gray-800/90 px-4 py-1 rounded-md text-[11px] text-gray-300 font-mono tracking-wide border border-gray-700/50">
                  devnixedu.pk/admin/dashboard
                </div>
                <div className="w-4" />
              </div>

              <div className="flex bg-[#0F172A] text-left h-[350px] overflow-hidden select-none">
                <div className="w-40 bg-[#12151C] border-r border-gray-800 p-3.5 flex-col justify-between hidden sm:flex shrink-0">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2.5 pb-3 border-b border-gray-800">
                      <div className="w-7 h-7 rounded-lg overflow-hidden bg-white flex items-center justify-center shrink-0 border border-gray-700">
                        <img src="/logo.svg" alt="Logo" className="w-7 h-7 object-contain" />
                      </div>
                      <div>
                        <span className="text-xs font-extrabold text-white block leading-none">DevNixEdu</span>
                        <span className="text-[9px] text-[#0077F5] font-semibold">Enterprise SaaS</span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <button
                        type="button"
                        onClick={() => setActiveTab('overview')}
                        className={`w-full text-left text-[11px] px-2.5 py-1.5 rounded-lg font-medium transition ${activeTab === 'overview' ? 'bg-[#0077F5] text-white font-bold shadow-sm' : 'text-gray-400 hover:text-white hover:bg-gray-800/50'}`}
                      >
                        📊 Overview
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('students')}
                        className={`w-full text-left text-[11px] px-2.5 py-1.5 rounded-lg font-medium transition ${activeTab === 'students' ? 'bg-[#0077F5] text-white font-bold shadow-sm' : 'text-gray-400 hover:text-white hover:bg-gray-800/50'}`}
                      >
                        🎓 Students
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('fees')}
                        className={`w-full text-left text-[11px] px-2.5 py-1.5 rounded-lg font-medium transition ${activeTab === 'fees' ? 'bg-[#0077F5] text-white font-bold shadow-sm' : 'text-gray-400 hover:text-white hover:bg-gray-800/50'}`}
                      >
                        💳 Fee Challans
                      </button>
                    </div>
                  </div>

                  <div className="text-[9px] text-emerald-400 bg-emerald-950/40 px-2 py-1 rounded border border-emerald-800/50 text-center font-medium animate-pulse">
                    ● Active System
                  </div>
                </div>

                <div className="flex-1 p-4 bg-gray-50 text-gray-800 overflow-y-auto">
                  <div className="flex justify-between items-center mb-3 bg-white p-2.5 rounded-xl border border-gray-200/80 shadow-sm">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span className="text-[11px] font-bold text-gray-900">Campus Management</span>
                    </div>
                    <span className="text-[10px] bg-blue-50 text-[#0077F5] px-2.5 py-0.5 rounded-full font-bold border border-blue-100">
                      Super Admin
                    </span>
                  </div>

                  {activeTab === 'overview' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-3 gap-2">
                        <div className="bg-white p-2.5 rounded-xl border border-gray-200 shadow-sm">
                          <div className="text-[9px] text-gray-500 font-medium">Students</div>
                          <div className="text-sm font-extrabold text-gray-900 mt-0.5">Centralized</div>
                        </div>
                        <div className="bg-white p-2.5 rounded-xl border border-gray-200 shadow-sm">
                          <div className="text-[9px] text-gray-500 font-medium">Faculty</div>
                          <div className="text-sm font-extrabold text-emerald-600 mt-0.5">Role-Based</div>
                        </div>
                        <div className="bg-white p-2.5 rounded-xl border border-gray-200 shadow-sm">
                          <div className="text-[9px] text-gray-500 font-medium">Database</div>
                          <div className="text-sm font-extrabold text-[#0077F5] mt-0.5">MongoDB</div>
                        </div>
                      </div>

                      <div className="bg-white rounded-xl p-3 border border-gray-200 shadow-sm">
                        <div className="text-[10px] font-bold text-gray-900 mb-2 flex justify-between items-center">
                          <span>Platform Modules</span>
                          <span className="text-[9px] text-[#0077F5]">Live Sync</span>
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex justify-between items-center text-[10px] bg-gray-50 p-2 rounded-lg border border-gray-100">
                            <span className="font-semibold text-gray-800">Daily Attendance Register</span>
                            <span className="text-emerald-600 font-bold text-[9px]">Enabled</span>
                          </div>
                          <div className="flex justify-between items-center text-[10px] bg-gray-50 p-2 rounded-lg border border-gray-100">
                            <span className="font-semibold text-gray-800">Automated Fee Challans</span>
                            <span className="text-[#0077F5] font-bold text-[9px]">Enabled</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'students' && (
                    <div className="bg-white rounded-xl p-3 border border-gray-200 shadow-sm space-y-2">
                      <div className="text-[11px] font-bold text-gray-900 mb-1">Student Directory Engine</div>
                      <div className="space-y-1.5 text-[10px]">
                        <div className="flex justify-between items-center p-2 bg-gray-50 rounded-lg border border-gray-100">
                          <span className="font-medium">Admissions & Roll Numbers</span>
                          <span className="text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded">Isolated</span>
                        </div>
                        <div className="flex justify-between items-center p-2 bg-gray-50 rounded-lg border border-gray-100">
                          <span className="font-medium">Guardian Portal Sync</span>
                          <span className="text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded">Active</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'fees' && (
                    <div className="bg-white rounded-xl p-3 border border-gray-200 shadow-sm space-y-2">
                      <div className="text-[11px] font-bold text-gray-900 mb-1">Automated Fee Collection</div>
                      <div className="space-y-1.5 text-[10px]">
                        <div className="flex justify-between items-center p-2 bg-gray-50 rounded-lg border border-gray-100">
                          <span>Tuition Voucher Tracking</span>
                          <span className="text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded">Real-Time</span>
                        </div>
                        <div className="flex justify-between items-center p-2 bg-gray-50 rounded-lg border border-gray-100">
                          <span>Payment Proof Verification</span>
                          <span className="text-[#0077F5] font-bold bg-blue-50 px-2 py-0.5 rounded">MongoDB</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {isVideoOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-4 overflow-hidden shadow-2xl relative">
            <div className="flex justify-between items-center mb-3 px-2">
              <h3 className="text-sm font-bold text-[#12151C]">DevNixEdu System Walkthrough</h3>
              <button
                type="button"
                onClick={() => setIsVideoOpen(false)}
                className="text-gray-500 hover:text-black text-lg font-bold"
              >
                ✕
              </button>
            </div>
            <div className="aspect-video bg-[#12151C] rounded-xl flex flex-col items-center justify-center text-white text-xs p-6 text-center space-y-3">
              <p className="font-bold text-sm">Watch Principal & Admin Reviews Below or Sign In to Explore</p>
              <button
                type="button"
                onClick={() => {
                  setIsVideoOpen(false);
                  navigate('/login');
                }}
                className="px-5 py-2.5 bg-[#0077F5] rounded-xl text-xs font-bold text-white"
              >
                Open Portal Login
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
