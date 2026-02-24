import React, { useState, useEffect } from 'react';
import { Search, Users, MapPin, Briefcase, Mail, ChevronRight, Loader2, Sparkles, X, Send, Link as LinkIcon, ExternalLink, ThumbsUp, ThumbsDown, Database, Save, Trash2 } from 'lucide-react';
import Markdown from 'react-markdown';
import { harvestLeads, generateOutreachMessage } from './services/geminiService';
import { Lead, OutreachResult } from './types';

const PRINCIPLES = [
  "Pluralistic Ignorance Disrupter (Social Proof)",
  "Authority Validation (Symbol vs Substance)",
  "Commitment Guardrails (Sunk-Cost & Lowball Evasion)",
  "Social Proof Disruption (Singular Accountability)",
  "Scarcity Management (Utility vs Possession)",
  "Reciprocation Auditing (Redefinition Protocol)",
  "Normative Focus (Injunctive Salience)",
  "Framing Bias (Choice architecture, context over content)",
  "Anchoring Bias (Deliver high-value info upfront)",
  "Loss Aversion & Endowment Effect (Frame lack of sub as critical deficit)",
  "The Price of FREE & Pain of Payment (Zero initial friction)",
  "The IKEA Effect (Prompt minor effortless task to build value)",
  "Designing for Trust (Bypass skepticism, appeal to buggy moral code)"
];

const LIFECYCLES = [
  "Day 0: Diagnostic injection",
  "Day 3: Sunk-cost pivot",
  "Day 6: Burn notice"
];

