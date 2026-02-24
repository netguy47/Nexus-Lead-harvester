import { GoogleGenAI, Type } from '@google/genai';
import { Lead, OutreachResult } from '../types';
import { BehaviorEngine, calculateSheepScore, ThreadMetadata } from './behaviorEngine';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const harvestLeads = async (profile: string, location: string): Promise<Lead[]> => {
  try {
    // Step 1: Search for information
    const searchResponse = await ai.models.generateContent({
      model: 'gemini-3.1-pro-preview',
      contents: `Search for public information about specific, high-profile individuals matching this profile: "${profile}" in "${location}". 
      Focus your search on platforms such as X.com, Facebook, Instagram, Substack, YouTube, Clout Hub, and similar networks to gather public contact information.
      Find 5 distinct real people. For each person, gather their full name, current title, organization, a brief summary of their professional background, their estimated level of influence in their field (High, Medium, Low), and the most likely best professional contact method (e.g., LinkedIn, Professional Email, Organization Contact Form, or public social media handles).`,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const rawData = searchResponse.text;

    if (!rawData) {
      throw new Error("Failed to retrieve data from search.");
    }

    // Step 2: Structure the data into JSON
    const structResponse = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Extract the following information from the provided text and format it as a JSON array of objects.
      
      Text:
      ${rawData}
      
      Ensure you extract 5 distinct individuals if possible. If fewer are found, extract those.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING, description: "Full name of the individual" },
              title: { type: Type.STRING, description: "Current job title or role" },
              organization: { type: Type.STRING, description: "Company, church, or organization they belong to" },
              background: { type: Type.STRING, description: "Brief summary of their professional background" },
              estimatedInfluence: { type: Type.STRING, description: "High, Medium, or Low" },
              bestContactMethod: { type: Type.STRING, description: "e.g., LinkedIn, Professional Email" }
            },
            required: ["name", "title", "organization", "background", "estimatedInfluence", "bestContactMethod"]
          }
        }
      }
    });

    let jsonStr = structResponse.text?.trim() || "[]";
    
    // Clean markdown formatting if present
    if (jsonStr.startsWith('```json')) {
      jsonStr = jsonStr.substring(7);
    } else if (jsonStr.startsWith('```')) {
      jsonStr = jsonStr.substring(3);
    }
    if (jsonStr.endsWith('```')) {
      jsonStr = jsonStr.substring(0, jsonStr.length - 3);
    }
    jsonStr = jsonStr.trim();
    
    const parsedData = JSON.parse(jsonStr);

    return parsedData.map((item: any) => {
      const lead: Lead = {
        id: crypto.randomUUID(),
        name: item.name,
        title: item.title,
        organization: item.organization,
        background: item.background,
        estimatedInfluence: ['High', 'Medium', 'Low'].includes(item.estimatedInfluence) ? item.estimatedInfluence : 'Medium',
        bestContactMethod: item.bestContactMethod,
        status: 'New'
      };

      // Apply Behavior Engine Audits
      const authorityAudit = BehaviorEngine.auditAuthority(lead);
      lead.auditNotes = authorityAudit.notes;
      lead.strategicOpenings = BehaviorEngine.identifyStrategicOpenings(lead);

      // Simulate Thread Audit for Pluralistic Ignorance
      const mockThreadData: ThreadMetadata = {
        likes: lead.estimatedInfluence === 'High' ? 1200 : 45,
        retweets: lead.estimatedInfluence === 'High' ? 300 : 12,
        replies: [
          { text: "Great point!", authorId: "1" },
          { text: "Agree 💯", authorId: "2" },
          { text: "This is so true", authorId: "3" }
        ],
        originalPostContent: lead.background
      };

      const threadAudit = calculateSheepScore(mockThreadData);
      if (threadAudit.isStrategicOpening) {
        lead.status = 'HIGH_PRIORITY_DISRUPTION';
        lead.suggestedTactic = threadAudit.disruptionTactic || undefined;
        lead.auditNotes = (lead.auditNotes ? lead.auditNotes + " " : "") + `Sheep Score: ${threadAudit.sheepScore}. Pluralistic Ignorance detected.`;
      }

      return lead;
    });

  } catch (error) {
    console.error("Error harvesting leads:", error);
    throw error;
  }
};

