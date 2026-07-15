export interface Book {
  rank: number;
  title: string;
  subtitle: string;
  author: string;
  publisher: string;
  publishDate: string;
  price: number;
  originalPrice: number;
  salesIndex: number;
  reviewCount: number;
  rating: number;
  link: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  recommendedBooks?: Book[];
}

export interface DashboardStats {
  totalBooks: number;
  avgRating: number;
  avgPrice: number;
  avgDiscount: number;
  totalSalesIndex: number;
}
