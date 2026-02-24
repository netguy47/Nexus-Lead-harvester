import { Lead } from '../types';

export interface ThreadMetadata {
  likes: number;
  retweets: number;
  replies: { text: string; authorId: string }[];
  originalPostContent: string;
}

export interface AuditResult {
  sheepScore: number; // 0-100
  isStrategicOpening: boolean;
  disruptionTactic: 'PatternInterrupt' | 'DecisiveGuidance' | 'SincerityProbe' | null;
}

/**
 * calculateSheepScore
 * High Score = High Social Proof + Low Cognitive Effort (Pluralistic Ignorance).
 * Low Score = High Debate + Technical Substantiation (Rational System 2 environment).
 */
export function calculateSheepScore(data: ThreadMetadata): AuditResult {
  const socialProofMomentum = (data.likes * 1) + (data.retweets * 2);
  
  // System 1 Markers: Short, non-substantive, or purely emotional responses.
  const system1Keywords = ['agree', '🔥', 'this', '💯', 'great', 'wow', 'interesting'];
  
  let cognitiveEffortCount = 0;
  data.replies.forEach(reply => {
    const isSubstantive = reply.text.split(' ').length > 15; // Rough heuristic for effort
    const isNotEcho = !system1Keywords.some(kw => reply.text.toLowerCase().includes(kw));
    if (isSubstantive && isNotEcho) cognitiveEffortCount++;
  });

  // Calculate the score: The higher the momentum relative to effort, the higher the 'Sheep' behavior.
  const sheepScore = Math.min(100, (socialProofMomentum / (cognitiveEffortCount + 1)) * 5);
  
  // Logic Gate: If sheepScore > 75, we have a Pluralistic Ignorance Opening.
  const isStrategicOpening = sheepScore > 75;

  return {
    sheepScore: Math.round(sheepScore),
    isStrategicOpening,
    disruptionTactic: isStrategicOpening ? (data.likes > 500 ? 'DecisiveGuidance' : 'PatternInterrupt') : null
  };
}

/**
 * BehaviorEngine implements the Elite Strategic Auditor & Decision Architect logic.
 * It focuses on detecting System 1 heuristics and forcing System 2 analysis.
 */
export class BehaviorEngine {
  /**
   * Detects 'Sincerity Probes' in a lead's bio or recent activity.
   * A sincerity probe is when an authority admits a minor flaw or argues against 
   * their financial interest to establish 'honesty' for a subsequent demand.
   */
  static detectSincerityProbes(bio: string): { detected: boolean; evidence?: string } {
    const sincerityMarkers = [
      "I'm not an expert in",
      "I might be wrong about",
      "to be honest, I failed at",
      "full disclosure:",
      "against my better judgment",
      "I shouldn't be telling you this",
      "this might hurt my sales",
      "admittedly",
      "my own bias"
    ];

    const foundMarker = sincerityMarkers.find(marker => 
      bio.toLowerCase().includes(marker.toLowerCase())
    );

    if (foundMarker) {
      return {
        detected: true,
        evidence: `Detected potential sincerity probe: "${foundMarker}". This may be a strategic attempt to establish overwhelming honesty.`
      };
    }

    return { detected: false };
  }

  /**
   * Audits for 'Counterfeit Authority' symbols.
   */
  static auditAuthority(lead: Lead): { status: 'Verified' | 'Counterfeit' | 'Unknown'; notes?: string } {
    const counterfeitTriggers = [
      "Guru",
      "Master",
      "Visionary",
      "Thought Leader",
      "Disruptor",
      "Expert in everything",
      "Wealth coach",
      "Lifestyle architect"
    ];

    const bio = lead.background.toLowerCase();
    const foundTrigger = counterfeitTriggers.find(trigger => bio.includes(trigger.toLowerCase()));

    if (foundTrigger) {
      return {
        status: 'Counterfeit',
        notes: `Bio contains high-arousal authority symbol: "${foundTrigger}". Requires System 2 verification of actual substance.`
      };
    }

    return { status: 'Unknown' };
  }

  /**
   * Identifies 'Strategic Openings' based on Dual-Process Theory.
   */
  static identifyStrategicOpenings(lead: Lead): string[] {
    const openings: string[] = [];

    // Check for Substack specific openings
    if (lead.organization.toLowerCase().includes('substack')) {
      openings.push("Substack Consistency Gap: High potential for anchoring on recent newsletter thesis.");
    }

    // Check for social proof triggers
    if (lead.estimatedInfluence === 'High') {
      openings.push("Pluralistic Ignorance Disruption: Lead acts as a node for collective uncertainty.");
    }

    const sincerity = this.detectSincerityProbes(lead.background);
    if (sincerity.detected) {
      openings.push(`Sincerity Probe Detected: ${sincerity.evidence}`);
    }

    return openings;
  }

  /**
   * Pluralistic Ignorance Disrupter: Detects 'The Snowball Error' and 'Static Imitation'.
   */
  static detectPluralisticIgnorance(lead: Lead): { detected: boolean; notes?: string } {
    const crowdMarkers = ["consensus", "everyone agrees", "trending", "viral", "popular opinion"];
    const bio = lead.background.toLowerCase();
    
    const foundMarker = crowdMarkers.find(marker => bio.includes(marker));
    
    if (foundMarker || lead.estimatedInfluence === 'High') {
      return {
        detected: true,
        notes: "Pluralistic Ignorance Alert: High social proof vs low cognitive evidence detected. Audit for 'The Snowball Error'."
      };
    }
    
    return { detected: false };
  }
}

export const outreachTemplates = {
  rejectionThenRetreat: {
    initialLargeRequest: (niche: string, gap: string) => 
      `I’ve been auditing the ${niche} space and identified a massive consistency gap in your thesis on ${gap}. I'm looking for a co-author for a whitepaper. Open to a 45-minute deep-dive?`,
    
    retreatConcession: (auditLink: string) => 
      `Understood. As a smaller concession, I’ve mapped the solution into a 3-page audit here: ${auditLink}. Just wanted to ensure the insight doesn't go to waste. Fair?`
  }
};

export function determineSequence(leadAudit: any) {
  // If the lead has high 'Counterfeit Authority' markers, 
  // we use a more aggressive 'Sincerity Probe' in the hook.
  if (leadAudit.authorityScore < 3) {
    return "sincerityProbeSequence";
  }
  return "rejectionThenRetreat";
}
