import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";

export const maxDuration = 60; // Allow Vercel function to run up to 60 seconds (useful for processing large PDFs)

export async function POST(req: NextRequest) {
  try {
    // 1. Parse request body
    const body = await req.json();
    const { pdfUrl } = body;

    if (!pdfUrl) {
      return NextResponse.json(
        { error: "Please provide a valid PDF URL." },
        { status: 400 }
      );
    }

    // Basic URL validation
    try {
      new URL(pdfUrl);
    } catch {
      return NextResponse.json(
        { error: "The provided URL is invalid. Please double-check and try again." },
        { status: 400 }
      );
    }

    // 2. Check API Key configuration
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error("GEMINI_API_KEY environment variable is not defined.");
      return NextResponse.json(
        { error: "Gemini API key is not configured on the server. Please set the GEMINI_API_KEY environment variable." },
        { status: 500 }
      );
    }

    // 3. Fetch PDF from the URL
    console.log(`Server-side fetching PDF from: ${pdfUrl}`);
    let response;
    try {
      response = await fetch(pdfUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
        },
      });
    } catch (fetchError: any) {
      console.error("Fetch error:", fetchError);
      return NextResponse.json(
        { error: `Unable to connect to the provided URL. Please verify the link is accessible. (Details: ${fetchError.message || "Network Error"})` },
        { status: 400 }
      );
    }

    if (!response.ok) {
      return NextResponse.json(
        { error: `Failed to download the PDF. Host returned status code: ${response.status} ${response.statusText}` },
        { status: 400 }
      );
    }

    // 4. Validate Content-Type (optional, but warns user if they provide a webpage)
    const contentType = response.headers.get("content-type") || "";
    if (contentType && !contentType.toLowerCase().includes("pdf") && !pdfUrl.toLowerCase().endsWith(".pdf")) {
      console.warn(`Content-Type is not PDF: ${contentType}`);
      // We don't block immediately in case the Content-Type header is misconfigured, but we'll try parsing anyway.
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Validate size (limit to 15MB to prevent memory issues and stay within Gemini limits)
    const sizeInMB = buffer.length / (1024 * 1024);
    if (sizeInMB > 15) {
      return NextResponse.json(
        { error: `The PDF file is too large (${sizeInMB.toFixed(1)}MB). Please analyze files smaller than 15MB.` },
        { status: 400 }
      );
    }

    if (buffer.length === 0) {
      return NextResponse.json(
        { error: "The downloaded PDF is empty. Please check the URL." },
        { status: 400 }
      );
    }

    // 5. Initialize Gemini API and process PDF
    console.log(`Successfully downloaded PDF (${(buffer.length / 1024).toFixed(1)} KB). Sending to Gemini API...`);
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    // Define JSON schema for Gemini output to ensure structured output
    const analysisSchema: any = {
      type: SchemaType.OBJECT,
      properties: {
        documentType: {
          type: SchemaType.STRING,
          description: "A short classification of the document type (e.g. Research Paper, Invoice, User Manual, slide deck, Report, Article, etc.)",
        },
        title: {
          type: SchemaType.STRING,
          description: "The official title of the document. If not clearly stated, generate a representative title.",
        },
        authors: {
          type: SchemaType.STRING,
          description: "The authors or publishing organization. Use 'et al.' for multiple authors or list the primary author(s).",
        },
        summary: {
          type: SchemaType.STRING,
          description: "A high-quality 2 to 3 sentence summary of the document content.",
        },
        keyTakeaway: {
          type: SchemaType.STRING,
          description: "The single most important takeaway or point from this document.",
        },
      },
      required: ["documentType", "title", "authors", "summary", "keyTakeaway"],
    };

    const prompt = `Analyze the attached PDF file and extract the structured information. Ensure the analysis is accurate, professional, and captures the core substance of the document.`;

    const result = await model.generateContent({
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                data: buffer.toString("base64"),
                mimeType: "application/pdf",
              },
            },
            {
              text: prompt,
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: analysisSchema,
      },
    });

    const responseText = result.response.text();
    if (!responseText) {
      throw new Error("Empty response received from the AI model.");
    }

    // 6. Parse and return structured response
    console.log("Analysis successfully generated by Gemini!");
    const analysisData = JSON.parse(responseText);

    return NextResponse.json(analysisData);

  } catch (error: any) {
    console.error("Error in PDF analysis route:", error);
    
    // Provide explicit error description if it's API Key related
    if (error.message && error.message.includes("API key not valid")) {
      return NextResponse.json(
        { error: "The configured Gemini API key is invalid. Please verify your API key." },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { error: `Server failed to analyze the PDF. (Error: ${error.message || "Unknown error"})` },
      { status: 500 }
    );
  }
}
