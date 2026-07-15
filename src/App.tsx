import { useState, useEffect, useMemo, useRef } from "react";
import {
  BookOpen,
  Search,
  MessageSquare,
  BarChart3,
  ArrowUpDown,
  Check,
  ExternalLink,
  TrendingUp,
  Star,
  Award,
  DollarSign,
  X,
  ChevronRight,
  BookMarked,
  Sparkles,
  Send,
  Loader2,
  RefreshCw,
  ThumbsUp,
  SlidersHorizontal,
  BookmarkCheck
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from "recharts";
import { motion, AnimatePresence } from "motion/react";
import { Book, ChatMessage, DashboardStats } from "./types";

export default function App() {
  // Navigation & UI States
  const [activeTab, setActiveTab] = useState<"dashboard" | "catalog" | "chatbot">("dashboard");
  const [books, setBooks] = useState<Book[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);

  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedPublisher, setSelectedPublisher] = useState<string>("All");
  const [priceRange, setPriceRange] = useState<number>(60000); // Max Price Limit
  const [minRating, setMinRating] = useState<number>(0);
  const [sortBy, setSortBy] = useState<keyof Book | "discount">("salesIndex");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [showFilters, setShowFilters] = useState<boolean>(false);

  // Chatbot States
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: `반갑습니당! 📚 저는 YES24 최신 인기 IT 도서 정보(120권)를 바삭하게 꿰고 있는 AI 전문 북 큐레이터 **'북이(Booky)'**예요! 

궁금한 IT 기술 주제, 배우고 싶은 프로그래밍 언어, 혹은 실무 자동화나 코딩 학습 관련 책이 필요하시다면 무엇이든 물어보세요! 제가 RAG 엔진을 활용해 질문에 딱 맞는 최적의 도서를 정확하게 추천해 드릴게요. 

아래 추천 질문 칩들을 누르거나, 원하시는 고민을 직접 입력해 보세요! 👇`,
      timestamp: new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }),
    }
  ]);
  const [userInput, setUserInput] = useState<string>("");
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Load books database on mount
  useEffect(() => {
    fetch("/api/books")
      .then((res) => res.json())
      .then((data: Book[]) => {
        setBooks(data);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error("Error loading books:", err);
        setIsLoading(false);
      });
  }, []);

  // Scroll to bottom of chat
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, isChatLoading]);

  // Comprehensive unique publishers list
  const publishers = useMemo(() => {
    const pubSet = new Set<string>();
    books.forEach((b) => {
      if (b.publisher) pubSet.add(b.publisher);
    });
    return ["All", ...Array.from(pubSet).sort()];
  }, [books]);

  // Statistics calculation for Dashboard
  const stats = useMemo<DashboardStats>(() => {
    if (books.length === 0) {
      return { totalBooks: 0, avgRating: 0, avgPrice: 0, avgDiscount: 0, totalSalesIndex: 0 };
    }
    const total = books.length;
    let sumRating = 0;
    let sumPrice = 0;
    let sumDiscount = 0;
    let sumSalesIndex = 0;

    books.forEach((b) => {
      sumRating += b.rating || 0;
      sumPrice += b.price || 0;
      sumSalesIndex += b.salesIndex || 0;
      // Calculate discount rate if original price > 0
      const discount = b.originalPrice > 0 ? Math.round(((b.originalPrice - b.price) / b.originalPrice) * 100) : 0;
      sumDiscount += discount;
    });

    return {
      totalBooks: total,
      avgRating: parseFloat((sumRating / total).toFixed(2)),
      avgPrice: Math.round(sumPrice / total),
      avgDiscount: Math.round(sumDiscount / total),
      totalSalesIndex: sumSalesIndex
    };
  }, [books]);

  // Recharts: Publisher Market Share (Pie Chart data)
  const publisherChartData = useMemo(() => {
    const counts: { [key: string]: number } = {};
    books.forEach((b) => {
      counts[b.publisher] = (counts[b.publisher] || 0) + 1;
    });

    const list = Object.entries(counts).map(([name, value]) => ({ name, value }));
    list.sort((a, b) => b.value - a.value);

    // Keep top 5, group rest into "기타"
    if (list.length > 5) {
      const top5 = list.slice(0, 5);
      const othersVal = list.slice(5).reduce((acc, curr) => acc + curr.value, 0);
      return [...top5, { name: "기타 출판사", value: othersVal }];
    }
    return list;
  }, [books]);

  // Recharts: Rating distribution (Bar Chart data)
  const ratingChartData = useMemo(() => {
    let under9 = 0;
    let range9_5 = 0; // 9.0 ~ 9.5
    let range9_8 = 0; // 9.6 ~ 9.8
    let range10 = 0;  // 9.9 ~ 10.0

    books.forEach((b) => {
      const r = b.rating;
      if (r < 9.0) under9++;
      else if (r <= 9.5) range9_5++;
      else if (r <= 9.8) range9_8++;
      else range10++;
    });

    return [
      { range: "9.0 미만", "도서 수": under9 },
      { range: "9.0 ~ 9.5", "도서 수": range9_5 },
      { range: "9.6 ~ 9.8", "도서 수": range9_8 },
      { range: "9.9 ~ 10.0", "도서 수": range10 }
    ];
  }, [books]);

  // Recharts: Price range distribution (Bar Chart data)
  const priceChartData = useMemo(() => {
    let under15k = 0;
    let range20k = 0; // 15k ~ 20k
    let range25k = 0; // 20k ~ 25k
    let range30k = 0; // 25k ~ 30k
    let over30k = 0;  // 30k+

    books.forEach((b) => {
      const p = b.price;
      if (p < 15000) under15k++;
      else if (p <= 20000) range20k++;
      else if (p <= 25000) range25k++;
      else if (p <= 30000) range30k++;
      else over30k++;
    });

    return [
      { range: "1.5만원 미만", "도서 수": under15k },
      { range: "1.5만 ~ 2만원", "도서 수": range20k },
      { range: "2만 ~ 2.5만원", "도서 수": range25k },
      { range: "2.5만 ~ 3만원", "도서 수": range30k },
      { range: "3만원 초과", "도서 수": over30k }
    ];
  }, [books]);

  // Recharts: Sales Index top list (Horizontal Bar Chart data)
  const salesTopData = useMemo(() => {
    return [...books]
      .sort((a, b) => b.salesIndex - a.salesIndex)
      .slice(0, 7)
      .map((b) => ({
        name: b.title.length > 15 ? b.title.slice(0, 15) + "..." : b.title,
        "판매지수": b.salesIndex,
        fullTitle: b.title
      }));
  }, [books]);

  // Catalog Filters & Search logic
  const filteredBooks = useMemo(() => {
    return books
      .filter((b) => {
        const matchesSearch =
          b.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          b.subtitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
          b.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
          b.publisher.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesPublisher = selectedPublisher === "All" || b.publisher === selectedPublisher;
        const matchesPrice = b.price <= priceRange;
        const matchesRating = b.rating >= minRating;

        return matchesSearch && matchesPublisher && matchesPrice && matchesRating;
      })
      .sort((a, b) => {
        let valA: any = a[sortBy as keyof Book];
        let valB: any = b[sortBy as keyof Book];

        if (sortBy === "discount") {
          valA = a.originalPrice > 0 ? (a.originalPrice - a.price) / a.originalPrice : 0;
          valB = b.originalPrice > 0 ? (b.originalPrice - b.price) / b.originalPrice : 0;
        }

        if (typeof valA === "string") {
          return sortOrder === "asc" ? valA.localeCompare(valB) : valB.localeCompare(valA);
        } else {
          return sortOrder === "asc" ? (valA || 0) - (valB || 0) : (valB || 0) - (valA || 0);
        }
      });
  }, [books, searchQuery, selectedPublisher, priceRange, minRating, sortBy, sortOrder]);

  // Recommended prompt triggers for chatbot
  const quickQuestions = [
    { text: "에듀테크 & 수업 활용 AI 교사용 책 추천", query: "교사용 에듀테크나 인공지능 수업 활용에 도움되는 책 추천해줘" },
    { text: "초보용 파이썬 & 코딩 자습서", query: "프로그래밍 초보자가 혼자 공부하기 좋은 파이썬이나 C언어 자습서 추천해줘" },
    { text: "클로드 코드 & 바이브 코딩 실무", query: "클로드 코드(Claude Code)나 안티그래비티 바이브 코딩 관련 개발 실전 도서는 어떤 게 있니?" },
    { text: "직장인 엑셀 & 기획서 업무 자동화", query: "일 잘하는 직장인을 위한 엑셀 자동화, 기획서 작성 실전 프롬프트 책 알려줘" }
  ];

  // Send message to chatbot endpoint
  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isChatLoading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }),
    };

    setChatMessages((prev) => [...prev, userMsg]);
    setUserInput("");
    setIsChatLoading(true);

    // Build compact history for server-side RAG context
    const historyPayload = chatMessages
      .filter((m) => m.id !== "welcome")
      .slice(-6)
      .map((m) => ({
        role: m.role,
        content: m.content
      }));

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history: historyPayload }),
      });

      if (!response.ok) throw new Error("추천 응답 생성 실패");

      const data = await response.json();

      const assistantMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: data.answer,
        recommendedBooks: data.recommendedBooks,
        timestamp: new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }),
      };

      setChatMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      console.error(err);
      const errorMsg: ChatMessage = {
        id: "error-" + Date.now(),
        role: "assistant",
        content: "⚠️ 서버와의 대화 과정에서 일시적인 에러가 발생했습니다. 잠시 후 다시 시도해 주세요.",
        timestamp: new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }),
      };
      setChatMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const COLORS = ["#C7A17A", "#10B981", "#E5C29F", "#A07E5C", "#856445", "#34D399", "#4B5563"];

  return (
    <div className="min-h-screen bg-[#090909] text-gray-100 font-sans flex flex-col antialiased">
      {/* Premium Elegant Header */}
      <header className="bg-[#0F0F0F] border-b border-white/10 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-[#C7A17A] text-black p-2 rounded-xl flex items-center justify-center shadow-md shadow-amber-950/30">
              <BookMarked className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-[#C7A17A] flex items-center gap-1.5">
                Lumina <span className="text-xs bg-[#C7A17A]/10 text-[#C7A17A] font-medium px-2 py-0.5 rounded-full border border-[#C7A17A]/20">RAG 대시보드</span>
              </h1>
              <p className="text-xs text-gray-400 hidden sm:block">YES24 인기 IT/AI 도서 실시간 트렌드 분석 & 맞춤형 RAG 추천 에이전트</p>
            </div>
          </div>

          {/* Elegant Navigation Tabs */}
          <div className="flex bg-white/5 p-1.5 rounded-xl border border-white/10">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === "dashboard"
                  ? "bg-[#C7A17A] text-black shadow-sm font-semibold"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span className="hidden sm:inline">종합 대시보드</span>
            </button>
            <button
              onClick={() => setActiveTab("catalog")}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === "catalog"
                  ? "bg-[#C7A17A] text-black shadow-sm font-semibold"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span className="hidden sm:inline">도서 카탈로그</span>
            </button>
            <button
              onClick={() => setActiveTab("chatbot")}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === "chatbot"
                  ? "bg-[#C7A17A] text-black shadow-sm font-semibold border border-[#C7A17A]/20"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
              <span>AI 추천 챗봇</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="flex-1 max-w-7xl mx-auto w-full p-4 sm:p-6 lg:p-8 flex flex-col">
        {isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 space-y-4">
            <Loader2 className="w-10 h-10 text-[#C7A17A] animate-spin" />
            <p className="text-gray-400 font-medium">인기 도서 데이터베이스를 로드하고 있습니다...</p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {/* TAB 1: INTEGRATED ANALYTICS DASHBOARD */}
            {activeTab === "dashboard" && (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.3 }}
                className="space-y-6"
              >
                {/* KPI Metrics Dashboard Row */}
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                  <div className="bg-[#141414] p-5 rounded-2xl border border-white/5 shadow-xs flex flex-col justify-between">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">전체 도서 수</span>
                    <div className="flex items-baseline space-x-1.5 mt-2">
                      <span className="text-3xl font-extrabold text-white font-mono">{stats.totalBooks}</span>
                      <span className="text-sm font-medium text-gray-500">권</span>
                    </div>
                    <span className="text-[10px] text-emerald-400 font-medium mt-1 flex items-center gap-0.5">
                      <BookmarkCheck className="w-3.5 h-3.5" /> YES24 실시간 실물 데이터
                    </span>
                  </div>

                  <div className="bg-[#141414] p-5 rounded-2xl border border-white/5 shadow-xs flex flex-col justify-between">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">평균 도서 평점</span>
                    <div className="flex items-baseline space-x-1.5 mt-2">
                      <span className="text-3xl font-extrabold text-[#C7A17A] font-mono">{stats.avgRating}</span>
                      <span className="text-sm font-medium text-gray-500">/ 10</span>
                    </div>
                    <span className="text-[10px] text-gray-400 font-medium mt-1 flex items-center gap-1">
                      <Star className="w-3 h-3 text-[#C7A17A] fill-[#C7A17A]" /> 독자 평균 만족도 매우 높음
                    </span>
                  </div>

                  <div className="bg-[#141414] p-5 rounded-2xl border border-white/5 shadow-xs flex flex-col justify-between">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">평균 판매 가격</span>
                    <div className="flex items-baseline space-x-1.5 mt-2">
                      <span className="text-3xl font-extrabold text-white font-mono">{stats.avgPrice.toLocaleString()}</span>
                      <span className="text-sm font-medium text-gray-500">원</span>
                    </div>
                    <span className="text-[10px] text-gray-400 font-medium mt-1">인기 도서 정가 대비 10% 혜택가</span>
                  </div>

                  <div className="bg-[#141414] p-5 rounded-2xl border border-white/5 shadow-xs flex flex-col justify-between">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">평균 할인율</span>
                    <div className="flex items-baseline space-x-1.5 mt-2">
                      <span className="text-3xl font-extrabold text-emerald-400 font-mono">{stats.avgDiscount}</span>
                      <span className="text-sm font-medium text-gray-500">%</span>
                    </div>
                    <span className="text-[10px] text-emerald-400 font-medium mt-1">대부분 10% 고정 할인 적용</span>
                  </div>

                  <div className="bg-[#141414] p-5 rounded-2xl border border-white/5 shadow-xs col-span-2 lg:col-span-1 flex flex-col justify-between">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">총 판매 지수합</span>
                    <div className="flex items-baseline space-x-1.5 mt-2">
                      <span className="text-2xl font-black text-white font-mono">{(stats.totalSalesIndex / 10000).toFixed(1)}만</span>
                    </div>
                    <span className="text-[10px] text-[#C7A17A] font-medium mt-1 flex items-center gap-0.5">
                      <TrendingUp className="w-3.5 h-3.5" /> 대형 개발자 도서 트렌드 반영
                    </span>
                  </div>
                </div>

                {/* Interactive Data Visualization Bento Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Chart 1: Sales Index Leaderboard (Horizontal Bar Chart) */}
                  <div className="bg-[#141414] p-6 rounded-2xl border border-white/5 shadow-xs lg:col-span-2 flex flex-col">
                    <div className="mb-4">
                      <h3 className="text-base font-bold text-white flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-[#C7A17A]" /> 판매지수 최고의 IT 인기 도서 Top 7
                      </h3>
                      <p className="text-xs text-gray-400">YES24 전체 IT 실구매 및 독자 독점 선호지수 기준</p>
                    </div>
                    <div className="h-80 flex-1">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={salesTopData}
                          layout="vertical"
                          margin={{ top: 10, right: 30, left: 10, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#262626" />
                          <XAxis type="number" stroke="#737373" fontSize={11} />
                          <YAxis dataKey="name" type="category" stroke="#737373" fontSize={10} width={110} />
                          <Tooltip
                            contentStyle={{ backgroundColor: "#111111", borderRadius: "12px", border: "1px solid rgba(255, 255, 255, 0.1)" }}
                            labelStyle={{ color: "#F1F5F9", fontWeight: "bold" }}
                            itemStyle={{ color: "#C7A17A" }}
                            formatter={(value) => [`${value.toLocaleString()} Point`, "판매지수"]}
                          />
                          <Bar dataKey="판매지수" fill="#C7A17A" radius={[0, 6, 6, 0]} barSize={20}>
                            {salesTopData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Chart 2: Publisher share */}
                  <div className="bg-[#141414] p-6 rounded-2xl border border-white/5 shadow-xs flex flex-col">
                    <div className="mb-4">
                      <h3 className="text-base font-bold text-white flex items-center gap-2">
                        <Award className="w-5 h-5 text-[#C7A17A]" /> 주요 출판사 점유율 분포
                      </h3>
                      <p className="text-xs text-gray-400">상위 인기 도서를 다수 출간한 대표 IT 브랜드</p>
                    </div>
                    <div className="h-80 flex-1 flex flex-col justify-between">
                      <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={publisherChartData}
                              cx="50%"
                              cy="50%"
                              innerRadius={60}
                              outerRadius={80}
                              paddingAngle={4}
                              dataKey="value"
                            >
                              {publisherChartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip
                              contentStyle={{ backgroundColor: "#111111", borderRadius: "12px", border: "1px solid rgba(255, 255, 255, 0.1)" }}
                              itemStyle={{ color: "#F1F5F9" }}
                              formatter={(value) => [`${value}권`, "출간 수"]}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>

                      {/* Customized Legend */}
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {publisherChartData.map((entry, index) => (
                          <div key={entry.name} className="flex items-center space-x-1.5">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: COLORS[index % COLORS.length] }}
                            />
                            <span className="text-gray-300 truncate">{entry.name} ({entry.value}권)</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Chart 3: Rating distributions */}
                  <div className="bg-[#141414] p-6 rounded-2xl border border-white/5 shadow-xs flex flex-col">
                    <div className="mb-4">
                      <h3 className="text-base font-bold text-white flex items-center gap-2">
                        <Star className="w-5 h-5 text-amber-500 fill-amber-500" /> 도서 평점 만족도 분포
                      </h3>
                      <p className="text-xs text-gray-400">10점 만점 독자 평가 통계 현황</p>
                    </div>
                    <div className="h-64 flex-1">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={ratingChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#262626" />
                          <XAxis dataKey="range" stroke="#737373" fontSize={10} />
                          <YAxis stroke="#737373" fontSize={11} allowDecimals={false} />
                          <Tooltip
                            contentStyle={{ backgroundColor: "#111111", borderRadius: "12px", border: "1px solid rgba(255, 255, 255, 0.1)" }}
                            itemStyle={{ color: "#F1F5F9" }}
                          />
                          <Bar dataKey="도서 수" fill="#10B981" radius={[6, 6, 0, 0]} barSize={35} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Chart 4: Price distribution */}
                  <div className="bg-[#141414] p-6 rounded-2xl border border-white/5 shadow-xs lg:col-span-2 flex flex-col">
                    <div className="mb-4">
                      <h3 className="text-base font-bold text-white flex items-center gap-2">
                        <DollarSign className="w-5 h-5 text-[#C7A17A]" /> 가격대별 실물 도서 분포
                      </h3>
                      <p className="text-xs text-gray-400">할인 혜택가가 가장 집중된 최적 가격대 분석</p>
                    </div>
                    <div className="h-64 flex-1">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={priceChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                          <defs>
                            <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#C7A17A" stopOpacity={0.4} />
                              <stop offset="95%" stopColor="#C7A17A" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#262626" />
                          <XAxis dataKey="range" stroke="#737373" fontSize={10} />
                          <YAxis stroke="#737373" fontSize={11} allowDecimals={false} />
                          <Tooltip
                            contentStyle={{ backgroundColor: "#111111", borderRadius: "12px", border: "1px solid rgba(255, 255, 255, 0.1)" }}
                            itemStyle={{ color: "#F1F5F9" }}
                          />
                          <Area type="monotone" dataKey="도서 수" stroke="#C7A17A" fillOpacity={1} fill="url(#colorPrice)" strokeWidth={2} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Call-to-action to chatbot card */}
                <div className="bg-gradient-to-r from-[#1E1915] to-[#120F0D] rounded-3xl p-6 sm:p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl border border-[#C7A17A]/20">
                  <div className="space-y-2 text-center md:text-left">
                    <div className="inline-flex items-center space-x-1.5 bg-[#C7A17A]/10 px-3 py-1 rounded-full text-xs font-semibold border border-[#C7A17A]/20 text-[#C7A17A]">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>대시보드를 뛰어넘는 AI 북 에이전트 서비스</span>
                    </div>
                    <h2 className="text-2xl font-bold tracking-tight text-[#C7A17A]">당신의 고민에 딱 맞춘 AI RAG 도서 추천</h2>
                    <p className="text-gray-300 text-sm max-w-xl">
                      "에듀테크 수업 자료를 만들고 싶은데 어떤 책이 좋지?", "파이썬 코딩을 혼자서 배우고 싶어!" 고민하지 마시고 RAG AI 챗봇에게 물어보세요!
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab("chatbot")}
                    className="bg-[#C7A17A] text-black hover:bg-[#D4B390] px-6 py-3.5 rounded-xl font-bold text-sm tracking-tight shadow-md hover:scale-102 active:scale-98 transition-all shrink-0 flex items-center space-x-2"
                  >
                    <span>추천 챗봇 '북이'와 대화하기</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* TAB 2: BOOKS CATALOG & EXPANDED SEARCH */}
            {activeTab === "catalog" && (
              <motion.div
                key="catalog"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.3 }}
                className="space-y-6"
              >
                {/* Advanced Search Filter Rail */}
                <div className="bg-[#141414] p-5 rounded-2xl border border-white/5 shadow-xs space-y-4">
                  <div className="flex flex-col md:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search className="absolute left-3.5 top-3.5 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        placeholder="도서 제목, 부제목, 저자, 출판사 키워드를 입력해 주세요..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-[#0D0D0D] border border-white/10 rounded-xl text-sm focus:outline-hidden focus:border-[#C7A17A]/50 focus:bg-[#090909] transition-all text-gray-100 placeholder-gray-500"
                      />
                      {searchQuery && (
                        <button
                          onClick={() => setSearchQuery("")}
                          className="absolute right-3 top-3.5 text-gray-400 hover:text-white"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => setShowFilters(!showFilters)}
                        className={`px-4 py-3 rounded-xl border text-sm font-medium transition-all flex items-center space-x-2 shrink-0 ${
                          showFilters
                            ? "bg-[#C7A17A] border-[#C7A17A] text-black"
                            : "bg-[#0D0D0D] border-white/10 text-gray-300 hover:bg-white/5"
                        }`}
                      >
                        <SlidersHorizontal className="w-4 h-4" />
                        <span>고급 필터</span>
                        { (selectedPublisher !== "All" || priceRange < 60000 || minRating > 0) && (
                          <span className="w-2 h-2 rounded-full bg-[#C7A17A] animate-pulse" />
                        ) }
                      </button>

                      {/* Sort dropdown */}
                      <div className="relative shrink-0">
                        <select
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value as any)}
                          className="appearance-none bg-[#0D0D0D] border border-white/10 rounded-xl px-4 pr-10 py-3 text-sm font-medium text-gray-300 focus:outline-hidden focus:border-[#C7A17A]/50 focus:bg-[#090909] cursor-pointer transition-all"
                        >
                          <option value="salesIndex">판매지수순</option>
                          <option value="rating">평점순</option>
                          <option value="price">낮은 가격순</option>
                          <option value="reviewCount">리뷰 많은순</option>
                          <option value="rank">YES24 Rank순</option>
                          <option value="discount">할인율 높은순</option>
                        </select>
                        <div className="pointer-events-none absolute right-3.5 top-4 text-[#C7A17A]">
                          <ArrowUpDown className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Multi-Filters Panel */}
                  <AnimatePresence>
                    {showFilters && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="pt-4 border-t border-white/10 grid grid-cols-1 md:grid-cols-3 gap-6">
                          {/* Publisher selection */}
                          <div className="space-y-2">
                            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">출판사 필터</label>
                            <select
                              value={selectedPublisher}
                              onChange={(e) => setSelectedPublisher(e.target.value)}
                              className="w-full bg-[#0D0D0D] border border-white/10 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-300 focus:outline-hidden focus:border-[#C7A17A]/50 cursor-pointer"
                            >
                              {publishers.map((pub) => (
                                <option key={pub} value={pub}>
                                  {pub === "All" ? "전체 출판사 보기" : pub}
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Price Range Slider */}
                          <div className="space-y-2">
                            <div className="flex justify-between">
                              <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider">최대 가격</label>
                              <span className="text-xs font-bold text-[#C7A17A]">{priceRange.toLocaleString()}원 이하</span>
                            </div>
                            <input
                              type="range"
                              min="10000"
                              max="60000"
                              step="2000"
                              value={priceRange}
                              onChange={(e) => setPriceRange(Number(e.target.value))}
                              className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#C7A17A]"
                            />
                            <div className="flex justify-between text-[10px] text-gray-500">
                              <span>1만원</span>
                              <span>6만원</span>
                            </div>
                          </div>

                          {/* Minimum Rating */}
                          <div className="space-y-2">
                            <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">최소 평점</label>
                            <div className="flex gap-1.5">
                              {[0, 8.5, 9.0, 9.5, 10.0].map((rate) => (
                                <button
                                  key={rate}
                                  onClick={() => setMinRating(rate)}
                                  className={`flex-1 py-2 text-xs font-bold rounded-lg border transition-all ${
                                    minRating === rate
                                      ? "bg-[#C7A17A]/10 border-[#C7A17A] text-[#C7A17A]"
                                      : "bg-[#0D0D0D] border-white/10 text-gray-400 hover:bg-white/5"
                                  }`}
                                >
                                  {rate === 0 ? "전체" : `${rate}점+`}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Result summary */}
                <div className="flex justify-between items-center text-sm text-gray-400 px-1">
                  <p>총 <span className="font-bold text-gray-200">{filteredBooks.length}</span>권의 도서 검색됨</p>
                  {(selectedPublisher !== "All" || priceRange < 60000 || minRating > 0 || searchQuery) && (
                    <button
                      onClick={() => {
                        setSearchQuery("");
                        setSelectedPublisher("All");
                        setPriceRange(60000);
                        setMinRating(0);
                      }}
                      className="text-xs font-bold text-[#C7A17A] flex items-center gap-1 hover:underline"
                    >
                      <RefreshCw className="w-3 h-3" /> 필터 초기화
                    </button>
                  )}
                </div>

                {/* Books Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredBooks.map((book) => {
                    const discountRate = book.originalPrice > 0 ? Math.round(((book.originalPrice - book.price) / book.originalPrice) * 100) : 0;
                    return (
                      <div
                        key={book.rank}
                        onClick={() => setSelectedBook(book)}
                        className="bg-[#141414] rounded-2xl border border-white/5 shadow-xs hover:shadow-md hover:border-[#C7A17A]/40 transition-all cursor-pointer overflow-hidden flex flex-col group"
                      >
                        <div className="p-5 flex-1 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold bg-white/5 text-[#C7A17A] px-2.5 py-0.5 rounded-full border border-white/10">
                              BEST {book.rank}
                            </span>
                            <div className="flex items-center space-x-1">
                              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                              <span className="text-xs font-extrabold text-gray-200">{book.rating}</span>
                              <span className="text-[10px] text-gray-400">({book.reviewCount})</span>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <h4 className="text-sm font-bold text-white group-hover:text-[#C7A17A] transition-colors line-clamp-2">
                              {book.title}
                            </h4>
                            {book.subtitle && (
                              <p className="text-xs text-gray-400 line-clamp-1">{book.subtitle}</p>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-1 text-[10px] text-gray-400 font-medium">
                            <span className="bg-white/2 px-2 py-0.5 rounded-md border border-white/5">{book.author}</span>
                            <span className="bg-white/2 px-2 py-0.5 rounded-md border border-white/5">{book.publisher}</span>
                            <span className="bg-white/2 px-2 py-0.5 rounded-md border border-white/5">{book.publishDate}</span>
                          </div>
                        </div>

                        {/* Price & Action Row */}
                        <div className="bg-white/2 px-5 py-4 border-t border-white/5 flex items-center justify-between">
                          <div className="flex items-baseline space-x-1.5">
                            <span className="text-sm font-bold text-white">{book.price.toLocaleString()}원</span>
                            {discountRate > 0 && (
                              <span className="text-xs text-emerald-400 font-bold">{discountRate}% Off</span>
                            )}
                          </div>
                          <div className="text-[10px] text-[#C7A17A] font-bold flex items-center gap-1.5 bg-[#C7A17A]/10 group-hover:bg-[#C7A17A]/20 px-3 py-1.5 rounded-lg border border-[#C7A17A]/20 transition-colors">
                            <span>상세 정보</span>
                            <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* TAB 3: SMART RAG AI RECOMMENDATION CHATBOT */}
            {activeTab === "chatbot" && (
              <motion.div
                key="chatbot"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.3 }}
                className="flex-1 bg-[#111111] rounded-3xl border border-white/10 flex flex-col md:flex-row overflow-hidden max-h-[700px] h-[calc(100vh-220px)] min-h-[480px]"
              >
                {/* Chat Section */}
                <div className="flex-1 flex flex-col h-full">
                  {/* Assistant Brand Banner */}
                  <div className="bg-white/2 px-6 py-4 border-b border-white/5 flex items-center justify-between shrink-0">
                    <div className="flex items-center space-x-3">
                      <div className="relative">
                        <div className="bg-[#C7A17A] text-black w-10 h-10 rounded-2xl flex items-center justify-center shadow-md shadow-amber-950/20">
                          <Sparkles className="w-5 h-5 animate-pulse" />
                        </div>
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-[#111111]" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                          AI 도서 비서 북이 <span className="text-[10px] font-black text-[#C7A17A] bg-[#C7A17A]/10 px-2 py-0.5 rounded-full border border-[#C7A17A]/20">RAG LIVE</span>
                        </h3>
                        <p className="text-[10px] text-gray-400">YES24 120권 실시간 교차 검증 도서 큐레이터</p>
                      </div>
                    </div>

                    <button
                      onClick={() => setChatMessages([chatMessages[0]])}
                      className="text-xs text-gray-400 font-semibold hover:text-red-400 transition-colors flex items-center gap-1"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> 대화 초기화
                    </button>
                  </div>

                  {/* Message Stream */}
                  <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-[#090909]">
                    {chatMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          msg.role === "user" ? "items-end" : "items-start"
                        }`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-xs ${
                            msg.role === "user"
                              ? "bg-[#C7A17A]/10 border border-[#C7A17A]/20 text-gray-100 rounded-br-xs"
                              : "bg-white/5 border border-white/5 text-gray-200 rounded-bl-xs leading-relaxed"
                          }`}
                        >
                          {/* Markdown parsing or raw formatting */}
                          <div className="whitespace-pre-line prose max-w-none">
                            {msg.content}
                          </div>
                        </div>

                        {/* Recommend books inline attachment widgets (if assistant recommended) */}
                        {msg.role === "assistant" && msg.recommendedBooks && msg.recommendedBooks.length > 0 && (
                          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-[85%]">
                            {msg.recommendedBooks.map((b) => (
                              <div
                                key={b.rank}
                                onClick={() => setSelectedBook(b)}
                                className="bg-[#141414] p-3.5 rounded-xl border border-white/5 shadow-xs hover:border-[#C7A17A]/50 hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between space-y-2.5 group"
                              >
                                <div className="space-y-1">
                                  <div className="flex justify-between items-center">
                                    <span className="text-[9px] font-bold text-[#C7A17A] bg-[#C7A17A]/10 px-2 py-0.5 rounded-full border border-[#C7A17A]/20">
                                      BEST {b.rank}
                                    </span>
                                    <span className="text-[10px] text-amber-500 font-extrabold flex items-center gap-0.5">
                                      <Star className="w-3 h-3 fill-amber-500" /> {b.rating}
                                    </span>
                                  </div>
                                  <h4 className="text-xs font-bold text-white group-hover:text-[#C7A17A] line-clamp-1 transition-colors">
                                    {b.title}
                                  </h4>
                                  <p className="text-[10px] text-gray-400 truncate">{b.subtitle || `${b.author} | ${b.publisher}`}</p>
                                </div>
                                <div className="flex justify-between items-center text-[10px] pt-1.5 border-t border-white/5">
                                  <span className="font-bold text-gray-300">{b.price.toLocaleString()}원</span>
                                  <span className="text-[#C7A17A] font-bold flex items-center gap-0.5">
                                    도서 상세 <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        <span className="text-[10px] text-gray-500 mt-1.5 px-1">{msg.timestamp}</span>
                      </div>
                    ))}

                    {/* Pending state */}
                    {isChatLoading && (
                      <div className="flex items-center space-x-2">
                        <div className="bg-[#C7A17A]/10 p-2.5 rounded-xl text-[#C7A17A] flex items-center justify-center animate-spin">
                          <Loader2 className="w-4 h-4" />
                        </div>
                        <span className="text-xs text-gray-400 font-medium">북이가 도서관에서 어울리는 책들을 열심히 찾고 추천 포인트를 작성하고 있어요...</span>
                      </div>
                    )}

                    <div ref={chatBottomRef} />
                  </div>

                  {/* Chat Controls / Prompt Chips & Inputs */}
                  <div className="p-4 border-t border-white/10 space-y-4 shrink-0 bg-[#111111]">
                    {/* Chips section */}
                    <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
                      <span className="text-[10px] font-bold text-gray-500 uppercase shrink-0 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-[#C7A17A]" /> 예시 질문:
                      </span>
                      {quickQuestions.map((q) => (
                        <button
                          key={q.text}
                          onClick={() => handleSendMessage(q.query)}
                          className="bg-[#141414] hover:bg-[#C7A17A]/10 hover:text-[#C7A17A] border border-white/10 hover:border-[#C7A17A]/30 text-gray-300 text-xs px-3.5 py-1.5 rounded-full whitespace-nowrap transition-all duration-150 font-medium tracking-tight"
                        >
                          {q.text}
                        </button>
                      ))}
                    </div>

                    {/* Input action row */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleSendMessage(userInput);
                      }}
                      className="flex space-x-2"
                    >
                      <input
                        type="text"
                        placeholder="북이에게 관심 있는 IT 주제나 학습 고민을 이야기해 보세요..."
                        value={userInput}
                        onChange={(e) => setUserInput(e.target.value)}
                        className="flex-1 bg-white/5 border border-white/10 focus:bg-[#0D0D0D] focus:border-[#C7A17A]/50 rounded-xl px-4 py-3 text-sm focus:outline-hidden transition-all placeholder-gray-500 text-gray-100"
                        disabled={isChatLoading}
                      />
                      <button
                        type="submit"
                        disabled={!userInput.trim() || isChatLoading}
                        className="bg-[#C7A17A] disabled:bg-white/5 text-black disabled:text-gray-600 p-3.5 rounded-xl flex items-center justify-center shadow-lg disabled:shadow-none hover:bg-[#D4B390] transition-all shrink-0 cursor-pointer font-bold"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </div>
                </div>

                {/* Sidebar Stats Panel (Only shown on Desktop) */}
                <div className="hidden lg:flex w-80 border-l border-white/10 flex-col bg-[#0D0D0D]">
                  <div className="p-5 border-b border-white/5 bg-[#111111]">
                    <h4 className="text-xs font-bold text-gray-300 uppercase tracking-wider">추천 서비스 특징</h4>
                  </div>
                  <div className="p-5 space-y-6 flex-1 overflow-y-auto">
                    <div className="space-y-3">
                      <h5 className="text-xs font-bold text-[#C7A17A] flex items-center gap-1.5">
                        <Check className="w-4 h-4 text-emerald-400" /> 실시간 데이터바인딩 RAG
                      </h5>
                      <p className="text-xs text-gray-400 leading-relaxed">
                        사용자가 입력한 검색어나 질문 맥락을 정교하게 분석한 후, 120권 도서 데이터베이스와 연계해 가장 연관 점수(Scoring)가 높은 4권의 도서를 정확하게 선별하고 컨텍스트로 제공합니다.
                      </p>
                    </div>

                    <div className="space-y-3">
                      <h5 className="text-xs font-bold text-[#C7A17A] flex items-center gap-1.5">
                        <Check className="w-4 h-4 text-emerald-400" /> 엉뚱한 환각 방지 (No Hallucination)
                      </h5>
                      <p className="text-xs text-gray-400 leading-relaxed">
                        가이드라인을 완격히 준수해, 데이터에 실존하는 YES24 인기 IT 도서 정보만을 인용해 추천을 생성합니다. 없는 가상의 책을 지어내지 않습니다.
                      </p>
                    </div>

                    <div className="space-y-3">
                      <h5 className="text-xs font-bold text-[#C7A17A] flex items-center gap-1.5">
                        <Check className="w-4 h-4 text-emerald-400" /> 빠른 응답 속도
                      </h5>
                      <p className="text-xs text-gray-400 leading-relaxed">
                        최고의 성능을 자랑하는 `gemini-3.5-flash` 모델을 사용하여, 독자가 고민을 던졌을 때 즉각적인 IT 전문가 수준의 도서 가이드를 생성합니다.
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </main>

      {/* Dynamic Book Detail Slide-Over Modal */}
      <AnimatePresence>
        {selectedBook && (
          <div className="fixed inset-0 z-50 overflow-hidden flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedBook(null)}
              className="absolute inset-0 bg-[#090909]/80 backdrop-blur-xs"
            />

            {/* Modal Body */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative bg-[#111111] rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-2xl border border-white/10 flex flex-col"
            >
              {/* Modal Header */}
              <div className="p-6 pb-4 border-b border-white/5 flex justify-between items-start sticky top-0 bg-[#111111] z-10">
                <div className="space-y-1.5 pr-8">
                  <span className="text-[10px] font-bold bg-[#C7A17A]/10 border border-[#C7A17A]/20 text-[#C7A17A] px-3 py-0.5 rounded-full">
                    YES24 베스트셀러 Rank {selectedBook.rank}위
                  </span>
                  <h3 className="text-lg font-black text-white leading-snug">
                    {selectedBook.title}
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedBook(null)}
                  className="bg-white/5 hover:bg-white/10 text-gray-400 p-2 rounded-full transition-colors absolute right-4 top-4"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Contents */}
              <div className="p-6 space-y-6 text-sm text-gray-300 flex-1">
                {/* Subtitle / Description Section */}
                {selectedBook.subtitle && (
                  <div className="bg-[#141414] p-4 rounded-2xl border border-white/5 space-y-1.5">
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">도서 주요 내용 & 소개</span>
                    <p className="text-xs text-gray-300 leading-relaxed font-medium">{selectedBook.subtitle}</p>
                  </div>
                )}

                {/* Details Table */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="border border-white/5 p-3 rounded-xl bg-[#0D0D0D]">
                    <span className="text-[10px] font-bold text-gray-500 uppercase block mb-0.5">저자</span>
                    <span className="font-semibold text-gray-200 text-xs">{selectedBook.author}</span>
                  </div>
                  <div className="border border-white/5 p-3 rounded-xl bg-[#0D0D0D]">
                    <span className="text-[10px] font-bold text-gray-500 uppercase block mb-0.5">출판사</span>
                    <span className="font-semibold text-gray-200 text-xs">{selectedBook.publisher}</span>
                  </div>
                  <div className="border border-white/5 p-3 rounded-xl bg-[#0D0D0D]">
                    <span className="text-[10px] font-bold text-gray-500 uppercase block mb-0.5">출판년월</span>
                    <span className="font-semibold text-gray-200 text-xs">{selectedBook.publishDate}</span>
                  </div>
                  <div className="border border-white/5 p-3 rounded-xl bg-[#0D0D0D]">
                    <span className="text-[10px] font-bold text-gray-500 uppercase block mb-0.5">판매 지수</span>
                    <span className="font-bold text-[#C7A17A] text-xs">{selectedBook.salesIndex.toLocaleString()} Point</span>
                  </div>
                </div>

                {/* Star review scores */}
                <div className="flex items-center justify-between p-4 border border-white/5 rounded-2xl bg-[#C7A17A]/5">
                  <div className="flex items-center space-x-2">
                    <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                    <div>
                      <span className="text-base font-black text-gray-200">{selectedBook.rating}점</span>
                      <span className="text-xs text-gray-500 block">10점 만점 독자 만족도</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-base font-bold text-gray-200">{selectedBook.reviewCount}개</span>
                    <span className="text-xs text-gray-500 block">누적 리뷰 수</span>
                  </div>
                </div>

                {/* Price layout */}
                <div className="flex items-center justify-between p-4 border border-white/5 rounded-2xl bg-[#141414]">
                  <div>
                    <span className="text-[10px] font-bold text-gray-500 uppercase block">정가 혜택</span>
                    <div className="flex items-baseline space-x-1.5 mt-1">
                      <span className="text-lg font-black text-white">{selectedBook.price.toLocaleString()}원</span>
                      {selectedBook.originalPrice > selectedBook.price && (
                        <span className="text-xs text-gray-500 line-through">({selectedBook.originalPrice.toLocaleString()}원)</span>
                      )}
                    </div>
                  </div>
                  {selectedBook.originalPrice > selectedBook.price && (
                    <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold px-3 py-1 rounded-xl">
                      {Math.round(((selectedBook.originalPrice - selectedBook.price) / selectedBook.originalPrice) * 100)}% 할인 중
                    </span>
                  )}
                </div>
              </div>

              {/* Purchase button sticky footer */}
              <div className="p-6 border-t border-white/5 bg-[#0D0D0D] flex space-x-3 shrink-0 rounded-b-3xl">
                <button
                  onClick={() => setSelectedBook(null)}
                  className="flex-1 py-3.5 bg-white/5 border border-white/10 text-gray-300 font-bold rounded-xl text-sm transition-colors hover:bg-white/10"
                >
                  닫기
                </button>
                <a
                  href={selectedBook.link}
                  target="_blank"
                  referrerPolicy="no-referrer"
                  className="flex-2 py-3.5 bg-[#C7A17A] hover:bg-[#D4B390] text-black font-bold rounded-xl text-sm transition-all text-center flex items-center justify-center space-x-2 shadow-lg shadow-amber-950/20"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>YES24에서 도서 구매하기</span>
                </a>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Styled off-white footer */}
      <footer className="bg-[#090909] border-t border-white/5 py-6 text-center text-xs text-gray-500 shrink-0">
        <p className="max-w-7xl mx-auto px-4">
          © 2026 IT Book Insight Dashboard & RAG Assistant. Powered by Google AI Studio, Gemini 3.5-flash & React/Vite.
        </p>
      </footer>
    </div>
  );
}
