"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { motion, AnimatePresence } from "framer-motion";
import { generateBreakupMessage, ChatContext } from "@/lib/openai";
import { Copy, RefreshCw, Send, Settings, Sparkles } from "lucide-react";

type Message = {
    id: string;
    role: "bot" | "user";
    content: string;
    type?: "text" | "result";
};

type Step = "setup" | "intro" | "listening" | "duration" | "personality" | "tone" | "generating" | "completed";

// Pre-defined options for Q&A chips
const DURATION_OPTIONS = ["3개월 미만", "6개월~1년", "1년~3년", "3년 이상", "썸/초기"];
const PERSONALITY_OPTIONS = ["감수성이 풍부함", "논리적/이성적", "자존심이 강함", "회피형", "다혈질"];
const TONE_OPTIONS = ["정중하고 단호하게", "최대한 부드럽게", "담백하고 짧게", "여지를 주지 않게"];

export function ChatInterface() {
    // Initialize with env var if available so user sees it
    const [apiKey, setApiKey] = useState(process.env.NEXT_PUBLIC_OPENAI_API_KEY || "");
    const [step, setStep] = useState<Step>("setup");
    const [messages, setMessages] = useState<Message[]>([]);
    const [inputValue, setInputValue] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    // Context to send to Gemini
    const [chatContext, setChatContext] = useState<ChatContext>({
        situation: "",
        details: {}
    });

    // Auto-scroll to bottom
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollIntoView({ behavior: "smooth" });
        }
    }, [messages, step]);

    // Initial greeting when entering 'intro' step
    useEffect(() => {
        if (step === "intro") {
            addBotMessage("안녕하세요. 이별 상담 전문가입니다.\n\n지금 어떤 상황인지, 어떤 마음으로 헤어짐을 고민하고 계신지 편하게 이야기해 주세요.");
        }
    }, [step]);

    const addBotMessage = (content: string, type: "text" | "result" = "text") => {
        setMessages(prev => [...prev, { id: Date.now().toString(), role: "bot", content, type }]);
    };

    const addUserMessage = (content: string) => {
        setMessages(prev => [...prev, { id: Date.now().toString(), role: "user", content }]);
    };

    const handleSetup = () => {
        if (!apiKey.trim()) return;
        // setGeminiApiKey(apiKey); // No longer needed, passed explicitly
        addBotMessage("API 키가 설정되었습니다.");
        setStep("intro");
    };

    const handleInputSubmit = async () => {
        if (!inputValue.trim()) return;

        const currentInput = inputValue;
        setInputValue("");
        addUserMessage(currentInput);

        // Finite State Machine for Conversation Flow
        switch (step) {
            case "intro":
                setChatContext(prev => ({ ...prev, situation: currentInput }));
                setTimeout(() => {
                    addBotMessage("저런, 마음이 많이 복잡하시겠군요.\n\n더 나은 메시지를 위해 몇 가지 질문을 드릴게요.\n두 분은 얼마나 만나셨나요?");
                    setStep("duration");
                }, 800);
                break;

            // Fallback for manual text input during chip stages (optional)
            default:
                break;
        }
    };

    const handleOptionSelect = (option: string) => {
        addUserMessage(option);

        switch (step) {
            case "duration":
                setChatContext(prev => ({ ...prev, details: { ...prev.details, relationDuration: option } }));
                setTimeout(() => {
                    addBotMessage("그렇군요. 상대방의 성향은 어떤 편인가요?");
                    setStep("personality");
                }, 600);
                break;

            case "personality":
                setChatContext(prev => ({ ...prev, details: { ...prev.details, partnerPersonality: option } }));
                setTimeout(() => {
                    addBotMessage("마지막으로, 메시지에 담고 싶은 분위기(톤)를 선택해 주세요.");
                    setStep("tone");
                }, 600);
                break;

            case "tone":
                setChatContext(prev => ({ ...prev, details: { ...prev.details, tone: option } }));
                setStep("generating");
                generateMessage(option); // Pass latest tone
                break;
        }
    };

    const generateMessage = async (tone: string) => {
        setIsLoading(true);
        addBotMessage("잠시만 기다려주세요. 상황을 분석하여 메시지를 작성 중입니다...");

        try {
            // Ensure context is updated with the latest selection
            const fullContext = {
                ...chatContext,
                details: { ...chatContext.details, tone }
            };

            const generatedText = await generateBreakupMessage(fullContext, apiKey);
            setIsLoading(false);
            setStep("completed");
            addBotMessage(generatedText, "result");

            // Post-message guide
            setTimeout(() => {
                addBotMessage("메시지를 보낸 후에는 상대방의 반응에 일희일비하지 않는 것이 중요합니다. 이 메시지는 당신의 확실한 의사를 전달하는 데 초점이 맞춰져 있습니다.");
            }, 1500);

        } catch (error) {
            setIsLoading(false);
            addBotMessage("죄송합니다. 메시지 생성 중 문제가 발생했습니다. 다시 시도해 주세요.");
            setStep("tone"); // Go back to tone selection to retry
        }
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        alert("메시지가 복사되었습니다.");
    };

    const restart = () => {
        setMessages([]);
        setStep("intro");
        setChatContext({ situation: "", details: {} });
    };

    return (
        <div className="flex flex-col h-full max-h-[80vh]">
            {/* Header / Config */}
            {step === "setup" && (
                <Card className="m-4 border-slate-200 dark:border-slate-800 shadow-sm">
                    <CardHeader>
                        <CardTitle className="text-lg">설정</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <p className="text-sm text-slate-500">OpenAI API 키를 입력해주세요.</p>
                        <Input
                            placeholder="Enter OpenAI API Key"
                            type="password"
                            value={apiKey}
                            onChange={(e) => setApiKey(e.target.value)}
                        />
                    </CardContent>
                    <CardFooter>
                        <Button onClick={handleSetup} className="w-full" disabled={!apiKey}>시작하기</Button>
                    </CardFooter>
                </Card>
            )}

            {/* Chat Area */}
            {step !== "setup" && (
                <>
                    <ScrollArea className="flex-1 p-4">
                        <div className="space-y-6 pb-4">
                            {messages.map((msg) => (
                                <motion.div
                                    key={msg.id}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                                >
                                    <div
                                        className={`max-w-[85%] rounded-2xl p-4 text-sm leading-relaxed whitespace-pre-wrap ${msg.role === "user"
                                            ? "bg-slate-900 text-white rounded-tr-none"
                                            : msg.type === "result"
                                                ? "w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md"
                                                : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-none"
                                            }`}
                                    >
                                        {msg.type === "result" ? (
                                            <div className="space-y-4">
                                                <div className="flex items-center justify-between border-b pb-2 mb-2 border-slate-100 dark:border-slate-700">
                                                    <span className="font-semibold flex items-center gap-2">
                                                        <Sparkles className="w-4 h-4 text-purple-500" />
                                                        제안 메시지
                                                    </span>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => copyToClipboard(msg.content)}>
                                                        <Copy className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                                <p className="text-base font-medium text-slate-700 dark:text-slate-200">{msg.content}</p>
                                            </div>
                                        ) : (
                                            msg.content
                                        )}
                                    </div>
                                </motion.div>
                            ))}

                            {isLoading && (
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
                                    <div className="bg-slate-100 dark:bg-slate-800 rounded-2xl rounded-tl-none p-4 flex items-center gap-2">
                                        <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                                        <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                                        <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                                    </div>
                                </motion.div>
                            )}
                            <div ref={scrollRef} />
                        </div>
                    </ScrollArea>

                    {/* Input Area */}
                    <div className="p-4 bg-white dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800">
                        {/* Chips for Selection Steps */}
                        {step === "duration" && (
                            <div className="flex flex-wrap gap-2 mb-2">
                                {DURATION_OPTIONS.map(opt => (
                                    <Badge
                                        key={opt}
                                        variant="secondary"
                                        className="cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 py-2 px-3 text-sm font-normal"
                                        onClick={() => handleOptionSelect(opt)}
                                    >
                                        {opt}
                                    </Badge>
                                ))}
                            </div>
                        )}

                        {step === "personality" && (
                            <div className="flex flex-wrap gap-2 mb-2">
                                {PERSONALITY_OPTIONS.map(opt => (
                                    <Badge
                                        key={opt}
                                        variant="secondary"
                                        className="cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 py-2 px-3 text-sm font-normal"
                                        onClick={() => handleOptionSelect(opt)}
                                    >
                                        {opt}
                                    </Badge>
                                ))}
                            </div>
                        )}

                        {step === "tone" && (
                            <div className="flex flex-wrap gap-2 mb-2">
                                {TONE_OPTIONS.map(opt => (
                                    <Badge
                                        key={opt}
                                        variant="secondary"
                                        className="cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700 py-2 px-3 text-sm font-normal"
                                        onClick={() => handleOptionSelect(opt)}
                                    >
                                        {opt}
                                    </Badge>
                                ))}
                            </div>
                        )}

                        {/* Input Field */}
                        {step === "completed" ? (
                            <Button onClick={restart} className="w-full h-12 rounded-full gap-2" variant="outline">
                                <RefreshCw className="w-4 h-4" />
                                새로운 상담 시작하기
                            </Button>
                        ) : (step === "intro" || step === "listening") ? (
                            <div className="flex items-end gap-2">
                                <Textarea
                                    value={inputValue}
                                    onChange={(e) => setInputValue(e.target.value)}
                                    placeholder="메시지를 입력하세요..."
                                    className="min-h-[48px] max-h-32 resize-none rounded-xl"
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" && !e.shiftKey) {
                                            e.preventDefault();
                                            handleInputSubmit();
                                        }
                                    }}
                                />
                                <Button
                                    onClick={handleInputSubmit}
                                    disabled={!inputValue.trim() || isLoading}
                                    size="icon"
                                    className="h-12 w-12 rounded-full shrink-0"
                                >
                                    <Send className="w-5 h-5" />
                                </Button>
                            </div>
                        ) : (
                            <div className="h-12 flex items-center justify-center text-sm text-slate-400">
                                {isLoading ? "답변 생성 중..." : "옵션을 선택해주세요"}
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
