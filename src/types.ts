export interface Lead {
  id: string;
  name: string;
  title: string;
  organization: string;
  background: string;
  estimatedInfluence: 'High' | 'Medium' | 'Low';
  bestContactMethod: string;
  status: 'New' | 'Contacted' | 'Replied';
}

export interface OutreachCampaign {
  id: string;
  leadId: string;
  principle: string;
  message: string;
  status: 'Draft' | 'Sent';
}

export interface OutreachResult {
  message: string;
  sources: { title: string; uri: string }[];
}
