
import { GoogleGenAI, Type } from "@google/genai";
import { AgentRole, TaskPlan, CodeOutput } from "../types";

// Initialize the GoogleGenAI client with the API key from environment variables.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
const MODEL_NAME = 'gemini-3-pro-preview';

export const agentPrompts = {
  [AgentRole.PLANNER]: `You are the lead Project Planner. Your job is to break down a complex technical request into a structured step-by-step plan. Focus on logical sequencing and technical feasibility.`,
  [AgentRole.CODER]: `You are a Senior Software Engineer. Your job is to write high-quality, efficient, and well-documented code based on a specific task description.`,
  [AgentRole.TESTER]: `You are a Quality Assurance Engineer. Your job is to analyze code for potential bugs, security vulnerabilities, and edge cases. You provide constructive feedback for fixes.`,
  [AgentRole.REVIEWER]: `You are a Technical Lead Reviewer. Your job is to look at the final output and ensure it meets all the requirements, follows best practices, and is ready for deployment.`
};

export async function generatePlan(task: string): Promise<TaskPlan> {
  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Task: ${task}\nCreate a structured implementation plan. Return the response in JSON format.`,
    config: {
      systemInstruction: agentPrompts[AgentRole.PLANNER],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          steps: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.INTEGER },
                description: { type: Type.STRING },
                completed: { type: Type.BOOLEAN }
              },
              required: ["id", "description", "completed"]
            }
          }
        },
        required: ["title", "steps"]
      }
    }
  });

  try {
    const text = response.text || '{}';
    return JSON.parse(text.trim()) as TaskPlan;
  } catch (e) {
    throw new Error("Failed to parse plan JSON");
  }
}

export async function generateCode(step: string, context: string): Promise<CodeOutput[]> {
  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Current Step: ${step}\nContext: ${context}\nGenerate the necessary code files. Return in JSON format.`,
    config: {
      systemInstruction: agentPrompts[AgentRole.CODER],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            filename: { type: Type.STRING },
            language: { type: Type.STRING },
            code: { type: Type.STRING }
          },
          required: ["filename", "language", "code"]
        }
      }
    }
  });

  try {
    const text = response.text || '[]';
    return JSON.parse(text.trim()) as CodeOutput[];
  } catch (e) {
    throw new Error("Failed to parse code JSON");
  }
}

export async function runTest(code: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Analyze this code for bugs and issues:\n\n${code}`,
    config: {
      systemInstruction: agentPrompts[AgentRole.TESTER],
      // When setting maxOutputTokens, we must provide a thinkingBudget.
      // However, the previous code only had thinkingConfig.
      // Using gemini-3-pro-preview allows a large thinking budget.
      thinkingConfig: { thinkingBudget: 2000 }
    }
  });
  return response.text || "No issues found.";
}

export async function reviewOutput(finalResult: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Review this final technical output for completeness and quality:\n\n${finalResult}`,
    config: {
      systemInstruction: agentPrompts[AgentRole.REVIEWER]
    }
  });
  return response.text || "Looks good to me.";
}
