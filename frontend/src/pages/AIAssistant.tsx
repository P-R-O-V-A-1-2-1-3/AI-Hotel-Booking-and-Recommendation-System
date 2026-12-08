import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Send, Square, Mic, Plus, Star, Sparkles,
  Trash2, Volume2, Info, Palmtree, DollarSign, Calendar, ClipboardList,
  History, X, Clock, Compass
} from 'lucide-react';
import { formatPrice, getCurrency, streamAssistant, ApiError, getCurrentUser, type ChatTurn } from '../services/api';
import { useToast } from '../components/Toast';

interface HotelCardItem {
  id: string;
  name: string;
  match: number | null;
  rating: string | null;
  location: string;
  priceNum: number | null;
  image: string;
}

interface ItineraryDay {
  day: number;
  title: string;
  activities: {
    time: string;
    description: string;
    tag?: string;
  }[];
}

interface ItineraryCardItem {
  title: string;
  destination: string;
  duration: string;
  estimatedBudgetNum: number;
  days: ItineraryDay[];
}

interface Message {
  id: string;
  role: 'user' | 'ai';
  text?: string;
  hotels?: HotelCardItem[];
  itinerary?: ItineraryCardItem;
  quickActions?: string[];
  // Live-reply state while the answer streams in
  streaming?: boolean;
  status?: string;
}

const RECENT_CHATS = [
  { id: 1, title: "Cox's Bazar beach trip", icon: '🏖️' },
  { id: 2, title: "Sajek 3-Day itinerary", icon: '⛰️' },
  { id: 3, title: "Sylhet tea garden stay", icon: '🍃' },
  { id: 4, title: "Dhaka business trip", icon: '🏢' },
];

const SUGGESTION_PILLS = [
  { label: "3-Day Sajek Itinerary Plan", icon: <Compass size={14} />, prompt: "Generate a 3-day AI trip itinerary for Sajek Valley" },
  { label: "Beachfront stays in Cox's Bazar", icon: <Palmtree size={14} />, prompt: "Show me beachfront resorts in Cox's Bazar under ৳8,000" },
  { label: "Budget stays under ৳5,000", icon: <DollarSign size={14} />, prompt: "Which hotels in Sylhet are under ৳5,000 with breakfast?" },
  { label: "Check my booking status", icon: <ClipboardList size={14} />, prompt: "Check my upcoming booking voucher details" },
];

// Fresh conversation: a greeting only (it is not sent to the AI as part of the history)
const welcomeMessages = (): Message[] => {
  const firstName = getCurrentUser()?.firstName;
  return [
    {
      id: 'welcome',
      role: 'ai',
      text: `স্বাগতম${firstName ? `, ${firstName}` : ''}! I'm your LuminaStay AI travel assistant. Tell me where you'd like to go, ask for a day-by-day trip itinerary, or search for hotels in Bangladesh.`,
      quickActions: ['Weekend getaway ideas from Dhaka', 'When is the best time to visit Sajek?', 'Romantic stays under ৳10,000'],
    },
  ];
};

// Minimal, safe formatting for AI replies: paragraphs, "- " bullet lists and **bold** (no raw HTML)
function inline(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') && part.length > 4
      ? <strong key={i} className="font-bold text-amber-300">{part.slice(2, -2)}</strong>
      : <span key={i}>{part}</span>,
  );
}

const BULLET = /^\s*([-*•]|\d+\.)\s+/;