export default function App() {
  const [profile, setProfile] = useState('');
  const [location, setLocation] = useState('');
  const [leads, setLeads] = useState<Lead[]>(() => {
    const saved = localStorage.getItem('nexus_leads');
    return saved ? JSON.parse(saved) : [];
  });
  const [isHarvesting, setIsHarvesting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'harvest' | 'database'>('harvest');
  const [savedLeads, setSavedLeads] = useState<Lead[]>(() => {
    const saved = localStorage.getItem('nexus_saved_leads');
    return saved ? JSON.parse(saved) : [];
  });

  // Save leads to local storage whenever they change
  useEffect(() => {
    localStorage.setItem('nexus_leads', JSON.stringify(leads));
  }, [leads]);

  useEffect(() => {
    localStorage.setItem('nexus_saved_leads', JSON.stringify(savedLeads));
  }, [savedLeads]);

  // Outreach State
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [senderName, setSenderName] = useState('Don Woods');
  const [substackInfo, setSubstackInfo] = useState('D.E.I Double Edge Insight (donwoods.substack.com)');
  const [lifecycleStage, setLifecycleStage] = useState(LIFECYCLES[0]);
  const [knowledgeBase, setKnowledgeBase] = useState('Strategic Intent Auditor Paradigm: Framework: Dual-Process Theory (System 1 vs System 2). Objective: Process harvested leads from X.com and Substack. Identify "Strategic Openings" where cognitive bias is high or where System 2 override is required. Pluralistic Ignorance Disrupter: Identify "The Snowball Error" and "Unspoken Technical Flaws" to break herd mentality. Nexus Outreach Framework: (1) Redefinition Hook: "I noticed a consistency gap in [Topic]". (2) Injunctive Norm Framing: Focus on what they *ought* to do. (3) Scarcity Utility: Time-bound insights. Guardrails: (1) Never use generic sales templates. (2) Always reclassify "favors" as "compliance devices". (3) Identify and flag "Counterfeit Authority" in lead bios.');
  const [principle, setPrinciple] = useState(PRINCIPLES[0]);
  const [generatedResult, setGeneratedResult] = useState<OutreachResult | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null);
  const [feedbackHistory, setFeedbackHistory] = useState<{message: string, rating: 'up' | 'down'}[]>(() => {
    const saved = localStorage.getItem('nexus_feedback');
    return saved ? JSON.parse(saved) : [];
  });

  const [editingLeadForSave, setEditingLeadForSave] = useState<Lead | null>(null);
  const [editName, setEditName] = useState('');
  const [editTitle, setEditTitle] = useState('');

  useEffect(() => {
    localStorage.setItem('nexus_feedback', JSON.stringify(feedbackHistory));
  }, [feedbackHistory]);

  const handleHarvest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !location) return;

    setIsHarvesting(true);
    setError(null);
    setLeads([]);

    try {
      const results = await harvestLeads(profile, location);
      setLeads(results);
    } catch (err: any) {
      setError(err.message || "An error occurred while harvesting leads.");
    } finally {
      setIsHarvesting(false);
    }
  };

  const handleGenerateMessage = async () => {
    if (!selectedLead || !senderName || !substackInfo || !lifecycleStage) return;

    setIsGenerating(true);
    setGeneratedResult(null);
    setFeedback(null);

    // Get recent negative feedback to tell the AI what NOT to do
    const negativeFeedback = feedbackHistory
      .filter(f => f.rating === 'down')
      .slice(-3)
      .map(f => f.message)
      .join('\n\n');

    try {
      const result = await generateOutreachMessage(
        selectedLead,
        principle,
        lifecycleStage,
        senderName,
        substackInfo,
        knowledgeBase,
        negativeFeedback
      );
      setGeneratedResult(result);
    } catch (err: any) {
      setGeneratedResult({ message: "Error generating message: " + err.message, sources: [] });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFeedback = (rating: 'up' | 'down') => {
    if (!generatedResult) return;
    setFeedback(rating);
    setFeedbackHistory(prev => [...prev, { message: generatedResult.message, rating }]);
  };

  const handleSaveLead = (lead: Lead) => {
    if (!lead.name || !lead.title || lead.name.trim() === '' || lead.title.trim() === '' || lead.name.toLowerCase() === 'unknown' || lead.title.toLowerCase() === 'unknown') {
      setEditingLeadForSave(lead);
      setEditName(lead.name === 'Unknown' ? '' : lead.name || '');
      setEditTitle(lead.title === 'Unknown' ? '' : lead.title || '');
      return;
    }
    if (!savedLeads.find(l => l.id === lead.id)) {
      setSavedLeads(prev => [...prev, lead]);
    }
  };

  const confirmSaveLead = () => {
    if (editingLeadForSave && editName.trim() && editTitle.trim()) {
      const updatedLead = { ...editingLeadForSave, name: editName.trim(), title: editTitle.trim() };
      
      // Update the lead in the harvested leads list so it reflects the new name/title
      setLeads(prev => prev.map(l => l.id === updatedLead.id ? updatedLead : l));
      
      if (!savedLeads.find(l => l.id === updatedLead.id)) {
        setSavedLeads(prev => [...prev, updatedLead]);
      }
      setEditingLeadForSave(null);
    }
  };

  const handleRemoveSavedLead = (id: string) => {
    setSavedLeads(prev => prev.filter(l => l.id !== id));
  };

  const InfluenceBadge = ({ level }: { level: string }) => {
    const colors: Record<string, string> = {
      High: 'bg-red-100 text-red-800 border-red-200',
      Medium: 'bg-amber-100 text-amber-800 border-amber-200',
      Low: 'bg-emerald-100 text-emerald-800 border-emerald-200'
    };
    const colorClass = colors[level] || 'bg-gray-100 text-gray-800 border-gray-200';

    return (
      <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${colorClass}`}>
        {level} Influence
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="bg-indigo-600 p-2 rounded-lg">
                <Users className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">Nexus Harvester</h1>
            </div>
            <nav className="hidden sm:flex space-x-4">
              <button
                onClick={() => setActiveTab('harvest')}
                className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'harvest' ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'}`}
              >
                <div className="flex items-center gap-2">
                  <Search className="w-4 h-4" />
                  Harvester
                </div>
              </button>
              <button
                onClick={() => setActiveTab('database')}
                className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'harvest' ? 'text-slate-500 hover:text-slate-900 hover:bg-slate-50' : 'bg-slate-100 text-slate-900'}`}
              >
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4" />
                  Lead Database
                  <span className="bg-indigo-100 text-indigo-700 py-0.5 px-2 rounded-full text-xs">{savedLeads.length}</span>
                </div>
              </button>
            </nav>
          </div>
          <div className="text-sm text-slate-500 font-medium">
            Behavioral Economics Outreach
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {activeTab === 'harvest' ? (
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Left Column: Search Form */}
            <div className="w-full lg:w-1/3 space-y-6">
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Search className="w-5 h-5 text-indigo-500" />
                  Target Profile
                </h2>
                <form onSubmit={handleHarvest} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Profile Description</label>
                    <div className="relative">
                      <Briefcase className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        value={profile}
                        onChange={(e) => setProfile(e.target.value)}
                        placeholder="e.g., Megachurch Pastors, Tech CEOs"
                        className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-sm"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Location / Network</label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="e.g., Dallas TX, Substack Authors"
                        className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-sm"
                        required
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={isHarvesting || !profile || !location}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isHarvesting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Harvesting Data...
                      </>
                    ) : (
                      <>
                        <Search className="w-4 h-4" />
                        Discover Leads
                      </>
                    )}
                  </button>
                </form>
              </div>

              {/* Info Card */}
              <div className="bg-indigo-50 rounded-2xl border border-indigo-100 p-6">
                <h3 className="text-sm font-semibold text-indigo-900 mb-2 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  How it works
                </h3>
                <p className="text-sm text-indigo-800 leading-relaxed">
                  Nexus uses AI to scan public platforms (X, Facebook, Substack, YouTube, etc.) to identify high-profile targets matching your criteria. It then helps you craft personalized outreach using proven behavioral economics principles.
                </p>
              </div>
            </div>

            {/* Right Column: Results */}
            <div className="w-full lg:w-2/3">
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 min-h-[600px] flex flex-col overflow-hidden">
                <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                  <h2 className="text-lg font-semibold text-slate-800">Harvested Leads</h2>
                  <span className="text-sm font-medium text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                    {leads.length} found
                  </span>
                </div>

                <div className="p-6 flex-1 overflow-y-auto">
                  {error && (
                    <div className="bg-red-50 text-red-700 p-4 rounded-xl text-sm border border-red-100 mb-4">
                      {error}
                    </div>
                  )}

                  {isHarvesting ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4 py-20">
                      <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
                      <p>Scanning networks and aggregating profiles...</p>
                    </div>
                  ) : leads.length > 0 ? (
                    <div className="space-y-4">
                      {leads.map((lead) => (
                        <div key={lead.id} className={`group border rounded-xl p-5 transition-all bg-white relative ${lead.status === 'HIGH_PRIORITY_DISRUPTION' ? 'border-red-200 ring-1 ring-red-100 shadow-sm' : 'border-slate-200 hover:border-indigo-300 hover:shadow-md'}`}>
                          <div className="flex justify-between items-start mb-3">
                            <div className="pr-20">
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="text-lg font-bold text-slate-900">{lead.name}</h3>
                                {lead.status === 'HIGH_PRIORITY_DISRUPTION' && (
                                  <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded text-[10px] font-bold uppercase tracking-wider animate-pulse">
                                    Disrupt
                                  </span>
                                )}
                              </div>
                              <p className="text-sm font-medium text-indigo-600">{lead.title} @ {lead.organization}</p>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                              <InfluenceBadge level={lead.estimatedInfluence} />
                              <button
                                onClick={() => handleSaveLead(lead)}
                                disabled={savedLeads.some(l => l.id === lead.id)}
                                className="text-xs font-medium text-slate-500 hover:text-indigo-600 flex items-center gap-1 disabled:opacity-50 disabled:hover:text-slate-500 transition-colors"
                              >
                                <Save className="w-3.5 h-3.5" />
                                {savedLeads.some(l => l.id === lead.id) ? 'Saved' : 'Save Lead'}
                              </button>
                            </div>
                          </div>
                          <p className="text-sm text-slate-600 mb-4 line-clamp-2">
                            {lead.background}
                          </p>
                          
                          {lead.suggestedTactic && (
                            <div className="mb-3 p-2 bg-slate-900 text-white rounded-lg text-xs font-mono">
                              <span className="opacity-60 block mb-1 text-[9px] uppercase tracking-widest">Suggested Tactic</span>
                              {lead.suggestedTactic}
                            </div>
                          )}

                          {lead.auditNotes && (
                            <div className="mb-3 p-2 bg-amber-50 border border-amber-100 rounded-lg text-xs text-amber-800">
                              <span className="font-bold uppercase tracking-wider text-[10px] block mb-1">Audit Alert</span>
                              {lead.auditNotes}
                            </div>
                          )}

                          {lead.strategicOpenings && lead.strategicOpenings.length > 0 && (
                            <div className="mb-4 flex flex-wrap gap-1">
                              {lead.strategicOpenings.map((opening, idx) => (
                                <span key={idx} className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded text-[10px] font-semibold border border-indigo-100">
                                  {opening}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                              <Mail className="w-3.5 h-3.5" />
                              Best Contact: <span className="text-slate-700">{lead.bestContactMethod}</span>
                            </div>
                            <button
                              onClick={() => setSelectedLead(lead)}
                              className="text-sm font-medium text-indigo-600 hover:text-indigo-800 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              Draft Outreach <ChevronRight className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400 py-20">
                      <Users className="w-12 h-12 mb-4 text-slate-200" />
                      <p>No leads harvested yet. Enter a profile to begin.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Database View */
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 min-h-[600px] flex flex-col overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <Database className="w-5 h-5 text-indigo-500" />
                Lead Database
              </h2>
              <span className="text-sm font-medium text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                {savedLeads.length} total leads
              </span>
            </div>

            <div className="p-6 flex-1 overflow-y-auto">
              {savedLeads.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {savedLeads.map((lead) => (
                    <div key={lead.id} className="border border-slate-200 rounded-xl p-5 hover:border-indigo-300 hover:shadow-md transition-all bg-white flex flex-col h-full">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="text-lg font-bold text-slate-900">{lead.name}</h3>
                          <p className="text-sm font-medium text-indigo-600">{lead.title}</p>
                          <p className="text-xs text-slate-500">{lead.organization}</p>
                        </div>
                        <InfluenceBadge level={lead.estimatedInfluence} />
                      </div>
                      <p className="text-sm text-slate-600 mb-4 line-clamp-3 flex-1">
                        {lead.background}
                      </p>

                      {lead.suggestedTactic && (
                        <div className="mb-3 p-2 bg-slate-900 text-white rounded-lg text-xs font-mono">
                          <span className="opacity-60 block mb-1 text-[9px] uppercase tracking-widest">Suggested Tactic</span>
                          {lead.suggestedTactic}
                        </div>
                      )}

                      {lead.auditNotes && (
                        <div className="mb-3 p-2 bg-amber-50 border border-amber-100 rounded-lg text-xs text-amber-800">
                          <span className="font-bold uppercase tracking-wider text-[10px] block mb-1">Audit Alert</span>
                          {lead.auditNotes}
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-4 border-t border-slate-100 mt-auto">
                        <button
                          onClick={() => handleRemoveSavedLead(lead.id)}
                          className="text-xs font-medium text-red-500 hover:text-red-700 flex items-center gap-1 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove
                        </button>
                        <button
                          onClick={() => setSelectedLead(lead)}
                          className="text-sm font-medium text-indigo-600 hover:text-indigo-800 flex items-center gap-1 transition-colors"
                        >
                          Draft Outreach <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 py-20">
                  <Database className="w-12 h-12 mb-4 text-slate-200" />
                  <p>Your database is empty. Save leads from the Harvester to build your list.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Outreach Generator Modal */}
      {selectedLead && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Draft Outreach</h2>
                <p className="text-sm text-slate-500">Targeting {selectedLead.name}</p>
              </div>
              <button 
                onClick={() => setSelectedLead(null)}
                className="p-2 hover:bg-slate-200 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Your Name</label>
                    <input
                      type="text"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="Jane Doe"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Substack Name / URL</label>
                    <input
                      type="text"
                      value={substackInfo}
                      onChange={(e) => setSubstackInfo(e.target.value)}
                      placeholder="e.g., The Daily Insight (dailyinsight.substack.com)"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Learning Brain / Notebook Context</label>
                  <textarea
                    value={knowledgeBase}
                    onChange={(e) => setKnowledgeBase(e.target.value)}
                    placeholder="Paste your NotebookLM insights, core themes, or optimized phraseology here. The AI will use this as its 'learning brain' to adjust the message for the highest probability of conversion."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm h-24 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Lifecycle Stage</label>
                  <select
                    value={lifecycleStage}
                    onChange={(e) => setLifecycleStage(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm"
                  >
                    {LIFECYCLES.map(l => (
                      <option key={l} value={l}>{l}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Behavioral Principle</label>
                  <select
                    value={principle}
                    onChange={(e) => setPrinciple(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm"
                  >
                    {PRINCIPLES.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={handleGenerateMessage}
                  disabled={isGenerating || !senderName || !substackInfo || !lifecycleStage}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-medium py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Crafting Message...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Generate Optimized Message
                    </>
                  )}
                </button>

                {generatedResult && (
                  <div className="mt-6 space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-2">Generated Output</label>
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 text-sm text-slate-800 leading-relaxed prose prose-sm max-w-none">
                        <Markdown>{generatedResult.message}</Markdown>
                      </div>
                      <div className="mt-4 flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-slate-500 font-medium mr-1">Rate this output:</span>
                          <button 
                            onClick={() => handleFeedback('up')}
                            className={`p-1.5 rounded-md transition-colors ${feedback === 'up' ? 'bg-emerald-100 text-emerald-700' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'}`}
                            title="Good response"
                          >
                            <ThumbsUp className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleFeedback('down')}
                            className={`p-1.5 rounded-md transition-colors ${feedback === 'down' ? 'bg-red-100 text-red-700' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'}`}
                            title="Poor response (will be used to improve future generations)"
                          >
                            <ThumbsDown className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => navigator.clipboard.writeText(generatedResult.message)}
                            className="px-3 py-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 transition-colors"
                          >
                            <Send className="w-4 h-4" /> Copy
                          </button>
                          <a 
                            href={`mailto:?subject=${encodeURIComponent("Connecting regarding D.E.I Double Edge Insight")}&body=${encodeURIComponent(generatedResult.message)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 flex items-center gap-1.5 transition-colors"
                          >
                            <ExternalLink className="w-4 h-4" /> Open in Email
                          </a>
                        </div>
                      </div>
                    </div>

                    {generatedResult.sources && generatedResult.sources.length > 0 && (
                      <div className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-4">
                        <h4 className="text-xs font-semibold text-indigo-900 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                          <LinkIcon className="w-3.5 h-3.5" />
                          Audit Sources
                        </h4>
                        <ul className="space-y-2">
                          {generatedResult.sources.map((source, idx) => (
                            <li key={idx} className="text-sm">
                              <a 
                                href={source.uri} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-indigo-600 hover:text-indigo-800 hover:underline flex items-start gap-2"
                              >
                                <span className="truncate">{source.title || source.uri}</span>
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Edit Lead Modal */}
      {editingLeadForSave && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md flex flex-col overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h2 className="text-lg font-bold text-slate-900">Missing Information</h2>
              <button 
                onClick={() => setEditingLeadForSave(null)}
                className="p-2 hover:bg-slate-200 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-600">Please provide the missing name or title before saving this lead to your database.</p>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Lead's Name"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Lead's Title"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm"
                />
              </div>
              <button
                onClick={confirmSaveLead}
                disabled={!editName.trim() || !editTitle.trim()}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 rounded-xl transition-colors disabled:opacity-50 mt-2"
              >
                Save Lead
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

