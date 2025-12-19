
import React from 'react';
import { AdResult } from '../types';
import { Download, ExternalLink, Megaphone, Calendar, Tag, CheckCircle2 } from 'lucide-react';

interface AdTableProps {
  ads: AdResult[];
}

export const AdTable: React.FC<AdTableProps> = ({ ads }) => {
  const exportToCSV = () => {
    const headers = ['Page Name', 'Ad Link', 'Category', 'Status', 'Launch Date', 'Context'];
    const csvContent = [
      headers.join(','),
      ...ads.map(ad => 
        [
          `"${ad.pageName}"`,
          `"${ad.adLink}"`,
          `"${ad.category || ''}"`,
          `"${ad.status || ''}"`,
          `"${ad.launchDate}"`,
          `"${ad.searchContext || ''}"`
        ].join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `adspy_results_${Date.now()}.csv`);
    link.click();
  };

  if (ads.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
        <div className="mx-auto w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mb-4">
          <Megaphone className="text-blue-600 w-8 h-8" />
        </div>
        <h3 className="text-lg font-bold text-slate-800">No Ads Found</h3>
        <p className="text-slate-500 text-sm mt-1">Start a scan to discover active competitor ads.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          Active Campaigns <span className="text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md text-xs">{ads.length}</span>
        </h2>
        <button onClick={exportToCSV} className="text-sm font-bold bg-slate-900 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-black transition-colors">
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      <div className="grid gap-4">
        {ads.map((ad) => (
          <div key={ad.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:border-blue-300 transition-colors group">
            <div className="flex justify-between items-start gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-bold text-slate-900 truncate">{ad.pageName}</h3>
                  <span className="px-2 py-0.5 bg-green-50 text-green-600 text-[10px] font-black uppercase rounded-full border border-green-100 flex items-center gap-1">
                    <CheckCircle2 className="w-2.5 h-2.5" /> Active
                  </span>
                </div>
                <div className="flex flex-wrap gap-4 text-xs text-slate-500 font-medium">
                  <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> {ad.launchDate}</span>
                  <span className="flex items-center gap-1.5"><Tag className="w-3.5 h-3.5" /> {ad.category || 'All Ads'}</span>
                  {ad.searchContext && <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-600">Hook: {ad.searchContext.split(' | ')[0]}</span>}
                </div>
              </div>
              <a href={ad.adLink} target="_blank" rel="noopener noreferrer" className="shrink-0 bg-blue-50 text-blue-600 p-3 rounded-xl hover:bg-blue-600 hover:text-white transition-all">
                <ExternalLink className="w-5 h-5" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
