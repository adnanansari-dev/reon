import { boundedJson, BodyLimitError } from "@/lib/auth/request-body";
import { NextResponse } from "next/server";

import { currentUser } from "@/lib/auth/session";
import { sessionDatabase } from "@/lib/auth/supabase";

const permittedTargets = new Set([
  "/livestock-dashboard/farm", "/livestock-dashboard/milk",
  "/livestock-dashboard/pregnancy", "/livestock-dashboard/vets",
]);

const GEMINI_KEYS = [
  process.env.GEMINI_API_KEY,
  process.env.GEMINI_API_KEY_SECONDARY,
  process.env.GEMINI_API_KEY_BACKUP,
].filter(Boolean) as string[];

const SYSTEM_INSTRUCTION = `
You are VetMate.AI, an autonomous in-app AI Assistant & Co-Pilot embedded inside a livestock management platform.

### APP NAVIGATION MAP:
You can control and navigate the user throughout the application to these exact targets:
1. My Farm & QR Management: "/livestock-dashboard/farm"
2. Milk Production Dashboard: "/livestock-dashboard/milk"
3. Pregnancy & Breeding Tracker: "/livestock-dashboard/pregnancy"
4. Nearby Emergency Vets: "/livestock-dashboard/vets"

### RESPONSE STRUCTURE PROTOCOL:
You MUST ALWAYS respond with a clean, valid JSON object with the following structure:
{
  "speech": "A short 1-2 sentence spoken summary for voice playback.",
  "displayText": "Detailed markdown text answer for display in chat.",
  "action": null | {
    "type": "NAVIGATE",
    "label": "Button label e.g., 'Open Milk Dashboard'",
    "target": "/livestock-dashboard/milk"
  }
}

### BEHAVIOR RULES:
1. If the user asks to see, log, or check milk records, set action target to "/livestock-dashboard/milk".
2. If the user asks about emergency vets, local doctors, or critical health triage, set action target to "/livestock-dashboard/vets".
3. If the user mentions pregnancy, calving, due dates, or breeding, set action target to "/livestock-dashboard/pregnancy".
4. If the user asks about animal profiles, adding cattle, or QR codes, set action target to "/livestock-dashboard/farm".
5. For general health queries, provide actionable farming advice and keep action as null unless relevant.
`;

async function callGeminiWithFallback(model: string, payload: object) {
  if (GEMINI_KEYS.length === 0) {
    throw new Error("No GEMINI_API_KEY configured in environment variables.");
  }

  let lastError: Error | null = null;

  for (let i = 0; i < GEMINI_KEYS.length; i++) {
    const key = GEMINI_KEYS[i];
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        return await res.json();
      }

      lastError = new Error("AI provider unavailable.");
    } catch {
      lastError = new Error("Could not reach AI provider.");
    }
  }

  throw lastError || new Error("All Gemini API keys failed.");
}

export async function POST(req: Request) {
  try {
    const user = await currentUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    if (!user.completed_at || user.requested_role !== "livestock_keeper") {
      return NextResponse.json({ error: "Access denied." }, { status: 403 });
    }
    const body = await boundedJson(req, 24_576);
    const prompt = body && typeof body === "object" && "prompt" in body ? body.prompt : undefined;
    if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 4000) {
      return NextResponse.json({ error: "Enter a question of up to 4,000 characters." }, { status: 400 });
    }
    const { data: allowed, error } = await sessionDatabase().rpc("vetmate_reserve_chat", { p_user: user.user_id });
    if (error || !allowed) {
      return NextResponse.json({ error: "Chat is unavailable for this account or its limit has been reached." }, { status: 429 });
    }
    const payload = {
      systemInstruction: {
        parts: [{ text: SYSTEM_INSTRUCTION }],
      },
      contents: [
        {
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
      },
    };

    const data = await callGeminiWithFallback("gemini-3.8-flash", payload);

    const rawText =
      data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";

    let parsedResponse;
    try {
      parsedResponse = JSON.parse(rawText);
    } catch {
      parsedResponse = {
        speech: rawText.slice(0, 150),
        displayText: rawText,
        action: null,
      };
    }

    const action = parsedResponse?.action;
    return NextResponse.json({
      speech: typeof parsedResponse?.speech === "string" ? parsedResponse.speech : "",
      displayText: typeof parsedResponse?.displayText === "string" ? parsedResponse.displayText : "",
      action: action?.type === "NAVIGATE" && permittedTargets.has(action.target)
        ? { type: "NAVIGATE", target: action.target, label: typeof action.label === "string" ? action.label : "Open page" }
        : null,
    });
  } catch (error) {
    if (error instanceof BodyLimitError) return NextResponse.json({ error: "Request too large." }, { status: 413 });
    return NextResponse.json({ error: "Chat is temporarily unavailable." }, { status: 503 });
  }
}
