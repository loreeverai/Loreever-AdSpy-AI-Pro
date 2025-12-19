
import React, { useState, useCallback, useMemo } from 'react';
import { Search, Loader2, Globe, Megaphone, AlertCircle, ExternalLink, Trash2, Zap, Sparkles, BrainCircuit, CheckSquare, Square, MousePointerClick } from 'lucide-react';
import { SearchParams, AdResult, GroundingSource, BulkSearchParams } from './types';
import { performAdScrape, expandKeywords } from './services/geminiService';
import { AdTable } from './components/LeadTable';

const App: React.FC = () => {
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [useDeepScrape, setUseDeepScrape] = useState(true);
  
  const [params, setParams] = useState<SearchParams>({
    country: '',
    keyword: ''
  });
  const [bulkParams, setBulkParams] = useState<BulkSearchParams>({
    countries: '',
    keywords: ''
  });

  const [isLoading, setIsLoading] = useState(false);
  const [discoveredKeywords, setDiscoveredKeywords] = useState<string[]>([]);
  const [progress, setProgress] = useState({ current: 0, total: 0, label: '' });
  const [results, setResults] = useState<AdResult[]>([]);
  const [sources, setSources] = useState<GroundingSource[]>([]);
  const [error, setError] = useState<string | null>(null);

  const countriesList = useMemo(() => 
    bulkParams.countries.split('\n').map(s => s.trim()).filter(Boolean), 
    [bulkParams.countries]
  );
  
  const keywordsList = useMemo(() => 
    bulkParams.keywords.split('\n').map(s => s.trim()).filter(Boolean), 
    [bulkParams.keywords]
  );

  const executeScrape = async (searchParams: SearchParams) => {
    const { ads, sources: searchSources } = await performAdScrape(searchParams);
    const context = `${searchParams.keyword} | ${searchParams.country}`;
    return { 
      ads: ads.map(a => ({ ...a, searchContext: context })), 
      sources: searchSources 
    };
  };

  const handleSearch = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setSources([]);
    setResults([]);
    setDiscoveredKeywords([]);

    try {
      if (!isBulkMode) {
        if (!params.country || !params.keyword) {
          setError("Missing required fields.");
          setIsLoading(false);
          return;
        }

        let targets = [params.keyword];
        
        if (useDeepScrape) {
          setProgress({ current: 0, total: 1, label: `AI extracting Ad Hooks from copy...` });
          const expanded = await expandKeywords(params.keyword);
          targets = [...new Set([params.keyword, ...expanded])];
          setDiscoveredKeywords(targets);
        }

        const total = targets.length;
        let allAds: AdResult[] = [];
        
        for (let i = 0; i < total; i++) {
          const k = targets[i];
          setProgress({ current: i + 1, total, label: `Scraping Ad Hook: ${k}` });
          const { ads, sources: s } = await executeScrape({ ...params, keyword: k });
          allAds = [...allAds, ...ads];
          setResults([...allAds]);
          setSources(prev => [...prev, ...s]);
        }
      } else {
        const combinations: SearchParams[] = [];
        countriesList.forEach(c => keywordsList.forEach(k => combinations.push({ country: c, keyword: k })));
        
        const total = combinations.length;
        let allAds: AdResult[] = [];

        for (let i = 0; i < total; i++) {
          const combo = combinations[i];
          setProgress({ current: i + 1, total, label: `Batch Hook: ${combo.keyword}` });
          const { ads, sources: s } = await executeScrape(combo);
          allAds = [...allAds, ...ads];
          setResults([...allAds]);
          setSources(prev => [...prev, ...s]);
        }
      }
    } catch (err) {
      setError("Search interrupted. Check API usage.");
    } finally {
      setIsLoading(false);
      setProgress({ current: 0, total: 0, label: '' });
    }
  }, [isBulkMode, useDeepScrape, params, bulkParams, countriesList, keywordsList]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20 font-['Inter']">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-2">
              <div className="bg-blue-600 p-2 rounded-lg shadow-blue-200 shadow-md">
                <Megaphone className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-black tracking-tight text-slate-800">Loreever <span className="text-blue-600">AdSpy AI Pro</span></span>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => {setResults([]); setSources([]); setDiscoveredKeywords([]);}} className="p-2 text-slate-400 hover:text-red-500 transition-colors rounded-xl hover:bg-red-50">
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Search Logic</h2>
                <div className="flex bg-slate-100 p-1 rounded-xl">
                  <button onClick={() => setIsBulkMode(false)} className={`px-3 py-1.5 text-[10px] font-bold rounded-lg transition-all ${!isBulkMode ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500'}`}>Single</button>
                  <button onClick={() => setIsBulkMode(true)} className={`px-3 py-1.5 text-[10px] font-bold rounded-lg transition-all ${isBulkMode ? 'bg-white shadow-sm text-blue-600' : 'text-slate-500'}`}>Bulk</button>
                </div>
              </div>
              
              <form onSubmit={handleSearch} className="space-y-4">
                {!isBulkMode ? (
                  <>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-1">Primary Niche</label>
                      <input type="text" value={params.keyword} onChange={(e) => setParams(p => ({...p, keyword: e.target.value}))} placeholder="e.g. Real Estate" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium" />
                    </div>
                    
                    <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 group cursor-pointer hover:bg-blue-50 transition-colors" onClick={() => setUseDeepScrape(!useDeepScrape)}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-blue-700 flex items-center gap-2">
                          <MousePointerClick className="w-3.5 h-3.5" />
                          Deep Scrape Ad Hooks
                        </span>
                        {useDeepScrape ? <CheckSquare className="w-4 h-4 text-blue-600" /> : <Square className="w-4 h-4 text-slate-300" />}
                      </div>
                      <p className="text-[10px] text-blue-600/70 leading-relaxed">
                        AI identifies phrases used in real ads (e.g. "Get a quote") to find specific library links.
                      </p>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-1">Target Country</label>
                      <input type="text" value={params.country} onChange={(e) => setParams(p => ({...p, country: e.target.value}))} placeholder="e.g. United Kingdom" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm font-medium" />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-1">Niche List (One per line)</label>
                      <textarea rows={4} value={bulkParams.keywords} onChange={(e) => setBulkParams(p => ({...p, keywords: e.target.value}))} placeholder="e.g. Gyms&#10;Dental" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm resize-none font-medium" />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider pl-1">Country List</label>
                      <textarea rows={2} value={bulkParams.countries} onChange={(e) => setBulkParams(p => ({...p, countries: e.target.value}))} placeholder="USA&#10;Canada" className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-sm resize-none font-medium" />
                    </div>
                  </>
                )}

                <button type="submit" disabled={isLoading} className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98]">
                  {isLoading ? <><Loader2 className="w-4 h-4 animate-spin" /> Ad-Hook Mapping...</> : <><Zap className="w-4 h-4" /> Deep Scrape Ad Links</>}
                </button>
              </form>
            </div>

            {discoveredKeywords.length > 0 && (
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3 flex items-center gap-2">
                  <Sparkles className="w-3 h-3 text-yellow-500" /> Discovered Ad Hooks
                </h3>
                <div className="flex flex-wrap gap-2">
                  {discoveredKeywords.map((k, i) => (
                    <span key={i} className="text-[10px] font-bold bg-blue-50 border border-blue-100 px-2 py-1 rounded-md text-blue-600">
                      {k}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {isLoading && progress.total > 1 && (
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Queue Status</span>
                  <span className="text-xs font-black text-blue-600">{Math.round((progress.current / progress.total) * 100)}%</span>
                </div>
                <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mb-2">
                  <div className="bg-blue-600 h-full transition-all duration-500" style={{ width: `${(progress.current / progress.total) * 100}%` }} />
                </div>
                <p className="text-[10px] text-slate-400 font-medium truncate italic">{progress.label}</p>
              </div>
            )}
          </div>

          <div className="lg:col-span-8">
            {error && (
              <div className="mb-6 bg-red-50 border border-red-100 text-red-600 px-4 py-3 rounded-xl flex items-center gap-3">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <p className="text-sm font-bold">{error}</p>
              </div>
            )}
            <AdTable ads={results} />
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
