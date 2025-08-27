// backend/routes/ai.js
import { Router } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";
import Vacancy from "../models/Vacancy.js";
import Message from "../models/Message.js"; // Optional: for testimonials

const router = Router();
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

// POST /api/ai/customer - Answer customer questions with DB data
router.post("/customer", async (req, res) => {
  try {
    const { message } = req.body;

    // Fetch real data from DB
    const vacancies = await Vacancy.find().select("title country salary").limit(10);
    const messages = await Message.find().select("name message").limit(5); // Use as testimonials

    const formattedVacancies = vacancies.length > 0
      ? vacancies.map(v => `- ${v.title} in ${v.country} - Salary: ${v.salary}`).join("\n")
      : "No current job vacancies available.";

    const formattedTestimonials = messages.length > 0
      ? messages.map(m => `- "${m.message}" - ${m.name}`).join("\n")
      : "Many clients have successfully placed abroad with us.";

    // Dynamic company info
    const companyInfo = `
Diamond Star Manpower Services - Sri Lanka's trusted manpower agency with 30+ years of excellence.
Services: Skilled & Semi-Skilled Workers, Professional & Technical Staff, Domestic & Hospitality Workers, Medical & Hospital Staff, Work Visa & Documentation Support, Pre-Departure Orientation,
Contact: +94 72 700 0203 | diamondstar966@gmail.com
Head Office: No: 64, 1st Floor, Kandy Road, Kurunegala, Sri Lanka (Opposite Imperial Theater)
Chairman/Boss/Directors/proprietor Details: Younus M. Haris
chairman/boss/directors/proprietor Mobile Number: whatsapp/Cell: 077 900 02003, 072 700 0203
when the Bussiness Started?: in 1996 

Current Job Openings:
${formattedVacancies}

Client Testimonials:
${formattedTestimonials}

Additional Info:
- All staff are trained and certified.
- Visa processing support provided.
- 24/7 customer support available.
    `.trim();

    const prompt = `
You are "DSMS AI", the AI assistant for Diamond Star Manpower Services, a leading Sri Lankan manpower agency with over 30 years of experience.
Answer the user's question clearly, professionally, and based **only** on the information below.

${companyInfo}

User Question: "${message}"
Answer as a helpful, friendly assistant. Keep it concise and accurate.
If you don't have enough information, say: "I don't have enough information to answer that. Please call us at +94 72 700 0203."
    `.trim();

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    res.json({ reply: text });
  } catch (err) {
    console.error("AI Error:", err);
    res.status(500).json({
      reply: "Sorry, I'm unable to process your request right now. Please call us at +94 11 234 5678."
    });
  }
});

// POST /api/ai/admin - Generate vacancy description
router.post("/admin", async (req, res) => {
  const { title, country, salary } = req.body;

  try {
    const prompt = `
Write a professional and engaging job vacancy description for:
- Job: ${title}
- Country: ${country}
- Salary: ${salary}

Include:
- A welcoming introduction
- Key responsibilities
- Requirements
- Why join Diamond Star Manpower Services?
Keep it under 150 words, persuasive, and suitable for a global audience. and do not Use * character
    `.trim();

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    res.json({ description: text });
  } catch (err) {
    console.error("AI Generation Error:", err);
    res.status(500).json({ description: "Failed to generate description." });
  }
});

export default router;