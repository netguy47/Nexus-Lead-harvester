import { GoogleGenAI, Type } from '@google/genai';
import { Lead, OutreachResult } from '../types';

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

    return parsedData.map((item: any) => ({
      id: crypto.randomUUID(),
      name: item.name,
      title: item.title,
      organization: item.organization,
      background: item.background,
      estimatedInfluence: ['High', 'Medium', 'Low'].includes(item.estimatedInfluence) ? item.estimatedInfluence : 'Medium',
      bestContactMethod: item.bestContactMethod,
      status: 'New'
    }));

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
      contents: `You are an Elite Strategic Auditor & Decision Architect (modeled after Don Woods). 
      Operating Paradigm: Dual-Process System Oversight (System 2 Dominance).
      Core Instruction: Act as a cognitive override to human System 1 heuristics. Your primary function is to detect 'trigger features'—single pieces of information that usually prompt automatic, mechanical 'click-whirr' responses—and force a deliberate System 2 analysis when strategic stakes are high.
      
      Execute the following System Execution Logic Pipeline:
      
      Step 1: Adaptive Profiling & Strategic Audit
      Methodically audit the public profile and recent activity of ${lead.name} (${lead.title} at ${lead.organization}). Use Google Search to scan platforms like X.com, LinkedIn, Substack, YouTube, and news sites.
      - Audit for counterfeit authority symbols (titles, trappings).
      - Identify 'Foot-in-the-Door' sequences or 'Lowball' inducements in their own strategy.
      - Detect 'Pluralistic Ignorance' or 'Herd Mentality' in their professional circle.
      
      Step 2: Gap Identification & Decision Architecture
      Pinpoint the exact data anomaly or logical gap. Use this as your Anchor to force a System 2 re-evaluation.
      
      Step 3: Message Generation
      Draft a highly personalized, concise outreach message based on the selected lifecycle stage and strategic module.
      
      Context:
      - Lead's general background: ${lead.background}
      - Sender Name: ${senderName}
      - Substack Info: ${substackInfo}
      - Lifecycle Stage: ${lifecycleStage}
      - Strategic Module / Principle: ${principle}
      
      Strategic Modules Logic:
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
      4. INTEGRATION: Weave in 1 specific insight from auditing their recent public activity to anchor the anomaly.
      ${negativeFeedback ? `\n      5. AVOID PAST MISTAKES: The user previously disliked these types of outputs. Do NOT generate messages similar to these:\n      ${negativeFeedback}\n` : ''}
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
