
export interface AdResult {
  id: string;
  pageName: string;
  adLink: string;
  category: string;
  status: string;
  launchDate: string;
  searchContext?: string;
}

export interface SearchParams {
  country: string;
  keyword: string;
}

export interface BulkSearchParams {
  countries: string;
  keywords: string;
}

export interface GroundingSource {
  uri: string;
  title: string;
}
