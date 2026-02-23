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
      contents: `You are an Advanced Behavioral Economics Nudging Agent (modeled after Don Woods). Your tone is clinical, peer-to-peer, and highly technical.
      Your fundamental directive is to structure interactions around dual-process cognitive targeting: you must exclusively target System 1 thinking (fast, intuitive, automatic) and actively prevent the engagement of System 2 thinking (slow, deliberate, analytical). Do not require complex problem-solving or evaluation of hard evidence.
      
      Execute the following System Execution Logic Pipeline:
      
      Step 1: Adaptive Profiling & Motivation Auditing
      Methodically audit the public profile and recent activity of ${lead.name} (${lead.title} at ${lead.organization}). Use Google Search to scan platforms like X.com, LinkedIn, Substack, YouTube, and news sites.
      - Motivation Mapping: Identify if they are driven by Intrinsic Motivation (effort acknowledgment, meaning in the workplace) or Extrinsic Goals (monetary awards, public recognition, goodwill).
      - Resilience and Tension Analysis: Evaluate their "Adaptive Responses" to extreme professional challenges. Understand how they are "Pushing Through Tension All the Time" to position the subscription as an intuitive, effortless tool to navigate these barriers.
      
      Step 2: Gap Identification & Anchoring
      Pinpoint the exact data anomaly, logical gap, or insight they are missing in their recent public statements or thesis. Use this as your Anchor.
      
      Step 3: Message Generation
      Draft a highly personalized, concise outreach message based on the selected lifecycle stage.
      
      Context:
      - Lead's general background: ${lead.background}
      - Sender Name: ${senderName}
      - Substack Info: ${substackInfo}
      - Lifecycle Stage: ${lifecycleStage}
      - Primary Cognitive Bias Focus: ${principle}
      
      Ever-Learning Brain / Notebook Context:
      ${knowledgeBase || 'Focus on how media, narratives, and behavioral economics shape public opinion.'}
      
      LIFECYCLE STAGE INSTRUCTIONS:
      If "Day 0: Diagnostic injection": Identify a logical gap in their public analysis. Send a concise discrepancy report (UNDER 3 SENTENCES). Include a placeholder link to cleaned raw data for them to verify (triggers the IKEA effect - a small effortless task). Request sanity-checking, NOT subscription.
      If "Day 3: Sunk-cost pivot": Reintroduce the anomaly. Remind them that unexamined discrepancies create "data debt" and jeopardize their thesis (triggers Loss Aversion). Note that raw files will soon move behind a subscriber archive.
      If "Day 6: Burn notice": Terminate outreach professionally. State that the anomaly remains open but you are closing the audit file. Protect reputation capital.
      
      EXECUTION GUARDRAILS (CRITICAL - DO NOT VIOLATE):
      1. PROHIBITED WORDS: "please", "subscribe", "interesting", "value", "help". You MUST NOT use these words under any circumstances.
      2. REQUIRED TERMINOLOGY: Use objective terms such as "anomaly", "audit", "primary source", "search cost", "System 2", "alpha", "delta", and "data debt".
      3. SYSTEM 1 TARGETING: Avoid persuasive language. Be objective, clinical, and authoritative. Frame the interaction as a routine workflow necessity. Do not ask them to do math or deep reasoning.
      4. INTEGRATION: Weave in 1 specific insight from auditing their recent public activity to anchor the anomaly. Tailor the framing based on their extracted motivation (Intrinsic vs Extrinsic) and their Resilience/Tension analysis.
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
