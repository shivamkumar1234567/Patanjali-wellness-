import { GoogleGenAI, Type } from "@google/genai";
import { PatientRecord } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Extracts patient data from an uploaded image (OCR + Structuring).
 */
export const extractDataFromImage = async (base64Image: string, mimeType: string): Promise<PatientRecord[]> => {
  try {
    const model = 'gemini-2.5-flash';

    const prompt = `
      Analyze the provided image of a patient/guest list table.
      Extract the data into a structured JSON format.
      
      The table columns generally correspond to: 
      - S.N. (Serial Number)
      - R. No. (Room Number)
      - G. (Gender - M or F)
      - Therapy (List of codes like EN, JN, EW)
      - Name
      - Mobile No.
      - A. Date (Arrival Date)
      - D. Date (Departure Date)
      - Remark (e.g., VIP)
      - Di. (Diet - Optional)
      
      There is usually a header indicating the Block Name (e.g., "Block No.1", "Block No.7", "Vanprasth Ashram"). Extract this as "blockName" for every row.
      
      Format dates as YYYY-MM-DD. If the year is '25', assume 2025.
      If a field is empty, use an empty string.
      Generate a unique random ID for the 'id' field.
    `;

    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Image,
              mimeType: mimeType,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              serialNumber: { type: Type.NUMBER },
              roomNumber: { type: Type.STRING },
              gender: { type: Type.STRING },
              therapy: { type: Type.STRING },
              name: { type: Type.STRING },
              mobile: { type: Type.STRING },
              arrivalDate: { type: Type.STRING },
              departureDate: { type: Type.STRING },
              remark: { type: Type.STRING },
              blockName: { type: Type.STRING },
              diet: { type: Type.STRING },
            },
            required: ["serialNumber", "roomNumber", "name"],
          },
        },
      },
    });

    if (!response.text) return [];
    
    // Parse the JSON response
    const data = JSON.parse(response.text) as PatientRecord[];
    
    // Post-processing to ensure valid data structure if needed
    return data.map(record => ({
      ...record,
      id: crypto.randomUUID(), // Ensure truly unique ID on client side
      gender: (record.gender === 'M' || record.gender === 'F') ? record.gender : 'M', // Fallback
    }));

  } catch (error) {
    console.error("Error parsing image with Gemini:", error);
    throw new Error("Failed to extract data from image.");
  }
};

/**
 * Chat with the dataset using Gemini.
 */
export const chatWithDataset = async (
  currentData: PatientRecord[], 
  userQuery: string,
  history: { role: string, parts: { text: string }[] }[]
): Promise<string> => {
  try {
    // We only send a summary of data to avoid token limits if the list is huge,
    // but for < 1000 rows, flash handles it easily.
    // We'll format the data as a CSV-like string for token efficiency.
    
    const dataContext = currentData.map(r => 
      `${r.serialNumber}|${r.blockName}|${r.roomNumber}|${r.name}|${r.gender}|${r.therapy}|${r.remark}|${r.arrivalDate}`
    ).join('\n');

    const systemInstruction = `
      You are an intelligent assistant for the Shatkarma Data Management App.
      You have access to the current patient/guest list below.
      
      Data Format: SN|Block|Room|Name|Gender|Therapy|Remark|Arrival
      
      --- DATA START ---
      ${dataContext}
      --- DATA END ---

      Answer the user's questions based ONLY on this data. 
      You can calculate totals, find specific people, summarize therapies, and identify VIPs.
      Keep answers concise and professional.
    `;

    const chatSession = ai.chats.create({
      model: 'gemini-2.5-flash',
      config: {
        systemInstruction,
      },
      history: history.map(h => ({
        role: h.role,
        parts: h.parts
      }))
    });

    const result = await chatSession.sendMessage({ message: userQuery });
    return result.text || "I couldn't process that request.";

  } catch (error) {
    console.error("Chat error:", error);
    return "Sorry, I encountered an error analyzing the data.";
  }
};