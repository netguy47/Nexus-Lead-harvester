export interface Lead {
  id: string;
  name: string;
  title: string;
  organization: string;
  background: string;
  estimatedInfluence: 'High' | 'Medium' | 'Low';
  bestContactMethod: string;
  status: 'New' | 'Contacted' | 'Replied' | 'HIGH_PRIORITY_DISRUPTION';
  auditNotes?: string;
  strategicOpenings?: string[];
  suggestedTactic?: string;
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
