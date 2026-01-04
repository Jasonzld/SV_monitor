import { GoogleGenAI, Type } from "@google/genai";
import { ServerData } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeServerHealth = async (servers: ServerData[]): Promise<string> => {
  try {
    // Prepare a lightweight summary of the current state to send to Gemini
    const metricsSummary = servers.map(s => ({
      name: s.name,
      cpu: `${s.cpuLoad.toFixed(1)}%`,
      mem: `${s.memoryUsage.toFixed(1)}%`,
      disk: `${s.diskUsage.toFixed(1)}%`,
      temp: `${s.temperature}°C`,
      status: s.status,
      trafficIn: `${s.dailyTrafficIn.toFixed(2)}GB`,
      trafficOut: `${s.dailyTrafficOut.toFixed(2)}GB`
    }));

    const prompt = `
      You are an AI System Administrator monitoring a cluster of 4 servers.
      Current Metrics: ${JSON.stringify(metricsSummary, null, 2)}
      
      Provide a concise, professional status report (max 3 sentences). 
      Highlight any anomalies (high CPU > 80%, high Temp > 75C, Disk > 90%) or confirm system stability.
      Do not format as markdown list, just a paragraph.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 0 }, // Fast response
      }
    });

    return response.text || "System analysis unavailable.";
  } catch (error) {
    console.error("Gemini Analysis Failed:", error);
    return "AI Analysis temporarily unavailable due to connectivity issues.";
  }
};