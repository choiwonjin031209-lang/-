import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Initialize Gemini Client safely
const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({
  apiKey: apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

app.use(express.json());

// Path to book data
const booksPath = path.join(process.cwd(), "src", "data", "books.json");

// Helper to load books
function loadBooks() {
  try {
    if (fs.existsSync(booksPath)) {
      const fileContent = fs.readFileSync(booksPath, "utf-8");
      return JSON.parse(fileContent);
    }
  } catch (error) {
    console.error("Error reading books data:", error);
  }
  return [];
}

// 1. API: Get all books and dashboard statistics
app.get("/api/books", (req, res) => {
  const books = loadBooks();
  res.json(books);
});

// 2. API: RAG recommendation chatbot
app.post("/api/chat", async (req, res) => {
  try {
    const { message, history } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const books = loadBooks();
    
    // Keyword extraction & scoring for RAG
    const query = message.toLowerCase();
    const keywords = query.split(/\s+/).filter((k: string) => k.length > 1);

    // Dynamic mapping of categories/interests
    const synonyms: { [key: string]: string[] } = {
      "ai": ["ai", "인공지능", "인공 지능", "에이전트", "클로드", "제미나이", "챗gpt", "gpt", "노트북lm", "llm", "프롬프트"],
      "coding": ["코딩", "프로그래밍", "개발", "자습서", "혼자 공부", "바이브", "파이썬", "자바", "c언어", "c++", "리액트", "웹", "앱"],
      "education": ["교사", "수업", "학교", "학생", "에듀테크", "학급", "교육과정", "생활기록부", "평가", "서론술형"],
      "marketing": ["마케팅", "수익", "수익화", "돈", "창업", "부업", "유튜브", "릴스", "쇼츠", "스마트스토어", "블로그", "스레드", "인스타그램"],
      "excel": ["엑셀", "함수", "오피스", "스프레드시트", "업무 자동화", "보고서"],
      "design": ["디자인", "피그마", "캔바", "일러스트", "포토샵", "영상", "편집", "캡컷", "브루", "드로잉", "프로크리에이트"]
    };

    // Score books based on title, subtitle, author, publisher match
    const scoredBooks = books.map((book: any) => {
      let score = 0;
      const title = (book.title || "").toLowerCase();
      const subtitle = (book.subtitle || "").toLowerCase();
      const author = (book.author || "").toLowerCase();
      const publisher = (book.publisher || "").toLowerCase();

      // Direct keyword matches
      for (const kw of keywords) {
        if (title.includes(kw)) score += 10;
        if (subtitle.includes(kw)) score += 5;
        if (author.includes(kw)) score += 3;
        if (publisher.includes(kw)) score += 2;
      }

      // Synonym/Category matches
      for (const [category, words] of Object.entries(synonyms)) {
        // If query mentions the category or any synonym word
        const matchesCategory = query.includes(category) || words.some(w => query.includes(w));
        if (matchesCategory) {
          // Check if book matches this category's terms
          const bookMatches = words.some(w => title.includes(w) || subtitle.includes(w));
          if (bookMatches) {
            score += 8;
          }
        }
      }

      // Small ranking bonus for high SalesIndex / Rating to recommend popular books
      if (score > 0) {
        score += (book.salesIndex || 0) / 100000;
        score += (book.rating || 0) / 10;
      }

      return { book, score };
    });

    // Retrieve Top 4 relevant books
    let matched = scoredBooks
      .filter((item: any) => item.score > 0)
      .sort((a: any, b: any) => b.score - a.score)
      .map((item: any) => item.book)
      .slice(0, 4);

    // If no specific books matched, fallback to general highly rated & top rank books
    if (matched.length === 0) {
      matched = books
        .sort((a: any, b: any) => b.salesIndex - a.salesIndex)
        .slice(0, 4);
    }

    // Build RAG Context
    const context = matched.map((b: any, index: number) => {
      return `[도서 ${index + 1}]
제목: ${b.title}
부제목: ${b.subtitle || "없음"}
저자: ${b.author}
출판사: ${b.publisher}
출판일: ${b.publishDate}
가격: ${b.price.toLocaleString()}원 (원가 ${b.originalPrice.toLocaleString()}원)
평점: ${b.rating}점 / 리뷰수: ${b.reviewCount}개
판매지수: ${b.salesIndex}
YES24 링크: ${b.link}`;
    }).join("\n\n");

    const prompt = `사용자의 질문: "${message}"

추천 검색 컨텍스트 (실제 YES24 도서 데이터):
${context}

답변 가이드라인:
1. 당신은 YES24의 전문 IT 도서 큐레이터 챗봇 '북이(Booky)'입니다.
2. 위 제공된 도서 데이터의 세부사항(제목, 평점, 출판사, 추천 포인트 등)을 정확히 인용해 질문에 답하고 도서를 추천해 주세요.
3. 제공되지 않은 엉뚱한 가상의 책을 만들어 추천하지 마세요.
4. 사용자에게 왜 이 책들이 질문과 연관되어 있고 왜 읽기 좋은지 정감가고 프로페셔널하게 한국어로 설명해 주세요.
5. 마크다운 포맷팅을 사용해 가독성 있게 작성해 주세요.`;

    // Chat history support
    const chatHistory = history ? history.map((h: any) => ({
      role: h.role === "user" ? "user" : "model",
      parts: [{ text: h.content }]
    })) : [];

    // System instruction config
    const systemInstruction = `당신은 YES24 인기 IT/AI 도서 전문 큐레이터 챗봇 '북이(Booky)'입니다. 
항상 공손하고 상냥하며 지적인 톤으로 답변을 제공합니다. 
추천 컨텍스트에 있는 책 정보(제목, 저자, 출판사, 가격, 평점)를 활용해 가장 잘 맞는 책을 명쾌하게 추천해주세요.`;

    let responseText = "";
    if (apiKey) {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [
          ...chatHistory,
          { role: "user", parts: [{ text: prompt }] }
        ],
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.7,
        }
      });
      responseText = response.text || "죄송합니다. 추천 답변을 생성하지 못했습니다.";
    } else {
      responseText = `⚠️ **Gemini API Key가 구성되지 않았습니다.**
서버가 로컬 모드로 작동 중입니다. 검색 결과에 연관된 추천 도서를 아래 리스트에서 확인해 보세요!
(Settings > Secrets 메뉴에서 GEMINI_API_KEY를 설정하시면 멋진 AI 추천 가이드가 활성화됩니다.)

**🔍 연관 추천 도서 요약:**
${matched.map((b: any) => `- **${b.title}** (${b.publisher}, 평점 ${b.rating}점)`).join("\n")}`;
    }

    res.json({
      answer: responseText,
      recommendedBooks: matched
    });

  } catch (error: any) {
    console.error("Error in chat api:", error);
    res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// Vite & Static file configurations
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
