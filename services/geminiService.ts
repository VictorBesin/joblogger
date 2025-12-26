import { GoogleGenAI, Type } from "@google/genai";
import { Task, AiInsightResponse } from "../types";
import { TaskTypeConfig } from "../store/useConfigStore";

// Initialize Gemini Client
const apiKey = process.env.API_KEY;
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

export const getProductivityInsight = async (tasks: Task[], taskConfigs: TaskTypeConfig[]): Promise<AiInsightResponse | null> => {
  if (!ai) {
    console.warn("Gemini API Key is missing.");
    return null;
  }

  if (tasks.length === 0) {
    return {
      summary: "No tasks logged yet today.",
      tip: "Pick a task type and start the timer to get moving!"
    };
  }

  // Format: "- Title (8m 30s) [Target: 8m]"
  const taskList = tasks.map(t => {
    const config = taskConfigs.find(c => c.name === t.title);
    const targetMins = config ? Math.floor(config.targetSeconds / 60) : 8;
    const mins = Math.floor(t.duration / 60);
    const secs = t.duration % 60;
    return `- ${t.title} (${mins}m ${secs}s) [Target: ${targetMins}m]`;
  }).join("\n");

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash", // Using 2.0 as 2.5 might not be available/valid here
      contents: `Analyze the following list of completed tasks and their durations.
      The user has defined specific targets for each task. Compare the actual time to the target time.
      
      Tasks:
      ${taskList}
      
      Return a response in JSON format with two fields: 'summary' (a 1-sentence analytical summary about overall pace relative to targets) and 'tip' (a 1-sentence actionable tip to improve handling time or focus).`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            tip: { type: Type.STRING }
          },
          required: ["summary", "tip"]
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as AiInsightResponse;
    }
    return null;

  } catch (error) {
    console.error("Failed to generate insight:", error);
    throw error;
  }
};