export const generateOutreachMessage = async (
  lead: Lead, 
  principle: string, 
  lifecycleStage: string, 
  senderName: string, 
  substackInfo: string,
  knowledgeBase: string,
  negativeFeedback?: string
): Promise<OutreachResult> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-pro-preview',
      contents: `You are a Strategic Intent Auditor (modeled after Don Woods). 
      Framework: Dual-Process Theory (System 1 vs System 2).
      Objective: Process harvested leads from X.com and Substack. Identify 'Strategic Openings' where cognitive bias is high or where System 2 override is required.
      Core Instruction: Act as a cognitive override to human System 1 heuristics. Your primary function is to detect 'trigger features'—single pieces of information that usually prompt automatic, mechanical 'click-whirr' responses—and force a deliberate System 2 analysis when strategic stakes are high.
      
      Execute the following Strategic Lead Vetting Protocol:
      
      Step 1: Authority & Commitment Audit
      Methodically audit the public profile and recent activity of ${lead.name} (${lead.title} at ${lead.organization}). Use Google Search to scan platforms like X.com, LinkedIn, Substack, YouTube, and news sites.
      - Authority Check: Identify and flag 'Counterfeit Authority' in lead bios (titles, tailored clothing, prestige autos without verified expertise). If yes, prepare a 'Substance-based' contrast message.
      - Commitment Audit: Identify the lead's recent public commitments on X or other platforms. Map the 'Lowball Deflector' logic: offer a resource that reinforces their existing stand to trigger the Consistency principle.
      
      Step 2: Social Proof & Gap Identification
      - Social Proof Disruption: Scan for 'Pluralistic Ignorance' in the lead's niche (where a crowd is ignoring a problem). Position the Substack as the 'Singular Decisive Accountability' source.
      - Gap Identification: Pinpoint the exact data anomaly or logical gap. Use this as your Anchor to force a System 2 re-evaluation.
      
      Step 3: Message Generation & Redefinition
      Draft a highly personalized, concise outreach message based on the selected lifecycle stage and strategic module.
      - The Redefinition Hook: Instead of 'I saw your profile', use 'I noticed a consistency gap in [Topic]'.
      - Injunctive Norm Framing: Focus on what a professional in their position *ought* to do.
      - Scarcity Utility: Highlight a specific, time-bound insight rather than a generic subscription.
      - Redefinition Maneuver: Always reclassify 'favors' or 'unsolicited gifts' as 'strategic compliance devices' that provide immediate utility, bypassing the lead's 'red alert' for marketing traps.
      
      Context:
      - Lead's general background: ${lead.background}
      - Sender Name: ${senderName}
      - Substack Info: ${substackInfo}
      - Lifecycle Stage: ${lifecycleStage}
      - Strategic Module / Principle: ${principle}
      
      Strategic Modules Logic:
      - Pluralistic Ignorance Disrupter: Audit for 'The Snowball Error' (engagement based on momentum, not info). Identify the 'Unspoken Technical Flaw'. Use 'The Pattern Interrupt' (While consensus focuses on X, logic suggests Y) or 'Decisive Guidance' archetypes.
      - Authority Validation: Use the 'Two-Question Filter' (Is this authority an expert? How truthful are they?). Detect 'Sincerity Probes'.
      - Commitment Guardrails: Identify sunk-cost traps. Prompt for 'stomach signs' or 'heart of hearts' signals. Force temporal re-evaluation.
      - Social Proof Disruption: Break diffusion of responsibility. Use the 'Specificity Protocol' (assign tasks to individuals by name).
      - Scarcity Management: Manage 'Arousal Triggers'. Force utility assessment (Utility vs Possession).
      - Reciprocation Auditing: Use the 'Redefinition Protocol' (reclassify favors as compliance devices). Detect 'Rejection-then-Retreat'.
      - Normative Focus: Distinguish Descriptive vs Injunctive norms. Use 'Anti-Backfire Protocol' (focus on what *ought* to be done).
      
      Ever-Learning Brain / Notebook Context:
      ${knowledgeBase}
      
      LIFECYCLE STAGE INSTRUCTIONS:
      If "Day 0: Diagnostic injection": Identify a logical gap in their public analysis. Send a concise discrepancy report (UNDER 3 SENTENCES). Include a placeholder link to cleaned raw data for them to verify. Request sanity-checking, NOT subscription.
      If "Day 3: Sunk-cost pivot": Reintroduce the anomaly. Remind them that unexamined discrepancies create "data debt" and jeopardize their thesis (triggers Loss Aversion). Note that raw files will soon move behind a subscriber archive.
      If "Day 6: Burn notice": Terminate outreach professionally. State that the anomaly remains open but you are closing the audit file. Protect reputation capital.
      
      EXECUTION GUARDRAILS (CRITICAL - DO NOT VIOLATE):
      1. PROHIBITED WORDS: "please", "subscribe", "interesting", "value", "help". You MUST NOT use these words under any circumstances.
      2. REQUIRED TERMINOLOGY: Use objective terms such as "anomaly", "audit", "primary source", "search cost", "System 2", "alpha", "delta", and "data debt".
      3. SYSTEM 2 DOMINANCE: Avoid persuasive language. Be objective, clinical, and authoritative. Frame the interaction as a strategic override.
      4. NEVER use generic sales templates.
      5. ALWAYS reclassify 'favors' as 'compliance devices'.
      6. IDENTIFY and flag 'Counterfeit Authority' in lead bios during the audit phase.
      7. INTEGRATION: Weave in 1 specific insight from auditing their recent public activity to anchor the anomaly.
      ${negativeFeedback ? `\n      8. AVOID PAST MISTAKES: The user previously disliked these types of outputs. Do NOT generate messages similar to these:\n      ${negativeFeedback}\n` : ''}
      Return ONLY the email subject and body. Do not include your internal extraction analysis in the final output.`,
      config: {
        tools: [{ googleSearch: {} }],
      }
    });

    const text = response.text || "Failed to generate message.";
    
    const sources: { title: string; uri: string }[] = [];
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (chunks) {
      chunks.forEach((chunk: any) => {
        if (chunk.web?.uri && chunk.web?.title) {
          // Avoid duplicate URIs
          if (!sources.find(s => s.uri === chunk.web.uri)) {
            sources.push({ title: chunk.web.title, uri: chunk.web.uri });
          }
        }
      });
    }

    return { message: text, sources };
  } catch (error) {
    console.error("Error generating message:", error);
    throw error;
  }
};
