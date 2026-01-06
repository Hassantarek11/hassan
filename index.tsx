import React, { useState, useRef, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI, Type } from "@google/genai";
import { 
  User, 
  Send, 
  Image as ImageIcon, 
  MessageSquare, 
  Sparkles, 
  Clock, 
  RefreshCw,
  Cpu,
  Palette,
  Sun,
  Moon
} from 'lucide-react';

const App = () => {
  const [activeTab, setActiveTab] = useState<'chat' | 'image'>('chat');
  const [chatInput, setChatInput] = useState('');
  const [imagePrompt, setImagePrompt] = useState('');
  const [messages, setMessages] = useState<{role: 'user' | 'ai', text: string}[]>([]);
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString('ar-EG'));
  
  // نظام حفظ الاسم
  const [userName, setUserName] = useState<string | null>(() => localStorage.getItem('hassan_user_name'));
  const [isAwaitingName, setIsAwaitingName] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString('ar-EG'));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const themeClasses = isDarkMode 
    ? {
        body: "bg-[#0f172a] text-white",
        bgGradient: "radial-gradient(circle at top left, #1e1b4b, #0f172a)",
        glass: "bg-white/5 border-white/10 text-white",
        input: "bg-white/5 border-white/10 text-white placeholder-indigo-300/50",
        sidebarItem: "text-indigo-200 hover:bg-white/10",
        footer: "text-indigo-300/40",
        msgUser: "bg-indigo-600 text-white",
        msgAi: "bg-white/10 text-indigo-50 border-white/5"
      }
    : {
        body: "bg-slate-50 text-slate-900",
        bgGradient: "radial-gradient(circle at top left, #e0e7ff, #f8fafc)",
        glass: "bg-white/70 border-slate-200 text-slate-800 shadow-sm",
        input: "bg-slate-100 border-slate-200 text-slate-900 placeholder-slate-400",
        sidebarItem: "text-slate-600 hover:bg-slate-200",
        footer: "text-slate-400",
        msgUser: "bg-indigo-600 text-white shadow-md",
        msgAi: "bg-white text-slate-800 border-slate-100 shadow-sm"
      };

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;
    
    const currentInput = chatInput.trim();
    const newUserMessage = { role: 'user' as const, text: currentInput };
    setMessages(prev => [...prev, newUserMessage]);
    setChatInput('');

    // المنطق الجديد للتعرف على الاسم
    if (!userName && !isAwaitingName) {
      setIsLoading(true);
      setTimeout(() => {
        setMessages(prev => [...prev, { 
          role: 'ai', 
          text: 'مرحباً بك في عالم حسن الذكي! يسعدني جداً تواصلك. قبل أن نبدأ، حابب أتعرف باسم حضرتك؟' 
        }]);
        setIsAwaitingName(true);
        setIsLoading(false);
      }, 600);
      return;
    }

    if (isAwaitingName) {
      setIsLoading(true);
      setTimeout(() => {
        const name = currentInput;
        setUserName(name);
        localStorage.setItem('hassan_user_name', name);
        setIsAwaitingName(false);
        setMessages(prev => [...prev, { 
          role: 'ai', 
          text: `أهلاً بك يا ${name}! تشرفت بمعرفتك جداً. أنا مساعد "حسن" الذكي، كيف يمكنني أن أخدمك اليوم؟` 
        }]);
        setIsLoading(false);
      }, 600);
      return;
    }

    // الدردشة العادية بعد معرفة الاسم
    setIsLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: currentInput,
        config: {
          systemInstruction: `أنت المساعد الشخصي الذكي في "عالم حسن الذكي". الشخص الذي تحادثه الآن اسمه "${userName}". كن ودوداً جداً، ومبدعاً، وناده باسمه من حين لآخر. تحدث دائماً باللغة العربية بأسلوب راقٍ وجذاب.`,
        }
      });
      
      const aiResponse = { role: 'ai' as const, text: response.text || `عذراً يا ${userName}، لم أستطع فهم ذلك.` };
      setMessages(prev => [...prev, aiResponse]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'ai', text: 'حدث خطأ في الاتصال، يرجى المحاولة لاحقاً.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateImage = async () => {
    if (!imagePrompt.trim()) return;
    
    setIsLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: imagePrompt }]
        },
        config: {
          imageConfig: {
            aspectRatio: "1:1"
          }
        }
      });

      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          const base64Data = part.inlineData.data;
          setGeneratedImages(prev => [`data:image/png;base64,${base64Data}`, ...prev]);
        }
      }
    } catch (error) {
      console.error(error);
      alert('عذراً، لم أتمكن من توليد الصورة. جرب وصفاً مختلفاً.');
    } finally {
      setIsLoading(false);
    }
  };

  const resetUser = () => {
    localStorage.removeItem('hassan_user_name');
    setUserName(null);
    setIsAwaitingName(false);
    setMessages([]);
  };

  return (
    <div 
      className={`min-h-screen transition-colors duration-500 ${themeClasses.body}`} 
      style={{ backgroundImage: themeClasses.bgGradient }}
    >
      <div className="max-w-6xl mx-auto px-4 py-6 md:py-10 flex flex-col min-h-screen">
        
        {/* Header Section */}
        <header className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
          <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-start">
            <div className="flex items-center gap-4">
              <div className="p-3 md:p-4 bg-indigo-600 rounded-2xl shadow-lg glow">
                <User size={24} className="text-white md:w-8 md:h-8" />
              </div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-wide">عالم حسن الذكي</h1>
            </div>
            
            <button 
              onClick={() => setIsDarkMode(!isDarkMode)}
              className={`p-3 rounded-xl glass md:hidden ${isDarkMode ? 'text-yellow-400' : 'text-indigo-600'}`}
            >
              {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </div>

          <div className="flex items-center gap-4 w-full md:w-auto">
            <div className={`glass flex-grow md:flex-initial px-4 md:px-6 py-2 md:py-3 flex items-center justify-center gap-3 ${themeClasses.glass}`}>
              <Clock size={18} className="text-indigo-500" />
              <span className="text-lg md:text-xl font-medium">{currentTime}</span>
            </div>
            <button 
              onClick={() => setIsDarkMode(!isDarkMode)}
              className={`hidden md:flex p-3 rounded-xl glass transition-transform hover:scale-110 ${themeClasses.glass} ${isDarkMode ? 'text-yellow-400' : 'text-indigo-600'}`}
              title={isDarkMode ? "الوضع المضيء" : "الوضع المظلم"}
            >
              {isDarkMode ? <Sun size={24} /> : <Moon size={24} />}
            </button>
          </div>
        </header>

        {/* Main Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-grow">
          
          {/* Sidebar / Navigation */}
          <aside className="lg:col-span-1 flex flex-row lg:flex-col gap-3 overflow-x-auto pb-2 lg:pb-0 scrollbar-hide">
            <button 
              onClick={() => setActiveTab('chat')}
              className={`flex-1 lg:flex-none flex items-center justify-center lg:justify-start gap-3 p-4 md:p-5 rounded-2xl transition-all whitespace-nowrap ${activeTab === 'chat' ? 'bg-indigo-600 text-white glow' : `glass ${themeClasses.sidebarItem}`}`}
            >
              <MessageSquare size={22} />
              <span className="text-md md:text-lg font-bold">الدردشة</span>
            </button>
            
            <button 
              onClick={() => setActiveTab('image')}
              className={`flex-1 lg:flex-none flex items-center justify-center lg:justify-start gap-3 p-4 md:p-5 rounded-2xl transition-all whitespace-nowrap ${activeTab === 'image' ? 'bg-indigo-600 text-white glow' : `glass ${themeClasses.sidebarItem}`}`}
            >
              <Palette size={22} />
              <span className="text-md md:text-lg font-bold">استوديو الصور</span>
            </button>

            <div className={`hidden lg:block mt-auto glass p-6 ${themeClasses.glass}`}>
              <h3 className="text-indigo-500 font-bold mb-2 flex items-center gap-2">
                <Cpu size={18} /> حالة النظام
              </h3>
              <div className="text-sm flex justify-between opacity-80">
                <span>المستخدم:</span>
                <span className="text-indigo-400 font-bold truncate max-w-[100px]">{userName || 'غير معروف'}</span>
              </div>
              <button 
                onClick={resetUser}
                className="mt-4 text-xs text-red-400 hover:text-red-300 transition-colors w-full text-right"
              >
                إعادة ضبط البيانات
              </button>
            </div>
          </aside>

          {/* Workspace Area */}
          <main className="lg:col-span-3 flex flex-col gap-6">
            {activeTab === 'chat' ? (
              <div className={`glass flex flex-col chat-height overflow-hidden ${themeClasses.glass}`}>
                <div className="p-4 md:p-6 border-b border-black/5 flex justify-between items-center">
                  <h2 className="text-lg md:text-xl font-bold flex items-center gap-2">
                    <MessageSquare className="text-indigo-500" /> 
                    {userName ? `مرحباً يا ${userName}` : 'مساعد حسن الذكي'}
                  </h2>
                  <button onClick={() => setMessages([])} className="text-indigo-500 hover:text-indigo-400 transition-colors p-2">
                    <RefreshCw size={18} />
                  </button>
                </div>
                
                <div className="flex-grow overflow-y-auto p-4 md:p-6 space-y-4">
                  {messages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
                      <Sparkles size={50} className="mb-4" />
                      <p className="text-sm md:text-base">
                        {userName ? `أهلاً بك مجدداً يا ${userName}! كيف يمكنني مساعدتك اليوم؟` : 'أهلاً بك! ابدأ الكتابة لنتعرف عليك.'}
                      </p>
                    </div>
                  )}
                  {messages.map((msg, i) => (
                    <div key={i} className={`flex ${msg.role === 'user' ? 'justify-start' : 'justify-end'}`}>
                      <div className={`max-w-[85%] md:max-w-[75%] p-3 md:p-4 rounded-2xl shadow-sm ${msg.role === 'user' ? `${themeClasses.msgUser} rounded-tr-none` : `${themeClasses.msgAi} rounded-tl-none`}`}>
                        <p className="text-sm md:text-base whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                      </div>
                    </div>
                  ))}
                  {isLoading && (
                    <div className="flex justify-end">
                      <div className={`p-3 md:p-4 rounded-2xl animate-pulse text-sm opacity-60 ${themeClasses.msgAi}`}>جاري المعالجة...</div>
                    </div>
                  )}
                </div>

                <div className="p-4 md:p-6 border-t border-black/5 flex gap-2 md:gap-4">
                  <input 
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder={isAwaitingName ? "اكتب اسمك هنا..." : "اكتب رسالتك هنا..."}
                    className={`flex-grow rounded-xl px-4 py-2 md:py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-sm md:text-base ${themeClasses.input}`}
                  />
                  <button 
                    onClick={handleSendMessage}
                    disabled={isLoading}
                    className="bg-indigo-600 p-2 md:p-3 rounded-xl hover:bg-indigo-500 text-white transition-all shadow-lg active:scale-95 disabled:opacity-50"
                  >
                    <Send size={20} className="md:w-6 md:h-6" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-6">
                <div className={`glass p-4 md:p-6 ${themeClasses.glass}`}>
                  <h2 className="text-lg md:text-xl font-bold mb-4 flex items-center gap-2">
                    <Palette className="text-indigo-500" /> ابتكار الصور
                  </h2>
                  <div className="flex flex-col md:flex-row gap-3">
                    <input 
                      type="text"
                      value={imagePrompt}
                      onChange={(e) => setImagePrompt(e.target.value)}
                      placeholder="صف الصورة التي تريدها..."
                      className={`flex-grow rounded-xl px-4 py-2 md:py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-sm md:text-base ${themeClasses.input}`}
                    />
                    <button 
                      onClick={handleGenerateImage}
                      disabled={isLoading}
                      className="bg-indigo-600 px-6 py-2 md:py-3 rounded-xl hover:bg-indigo-500 text-white transition-all shadow-lg flex items-center justify-center gap-2 disabled:opacity-50 font-bold active:scale-95"
                    >
                      {isLoading ? <RefreshCw className="animate-spin" size={20} /> : <ImageIcon size={20} />}
                      <span>توليد</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 overflow-y-auto max-h-[500px] p-1 pb-10">
                  {generatedImages.length === 0 && !isLoading && (
                    <div className={`col-span-full h-32 flex items-center justify-center glass border-dashed opacity-40 text-sm ${themeClasses.glass}`}>
                      المعرض فارغ حالياً.
                    </div>
                  )}
                  {generatedImages.map((src, i) => (
                    <div key={i} className={`glass overflow-hidden group relative rounded-xl shadow-sm ${themeClasses.glass}`}>
                      <img src={src} alt="Art" className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <a 
                          href={src} 
                          download={`hassan-art-${i}.png`}
                          className="bg-white text-indigo-900 px-3 py-1 rounded-lg text-xs font-bold shadow-lg"
                        >
                          تحميل
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </main>
        </div>
        
        <footer className={`mt-auto pt-8 pb-4 text-center text-xs md:text-sm ${themeClasses.footer}`}>
          جميع الحقوق محفوظة لـ حسن &copy; {new Date().getFullYear()}
        </footer>
      </div>
    </div>
  );
};

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(<App />);
}