function RichText({ text, cursor }: { text: string; cursor?: boolean }) {
  const blocks = text.trim().split(/\n{2,}/);
  const caret = cursor ? <span className="inline-block w-[7px] h-[1.05em] -mb-[2px] ml-0.5 bg-amber-400 animate-pulse rounded-sm" /> : null;
  return (
    <div className="space-y-2">
      {blocks.map((block, i) => {
        // A block can mix sentences and bullets ("I can narrow it down to:" + list): group consecutive lines
        const runs: { bullet: boolean; lines: string[] }[] = [];
        for (const line of block.split('\n').filter((l) => l.trim())) {
          const bullet = BULLET.test(line);
          if (runs.length && runs[runs.length - 1].bullet === bullet) runs[runs.length - 1].lines.push(line);
          else runs.push({ bullet, lines: [line] });
        }
        const lastBlock = i === blocks.length - 1;
        return (
          <div key={i} className="space-y-1">
            {runs.map((run, r) => {
              const lastRun = lastBlock && r === runs.length - 1;
              return run.bullet ? (
                <ul key={r} className="space-y-1 pl-1">
                  {run.lines.map((l, j) => (
                    <li key={j} className="flex gap-2">
                      <span className="text-amber-400 shrink-0">•</span>
                      <span>{inline(l.replace(BULLET, ''))}{lastRun && j === run.lines.length - 1 && caret}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p key={r}>
                  {run.lines.map((l, j) => <span key={j}>{j > 0 && <br />}{inline(l)}</span>)}
                  {lastRun && caret}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

const newAiId = () => `ai_${Date.now()}`;

export default function AIAssistant() {
  const [messages, setMessages] = useState<Message[]>(welcomeMessages);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  // Lets the user stop a reply that is still streaming
  const abortRef = useRef<AbortController | null>(null);
  const [activeChat, setActiveChat] = useState(1);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [, setCurr] = useState(getCurrency());
  // The scrollable message list; scrolling it (not scrollIntoView) keeps the page itself still
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const { showToast } = useToast();

  const scrollToBottom = () => {
    const list = messagesContainerRef.current;
    if (list) list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isThinking]);

  useEffect(() => {
    const handleStorageChange = () => setCurr(getCurrency());
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const handleSendPrompt = async (textToSend: string) => {
    if (!textToSend.trim() || isThinking) return;

    const userMsg: Message = {
      id: `user_${Date.now()}`,
      role: 'user',
      text: textToSend,
    };
    const conversation = [...messages, userMsg];

    setMessages(conversation);
    setInput('');
    setIsThinking(true);

    const history: ChatTurn[] = conversation
      .filter((m) => m.id !== 'welcome' && m.text)
      .map((m) => ({ role: m.role === 'ai' ? 'assistant' : 'user', text: m.text ?? '' }));

    // Reply bubble that fills in as the stream arrives
    const replyId = newAiId();
    const patchReply = (fn: (m: Message) => Message) =>
      setMessages((prev) => prev.map((m) => (m.id === replyId ? fn(m) : m)));
    setMessages((prev) => [...prev, { id: replyId, role: 'ai', text: '', streaming: true, status: 'Thinking…' }]);

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      await streamAssistant(history, (event) => {
        if (event.type === 'delta') patchReply((m) => ({ ...m, text: (m.text ?? '') + event.text, status: undefined }));
        else if (event.type === 'status') patchReply((m) => ({ ...m, status: event.text }));
        else if (event.type === 'error') patchReply((m) => ({ ...m, text: `${m.text ?? ''}${m.text ? '\n\n' : ''}${event.text}` }));
        else if (event.type === 'done') {
          patchReply((m) => ({ ...m, hotels: event.hotels, itinerary: event.itinerary, quickActions: event.quickActions }));
        }
      }, controller.signal);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        patchReply((m) => ({ ...m, text: m.text ? `${m.text} …` : 'Stopped.' }));
      } else if (err instanceof ApiError) {
        patchReply((m) => ({
          ...m,
          text: err.status === 429
            ? "You're sending messages a little fast. Please wait a moment and try again."
            : `Sorry, something went wrong: ${err.message}`,
        }));
      } else {
        // Backend unreachable: fall back to the built-in demo answers
        console.warn('[LuminaStay] AI assistant API unreachable; using offline demo responses.');
        const demo = generateAIResponse(textToSend);
        patchReply(() => ({ ...demo, id: replyId }));
      }
    } finally {
      abortRef.current = null;
      patchReply((m) => ({ ...m, streaming: false, status: undefined }));
      setIsThinking(false);
    }
  };

  // Offline demo answers, used only when the API cannot be reached
  const generateAIResponse = (prompt: string): Message => {
    const p = prompt.toLowerCase();

    // Itinerary generation trigger
    if (p.includes('itinerary') || p.includes('plan') || p.includes('3-day') || p.includes('trip plan')) {
      return {
        id: `ai_${Date.now()}`,
        role: 'ai',
        text: "Here is your personalized 3-Day AI Travel Itinerary curated by LuminaStay AI:",
        itinerary: {
          title: "Sajek Valley Cloud Expedition",
          destination: "Sajek Valley, Rangamati",
          duration: "3 Days / 2 Nights",
          estimatedBudgetNum: 14500,
          days: [
            {
              day: 1,
              title: "Khagrachari Army Escort & Cloud Arrival",
              activities: [
                { time: "08:00 AM", description: "Board Chander Gari 4x4 Jeep from Dighinala for army convoy escort", tag: "Transport" },
                { time: "12:30 PM", description: "Check in at Sajek Cloud Retreat Resort & enjoy wooden balcony lunch", tag: "Resort Stay" },
                { time: "05:00 PM", description: "Sunset view at Helipad #2 overlooking Mizoram hill ranges", tag: "Sightseeing" },
                { time: "08:00 PM", description: "Traditional Bamboo Chicken BBQ dinner at Ruilui Para", tag: "Food & Dining" }
              ]
            },
            {
              day: 2,
              title: "Konglak Peak Sunrise & Secret Waterfalls",
              activities: [
                { time: "05:30 AM", description: "Watch morning Sea-of-Clouds (Meghbhelai) from cottage balcony", tag: "Highlight" },
                { time: "09:00 AM", description: "Trek to Konglak Peak - highest point of Sajek Valley", tag: "Adventure" },
                { time: "02:00 PM", description: "Relax at Rock Garden & indigenous tribal handicraft stalls", tag: "Culture" }
              ]
            },
            {
              day: 3,
              title: "Risang Waterfall & Return Convoy",
              activities: [
                { time: "10:00 AM", description: "Morning convoy departure toward Khagrachari", tag: "Transit" },
                { time: "01:30 PM", description: "Visit natural Risang Waterfall & Alutila Mysterious Cave", tag: "Sightseeing" }
              ]
            }
          ]
        },
        hotels: [
          {
            id: '3',
            name: "Sajek Cloud Retreat Resort",
            match: 95,
            rating: "4.9",
            location: "Ruilui Para, Sajek",
            priceNum: 5200,
            image: "https://images.pexels.com/photos/1666021/pexels-photo-1666021.jpeg?auto=compress&cs=tinysrgb&w=600",
          }
        ],
        quickActions: ["Book Sajek Cloud Retreat", "Export Itinerary PDF", "Customize Dates"]
      };
    }

    if (p.includes('sajek') || p.includes('cloud')) {
      return {
        id: `ai_${Date.now()}`,
        role: 'ai',
        text: "Sajek Valley is breathtaking this season! Here are the highest rated cloud-sea resorts:",
        hotels: [
          {
            id: '3',
            name: "Sajek Cloud Retreat",
            match: 95,
            rating: "4.9",
            location: "Ruilui Para, Sajek",
            priceNum: 5200,
            image: "https://images.pexels.com/photos/1666021/pexels-photo-1666021.jpeg?auto=compress&cs=tinysrgb&w=600",
          }
        ],
        quickActions: ["Generate 3-day itinerary", "Book Sajek Retreat", "View travel tips"]
      };
    }

    if (p.includes('sylhet') || p.includes('tea') || p.includes('budget') || p.includes('5,000')) {
      return {
        id: `ai_${Date.now()}`,
        role: 'ai',
        text: "Here are top-rated luxury & eco-resorts in Sylhet with tea garden views and complimentary Deshi breakfast:",
        hotels: [
          {
            id: '2',
            name: "Grand Sylhet Resort",
            match: 92,
            rating: "4.7",
            location: "Khadimnagar, Sylhet",
            priceNum: 6400,
            image: "https://images.pexels.com/photos/189296/pexels-photo-189296.jpeg?auto=compress&cs=tinysrgb&w=600",
          }
        ],
        quickActions: ["Generate Sylhet Itinerary", "View Sylhet deals", "Compare amenities"]
      };
    }

    if (p.includes('booking') || p.includes('status') || p.includes('voucher')) {
      return {
        id: `ai_${Date.now()}`,
        role: 'ai',
        text: "Your active reservation for Sea Pearl Beach Resort & Spa (Ref: LUM-849201) is Confirmed! Check-in is on Oct 15, 2026.",
        quickActions: ["View My Bookings", "Download Digital Voucher"]
      };
    }

    return {
      id: `ai_${Date.now()}`,
      role: 'ai',
      text: `I evaluated your request for "${prompt}". LuminaStay AI found these verified properties in Bangladesh:`,
      hotels: [
        {
          id: '1',
          name: "Sea Pearl Beach Resort & Spa",
          match: 96,
          rating: "4.8",
          location: "Cox's Bazar Beach",
          priceNum: 7650,
          image: "https://images.pexels.com/photos/258154/pexels-photo-258154.jpeg?auto=compress&cs=tinysrgb&w=600",
        }
      ],
      quickActions: ["Generate day-by-day itinerary", "Modify dates", "Ask AI for discount"]
    };
  };

  return (
    <div className="flex h-[calc(100dvh-65px-72px)] md:h-[calc(100dvh-65px)] w-full max-w-full overflow-hidden bg-slate-50 dark:bg-slate-950">

      {/* ───── Left Desktop Sidebar ───── */}
      <aside className="hidden lg:flex flex-col w-72 border-r border-gray-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl shrink-0">
        
        <div className="p-4">
          <button
            onClick={() => {
              setMessages(welcomeMessages());
              showToast('Started new conversation', 'info');
            }}
            className="w-full bg-[#112A26] hover:bg-[#0D221E] text-amber-400 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer border border-amber-400/20"
          >
            <Plus size={16} /> New Conversation
          </button>
        </div>

        <div className="px-5 mb-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Recent Chats</span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 space-y-1">
          {RECENT_CHATS.map((chat) => (
            <button
              key={chat.id}
              onClick={() => setActiveChat(chat.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors text-left cursor-pointer ${
                activeChat === chat.id
                  ? 'bg-[#112A26] text-amber-400 shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
              }`}
            >
              <span className="text-base">{chat.icon}</span>
              <span className="truncate">{chat.title}</span>
            </button>
          ))}
        </nav>

        <div className="p-4">
          <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-xs text-amber-800 dark:text-amber-300">
            <div className="flex items-center gap-1.5 font-bold mb-1">
              <Info size={14} className="text-amber-500" /> Smart Travel Guide
            </div>
            <p className="text-[11px] leading-relaxed opacity-90">
              I generate day-by-day itineraries and compare live hotel deals across Bangladesh.
            </p>
          </div>
        </div>
      </aside>

      {/* ───── Mobile Drawer Overlay ───── */}
      {isMobileDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setIsMobileDrawerOpen(false)}
          />
          <div className="relative w-72 bg-white dark:bg-slate-900 h-full flex flex-col p-4 z-10 shadow-2xl animate-fadeIn">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-slate-800">
              <span className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-2">
                <History size={16} className="text-amber-500" /> Recent Conversations
              </span>
              <button
                onClick={() => setIsMobileDrawerOpen(false)}
                className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto py-4 space-y-1.5">
              {RECENT_CHATS.map((chat) => (
                <button
                  key={chat.id}
                  onClick={() => {
                    setActiveChat(chat.id);
                    setIsMobileDrawerOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-semibold transition-colors text-left ${
                    activeChat === chat.id
                      ? 'bg-[#112A26] text-amber-400'
                      : 'text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-slate-800/60'
                  }`}
                >
                  <span className="text-base">{chat.icon}</span>
                  <span className="truncate">{chat.title}</span>
                </button>
              ))}
            </nav>

            <button
              onClick={() => {
                setMessages(welcomeMessages());
                setIsMobileDrawerOpen(false);
                showToast('Started new conversation', 'info');
              }}
              className="w-full bg-[#112A26] text-amber-400 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2"
            >
              <Plus size={16} /> New Conversation
            </button>
          </div>
        </div>
      )}

      {/* ───── Main AI Chat View ───── */}
      <main className="flex-1 flex flex-col min-w-0 max-w-full overflow-hidden">

        {/* Header */}
        <header className="shrink-0 border-b border-gray-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl px-3 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setIsMobileDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:text-gray-900 shrink-0"
              title="Recent Chats"
            >
              <History size={18} />
            </button>

            <div className="w-9 h-9 rounded-full bg-[#112A26] text-amber-400 flex items-center justify-center shrink-0 border border-amber-400/20">
              <Sparkles size={18} />
            </div>

            <div className="min-w-0">
              <h2 className="font-bold text-gray-900 dark:text-white text-xs sm:text-sm truncate">LuminaStay AI Assistant</h2>
              <div className="flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>Online · Itinerary & Stays</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => showToast('Voice readout mode active', 'info')}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-500 dark:text-gray-400 transition-colors"
            >
              <Volume2 size={17} />
            </button>
            <button
              onClick={() => {
                setMessages(welcomeMessages());
                showToast('Chat history cleared', 'info');
              }}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-500 dark:text-gray-400 transition-colors"
            >
              <Trash2 size={17} />
            </button>
          </div>
        </header>

        {/* Chat Messages */}
        <div ref={messagesContainerRef} className="flex-1 overflow-y-auto px-3 sm:px-6 md:px-8 py-5 space-y-5 max-w-full">

          {messages.map((msg) => (
            <div key={msg.id} className="max-w-full">

              {/* AI message */}
              {msg.role === 'ai' && (
                <div className="flex gap-2.5 sm:gap-3 max-w-3xl">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#112A26] text-amber-400 flex items-center justify-center shrink-0 mt-0.5 border border-amber-400/20">
                    <Sparkles size={14} />
                  </div>

                  <div className="flex-1 space-y-3 min-w-0 max-w-full">
                    {(msg.text || msg.streaming) && (
                      <div className="bg-[#112A26] text-slate-100 rounded-2xl rounded-tl-sm px-4 py-3 text-xs sm:text-sm leading-relaxed shadow-sm break-words max-w-full" aria-live="polite">
                        {msg.text ? <RichText text={msg.text} cursor={msg.streaming && !msg.status} /> : null}
                        {msg.streaming && msg.status && (
                          <div className={`flex items-center gap-2 text-amber-300/90 text-xs ${msg.text ? 'mt-2' : ''}`}>
                            <span className="flex gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-bounce" />
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-bounce [animation-delay:150ms]" />
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-bounce [animation-delay:300ms]" />
                            </span>
                            {msg.status}
                          </div>
                        )}
                      </div>
                    )}

                    {/* AI Day-by-Day Itinerary Card */}
                    {msg.itinerary && (
                      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-500/30 overflow-hidden shadow-lg p-4 space-y-4 max-w-full">
                        <div className="flex flex-wrap items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3 gap-2">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-500 flex items-center gap-1">
                              <Calendar size={12} /> {msg.itinerary.duration}
                            </span>
                            <h3 className="font-bold text-base text-gray-900 dark:text-white">{msg.itinerary.title}</h3>
                          </div>
                          <div className="bg-[#112A26] text-amber-400 px-3 py-1 rounded-full text-xs font-bold border border-amber-400/20">
                            Est: {formatPrice(msg.itinerary.estimatedBudgetNum)} / person
                          </div>
                        </div>

                        <div className="space-y-4">
                          {msg.itinerary.days.map((day) => (
                            <div key={day.day} className="bg-gray-50 dark:bg-slate-800/60 p-3 rounded-xl space-y-2 border border-gray-100 dark:border-slate-800">
                              <div className="font-bold text-xs text-[#112A26] dark:text-amber-400 flex items-center gap-2">
                                <span className="w-5 h-5 rounded-full bg-[#112A26] dark:bg-amber-400 text-amber-400 dark:text-slate-950 flex items-center justify-center text-[10px] shrink-0 font-extrabold">
                                  D{day.day}
                                </span>
                                {day.title}
                              </div>

                              <div className="space-y-1.5 pl-2 border-l-2 border-amber-400/40">
                                {day.activities.map((act, i) => (
                                  <div key={i} className="text-xs text-gray-700 dark:text-gray-300 flex items-start gap-2">
                                    <Clock size={12} className="text-amber-500 shrink-0 mt-0.5" />
                                    <div>
                                      <span className="font-semibold text-gray-900 dark:text-gray-100">{act.time}:</span> {act.description}
                                      {act.tag && (
                                        <span className="ml-2 text-[10px] bg-amber-500/10 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 rounded font-bold">
                                          {act.tag}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Hotel cards horizontal carousel */}
                    {msg.hotels && (
                      <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide max-w-full">
                        {msg.hotels.map((hotel) => (
                          <div
                            key={hotel.id}
                            className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-sm min-w-[210px] sm:min-w-[240px] max-w-[260px] shrink-0 hover:shadow-md transition-shadow"
                          >
                            <div className="relative h-28 sm:h-32">
                              <img src={hotel.image} alt={hotel.name} className="w-full h-full object-cover" />
                              {hotel.match != null && (
                                <span className="absolute top-2 left-2 bg-[#112A26]/90 backdrop-blur-md text-amber-400 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 border border-amber-400/20">
                                  <Sparkles size={10} /> {hotel.match}% Match
                                </span>
                              )}
                            </div>
                            <div className="p-3 space-y-2">
                              <h4 className="font-bold text-xs sm:text-sm text-gray-900 dark:text-white truncate">{hotel.name}</h4>
                              <div className="flex items-center justify-between text-[11px] text-gray-500">
                                {hotel.rating ? (
                                  <span className="flex items-center gap-0.5 text-amber-500 font-bold shrink-0">
                                    <Star size={11} className="fill-current" /> {hotel.rating}
                                  </span>
                                ) : <span className="text-gray-400 shrink-0">New</span>}
                                <span className="truncate">{hotel.location}</span>
                              </div>
                              <div className="pt-2 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
                                <span className="font-bold text-xs sm:text-sm text-gray-900 dark:text-white">{hotel.priceNum == null ? <span className="text-[11px] text-gray-500 font-semibold">Not bookable yet</span>
                                  : <>{formatPrice(hotel.priceNum)}<span className="text-[10px] text-gray-400 font-normal">/night</span></>}</span>
                                <Link
                                  to={`/hotel/${hotel.id}`}
                                  className="bg-[#112A26] hover:bg-[#0D221E] text-amber-400 text-[11px] font-bold px-2.5 py-1 rounded-lg transition-colors"
                                >
                                  View Hotel
                                </Link>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Quick action chips */}
                    {msg.quickActions && (
                      <div className="flex flex-wrap gap-1.5 max-w-full">
                        {msg.quickActions.map((action, i) => (
                          <button
                            key={i}
                            onClick={() => handleSendPrompt(action)}
                            className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 px-3 py-1.5 rounded-full hover:bg-[#112A26] hover:text-amber-400 transition-all cursor-pointer shadow-sm"
                          >
                            {action}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* User message */}
              {msg.role === 'user' && (
                <div className="flex justify-end max-w-3xl ml-auto">
                  <div className="bg-[#112A26] text-amber-300 rounded-2xl rounded-tr-sm px-4 py-3 text-xs sm:text-sm leading-relaxed shadow-sm max-w-[85%] break-words">
                    {msg.text}
                  </div>
                </div>
              )}

            </div>
          ))}

          {/* AI Thinking Animation (only while no reply bubble is streaming yet) */}
          {isThinking && !messages.some((m) => m.streaming) && (
            <div className="flex gap-2.5 max-w-3xl">
              <div className="w-7 h-7 rounded-full bg-[#112A26] text-amber-400 flex items-center justify-center shrink-0">
                <Sparkles size={14} className="animate-spin" />
              </div>
              <div className="bg-[#112A26] text-white px-4 py-3 rounded-2xl rounded-tl-sm text-xs flex items-center gap-2 shadow-sm">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-bounce delay-100" />
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-bounce delay-200" />
                <span className="text-amber-400 font-semibold ml-1">Building custom itinerary & evaluating stays...</span>
              </div>
            </div>
          )}

        </div>

        {/* Suggestion Pills */}
        <div className="px-3 sm:px-8 py-2 bg-slate-100/60 dark:bg-slate-900/60 border-t border-gray-200/50 dark:border-slate-800/50 overflow-x-auto scrollbar-hide max-w-full">
          <div className="flex gap-2 min-w-max">
            {SUGGESTION_PILLS.map((pill, i) => (
              <button
                key={i}
                onClick={() => handleSendPrompt(pill.prompt)}
                className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 px-3 py-1.5 rounded-full hover:border-amber-400/50 transition-all cursor-pointer shadow-sm"
              >
                <span className="text-[#112A26] dark:text-amber-400">{pill.icon}</span>
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {/* Input Bar */}
        <div className="shrink-0 border-t border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 sm:px-8 py-3 max-w-full overflow-hidden">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendPrompt(input);
            }}
            className="max-w-3xl mx-auto flex items-center gap-2"
          >
            <div className="flex-1 relative min-w-0">
              <button
                type="button"
                onClick={() => showToast('Voice search active. Speak now...', 'info')}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-amber-500 transition-colors"
              >
                <Mic size={17} />
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask for an itinerary, hotels, or travel tips in BD..."
                className="w-full pl-10 pr-3 py-3 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl text-xs sm:text-sm text-gray-900 dark:text-white placeholder:text-gray-400 outline-none focus:ring-2 focus:ring-[#112A26] transition-all min-w-0"
              />
            </div>
            {isThinking ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                aria-label="Stop generating"
                className="bg-rose-600 hover:bg-rose-700 text-white p-3 rounded-2xl transition-all shadow-md shrink-0 cursor-pointer"
              >
                <Square size={17} className="fill-current" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send"
                className="bg-[#112A26] hover:bg-[#0D221E] text-amber-400 p-3 rounded-2xl transition-all shadow-md shrink-0 cursor-pointer disabled:opacity-40"
              >
                <Send size={17} />
              </button>
            )}
          </form>
        </div>

      </main>
    </div>
  );
}
