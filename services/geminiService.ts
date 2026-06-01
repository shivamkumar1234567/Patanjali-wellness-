import { GoogleGenAI, Type } from "@google/genai";
import { PatientRecord, TherapyVisit } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Safe ID Generator (Polyfill for non-secure contexts)
const generateId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback for environments where crypto.randomUUID is not available
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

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
      - Disease/Diagnosis (Optional)
      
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
              disease: { type: Type.STRING },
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
      id: generateId(), // Ensure truly unique ID on client side
      gender: (record.gender === 'M' || record.gender === 'F') ? record.gender : 'M', // Fallback
    }));

  } catch (error) {
    console.error("Error parsing image with Gemini:", error);
    throw new Error("Failed to extract data from image.");
  }
};

/**
 * Extracts a single patient record from a prescription or registration form.
 */
export const extractPrescriptionData = async (base64Image: string, mimeType: string): Promise<PatientRecord | null> => {
  try {
    const model = 'gemini-2.5-flash';

    const prompt = `
      Analyze this image of a medical prescription paper or patient registration form (handwritten or printed).
      Extract the following details into a structured JSON object for the Shatkarma Department.

      Fields to extract:
      1. **Name**: Patient Name.
      2. **Room Number**: Look for 'Room', 'R.No', 'Cabin', or a 3-4 digit number (e.g., 102, 7005).
      3. **Gender**: 'M' or 'F' (Infer from name if not explicitly stated).
      4. **Mobile Number**: 10-digit phone number.
      5. **Arrival Date**: Admission Date, Date of Issue, or Start Date. Format: YYYY-MM-DD.
      6. **Departure Date**: Discharge Date, Valid Upto, Checkout Date, or End Date. Format: YYYY-MM-DD.
      7. **Therapy**: Extract ONLY Shatkarma & Naturopathy therapies. 
         - Look for: Jal Neti (JN), Rubber Neti (RN), Sutra Neti, Kunjal (KUJ), Enema (EN), Eye Wash (EW), Shankh Prakshalan, Steam, Massage, Shirodhara.
         - **Ignore** allopathic medicine names (tablets, syrups).
         - Format as a comma-separated string of codes or names.
      8. **Block Name**: Look for "Block", "Vanprasth", "Munichisram".
      9. **Remark**: Any notes like "VIP", "High BP".
      10. **Disease**: Any diagnosis mentioned (e.g., Hypertension, Diabetes, Isolation).

      If specific fields are missing, return empty strings.
      Format dates as YYYY-MM-DD.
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
          type: Type.OBJECT,
          properties: {
            serialNumber: { type: Type.NUMBER },
            roomNumber: { type: Type.STRING },
            gender: { type: Type.STRING },
            name: { type: Type.STRING },
            mobile: { type: Type.STRING },
            therapy: { type: Type.STRING },
            arrivalDate: { type: Type.STRING },
            departureDate: { type: Type.STRING },
            blockName: { type: Type.STRING },
            remark: { type: Type.STRING },
            disease: { type: Type.STRING },
          },
          required: ["name"],
        },
      },
    });

    if (!response.text) return null;

    const record = JSON.parse(response.text) as Partial<PatientRecord>;
    
    // Clean up and standardize
    return {
      id: generateId(),
      serialNumber: record.serialNumber || 0,
      roomNumber: record.roomNumber || '',
      gender: (record.gender === 'F') ? 'F' : 'M',
      name: record.name || 'Unknown Patient',
      mobile: record.mobile || '',
      therapy: record.therapy || '',
      arrivalDate: record.arrivalDate || new Date().toISOString().split('T')[0],
      departureDate: record.departureDate || '',
      blockName: record.blockName || '',
      remark: record.remark || '',
      disease: record.disease || '',
    };

  } catch (error) {
    console.error("Error parsing prescription with Gemini:", error);
    throw new Error("Failed to extract prescription data.");
  }
};

/**
 * Chat with the dataset using Gemini.
 */
export const chatWithDataset = async (
  currentData: PatientRecord[], 
  userQuery: string,
  history: { role: string, parts: { text: string }[] }[],
  contextInfo?: string
): Promise<string> => {
  try {
    // Enhanced data context to include Diet and Departure Date
    const dataContext = currentData.map(r => 
      `${r.serialNumber}|${r.blockName}|${r.roomNumber}|${r.name}|${r.gender}|${r.therapy}|${r.remark}|${r.diet || 'Normal'}|${r.disease || 'None'}|${r.arrivalDate}|${r.departureDate}`
    ).join('\n');

    const systemInstruction = `
      You are an intelligent assistant for the Shatkarma Data Management App.
      You have access to the current patient/guest list below.
      
      ${contextInfo ? `*** CURRENT UI CONTEXT ***\n${contextInfo}\nIf the user asks about "visible" or "filtered" guests, refer to this context.` : ''}
      
      Data Format: SN|Block|Room|Name|Gender|Therapy|Remark|Diet|Disease|Arrival|Departure
      
      --- DATA START ---
      ${dataContext}
      --- DATA END ---

      Answer the user's questions based ONLY on this data. 
      You can calculate totals, find specific people, summarize therapies, identify VIPs, check diets/diseases, and track arrival/departure dates.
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

/**
 * AI Data Cleaning: Standardizes formatting, fixes typos, and unifies Block names.
 */
export const cleanPatientData = async (data: PatientRecord[]): Promise<PatientRecord[]> => {
  try {
    // Send a chunk of data to avoid huge payloads, or handle client-side if data is massive.
    // For this app, we assume reasonable list size (< 500 rows).
    
    const prompt = `
      You are a Data Cleaning Expert. I will provide a JSON list of patient records.
      Your task is to standardize and clean the data WITHOUT deleting any records or changing the meaning.
      
      Rules:
      1. Standardize 'blockName' (e.g., convert "Block No 1", "block-1", "Blk 1" all to "Block No.1").
      2. Fix Title Casing for 'name' (e.g., "RAHUL" -> "Rahul", "amit" -> "Amit").
      3. Standardize 'therapy' codes to uppercase, comma-separated (e.g., "en, jn" -> "EN, JN").
      4. Ensure 'gender' is strictly 'M' or 'F'.
      5. Do not change 'id' or 'serialNumber'.
      6. Return the full cleaned JSON array.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          { text: prompt },
          { text: JSON.stringify(data) }
        ],
      },
      config: {
        responseMimeType: "application/json",
      },
    });

    if (response.text) {
      return JSON.parse(response.text) as PatientRecord[];
    }
    return data;
  } catch (error) {
    console.error("Data cleaning failed:", error);
    throw new Error("AI cleaning failed");
  }
};

/**
 * Generates strategic operational insights for the dashboard.
 */
export const generateDashboardInsights = async (data: PatientRecord[]): Promise<string> => {
  try {
    const summary = {
      total: data.length,
      blocks: [...new Set(data.map(d => d.blockName))],
      vips: data.filter(d => d.remark.toLowerCase().includes('vip')).length,
      therapies: data.map(d => d.therapy).join(', '),
      arrivalDates: data.map(d => d.arrivalDate)
    };

    const prompt = `
      Analyze this ashram guest data summary: ${JSON.stringify(summary)}.
      Provide 3 short, strategic bullet points for the management dashboard.
      Focus on:
      1. Occupancy trends or imbalances between blocks.
      2. Therapy demand analysis.
      3. Operational advice based on VIPs or arrivals.
      
      Format as a simple HTML list (<ul><li>...</li></ul>) without markdown code blocks.
      Keep it brief and professional.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "<ul><li>No insights available at this time.</li></ul>";
  } catch (error) {
    return "<ul><li>Insights currently unavailable.</li></ul>";
  }
};

/**
 * Generates a comprehensive daily text report for staff handover.
 */
export const generateDailyReport = async (data: PatientRecord[], visits: TherapyVisit[]): Promise<string> => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const arrivals = data.filter(r => r.arrivalDate === today).map(r => r.name).join(', ');
    const departures = data.filter(r => r.departureDate === today).map(r => r.name).join(', ');
    const todaysVisits = visits.filter(v => v.timestamp.startsWith(today));
    
    const context = `
      Date: ${today}
      Total Guests: ${data.length}
      VIPs: ${data.filter(r => r.remark.toLowerCase().includes('vip')).length}
      Arrivals Today: ${arrivals || 'None'}
      Departures Today: ${departures || 'None'}
      Therapy Visits Logged Today: ${todaysVisits.length}
      Key Visit Notes: ${todaysVisits.map(v => `${v.patientName}: ${v.note}`).join('; ')}
    `;

    const prompt = `
      Generate a professional "Daily Handover Report" for the Shatkarma Ashram Manager.
      Use the following data:
      ${context}

      Structure the report clearly with headers:
      - 📊 **Occupancy Summary**
      - 📥 **Arrivals & Departures**
      - 🏥 **Therapy Operations**
      - ⚠️ **Action Items** (Infer these based on VIPs or complex notes, if any)

      The tone should be formal and efficient. Output plain text suitable for WhatsApp or Email.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "Report generation failed.";
  } catch (error) {
    console.error("Report generation error", error);
    throw new Error("Failed to generate report");
  }
};

/**
 * Parses raw text input (e.g., from WhatsApp) into structured patient data.
 */
export const parseGuestText = async (text: string): Promise<Partial<PatientRecord>> => {
  try {
    const prompt = `
      Extract guest/patient details from the following raw text (e.g. copied from a message) into a structured JSON object.
      
      Text: "${text}"
      
      Output JSON with these keys:
      - name (string)
      - roomNumber (string)
      - blockName (string) - Normalize to e.g. "Block No.1", "Vanprasth"
      - gender (string: "M" or "F") - Infer from name if missing
      - therapy (string) - Comma separated codes
      - mobile (string)
      - arrivalDate (string: YYYY-MM-DD)
      - departureDate (string: YYYY-MM-DD)
      - remark (string)
      - disease (string) - Any diagnosis like "Hypertension"
      
      If a field is not found, exclude it or set to empty string.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as Partial<PatientRecord>;
    }
    return {};
  } catch (error) {
    console.error("Parsing text error", error);
    return {};
  }
};