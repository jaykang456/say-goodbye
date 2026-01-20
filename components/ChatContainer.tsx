import { useState, useEffect, useRef } from 'react';
import { ChatMessage as ChatMessageType, ChatChoice, ReactionPrediction } from '@/lib/types/chat';
import { chatEngine } from '@/lib/chatEngine';
import { streamChat } from '@/lib/aiChatService';
import { ChatMessage } from './ChatMessage';
import { ChoiceButtons } from './ChoiceButtons';
import { ResultCard } from './ResultCard';
import { ChatInput } from './ChatInput';

interface AIMessage {
    role: 'user' | 'assistant';
    content: string;
}

// Helper to extract JSON array from potentially mixed content
// Helper to extract JSON array from potentially mixed content
function tryParseReactionsJson(text: string): ReactionPrediction[] | null {
    try {
        // 1. Try stripping markdown code blocks first
        const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();

        // 2. Try parsing the cleaned text directly
        try {
            const parsed = JSON.parse(cleanText);
            if (Array.isArray(parsed)) return parsed;
            if (typeof parsed === 'object' && parsed !== null) return [parsed]; // Handle single object
        } catch {
            // Continue to regex extraction
        }

        // 3. Try extracting JSON array/object from original text
        const arrayMatch = text.match(/\[[\s\S]*\]/);
        if (arrayMatch) {
            try {
                const parsed = JSON.parse(arrayMatch[0]);
                if (Array.isArray(parsed)) return parsed;
            } catch {
                // ignore
            }
        }

        // 4. Try extracting single JSON object if array failed
        const objectMatch = text.match(/\{[\s\S]*\}/);
        if (objectMatch) {
            try {
                const parsed = JSON.parse(objectMatch[0]);
                if (Array.isArray(parsed)) return parsed;
                if (typeof parsed === 'object' && parsed !== null) return [parsed];
            } catch {
                // ignore
            }
        }

    } catch (e) {
        console.error("JSON Parse Error:", e);
    }
    return null;
}

export function ChatContainer() {
    const [messages, setMessages] = useState<ChatMessageType[]>([]);
    const [aiMessages, setAiMessages] = useState<AIMessage[]>([]);
    const [isTyping, setIsTyping] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const initialMessage = chatEngine.getInitialMessage();
        setMessages([initialMessage]);
        setAiMessages([{ role: 'assistant', content: initialMessage.content }]);
    }, []);

    useEffect(() => {
        // Scroll to bottom when messages change
        if (scrollRef.current) {
            setTimeout(() => {
                if (scrollRef.current) {
                    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
                }
            }, 100);
        }
    }, [messages]);

    const handleChoiceSelect = (choice: ChatChoice) => {
        addUserMessageAndRespond(choice.label, choice.value);
    };

    const handleTextSubmit = (text: string) => {
        addUserMessageAndRespond(text);
    };

    const addUserMessageAndRespond = async (content: string, choiceValue?: string) => {
        const userMessage: ChatMessageType = {
            id: crypto.randomUUID(),
            role: 'user',
            content: content,
            timestamp: new Date(),
        };
        setMessages((prev) => [...prev, userMessage]);

        const newAiMessages: AIMessage[] = [...aiMessages, { role: 'user', content }];
        setAiMessages(newAiMessages);

        if (choiceValue === 'restart') {
            chatEngine.reset();
            setTimeout(() => {
                const initialMessage = chatEngine.getInitialMessage();
                setMessages([initialMessage]);
                setAiMessages([{ role: 'assistant', content: initialMessage.content }]);
            }, 500);
            return;
        }

        setIsTyping(true);

        // Process state update
        const { nextStep, state } = chatEngine.processUserInput(content, choiceValue);

        // Get the step message template
        const stepMessage = chatEngine.getStepMessage(nextStep);

        // Create placeholder message
        const placeholderMessage: ChatMessageType = {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: '',
            timestamp: new Date(),
            inputType: stepMessage?.inputType,
            inputPlaceholder: stepMessage?.inputPlaceholder,
            choices: stepMessage?.choices
        };

        setMessages((prev) => [...prev, placeholderMessage]);

        let accumulatedContent = '';

        // Determine request type
        let requestType: 'chat' | 'generate_message' | 'predict_reactions' = 'chat';
        if (nextStep === 'generate_message') {
            requestType = 'generate_message';
        } else if (nextStep === 'show_reactions') {
            requestType = 'predict_reactions';
        }

        try {
            await streamChat({
                messages: newAiMessages,
                type: requestType,
                context: state,
                onDelta: (delta) => {
                    accumulatedContent += delta;
                    setMessages((prev) => {
                        const updated = [...prev];
                        const lastIdx = updated.length - 1;
                        if (nextStep === 'generate_message') {
                            updated[lastIdx] = {
                                ...updated[lastIdx],
                                content: '말씀하신 상황과 요청을 바탕으로 이별 메시지를 작성했습니다.\n\n이 메시지는 참고용입니다. 본인의 말투나 상황에 맞게 일부 수정하셔도 됩니다.',
                                resultCard: {
                                    title: '이별 메시지',
                                    content: accumulatedContent
                                }
                            };
                        } else if (nextStep === 'show_reactions') {
                            // Try to parse as JSON for reactions
                            const parsed = tryParseReactionsJson(accumulatedContent);
                            if (parsed) {
                                updated[lastIdx] = {
                                    ...updated[lastIdx],
                                    content: '상대방의 예상 반응과 대응법입니다.',
                                    resultCard: {
                                        title: '예상 반응 및 대응 가이드',
                                        content: '',
                                        reactions: parsed
                                    }
                                };
                            } else {
                                // Still accumulating
                                updated[lastIdx] = {
                                    ...updated[lastIdx],
                                    content: accumulatedContent
                                };
                            }
                        } else {
                            // Regular chat - preserve inputType, choices from placeholder
                            updated[lastIdx] = {
                                ...updated[lastIdx],
                                content: accumulatedContent
                            };
                        }
                        return updated;
                    });
                },
                onDone: () => {
                    // Final update with AI message for history
                    setAiMessages((prev) => [...prev, { role: 'assistant', content: accumulatedContent }]);

                    // For reactions, try final parse
                    if (nextStep === 'show_reactions') {
                        const parsed = tryParseReactionsJson(accumulatedContent);
                        if (parsed) {
                            setMessages((prev) => {
                                const updated = [...prev];
                                const lastIdx = updated.length - 1;
                                updated[lastIdx] = {
                                    ...updated[lastIdx],
                                    content: '상대방의 예상 반응과 대응법입니다.',
                                    resultCard: {
                                        title: '예상 반응 및 대응 가이드',
                                        content: '',
                                        reactions: parsed
                                    }
                                };
                                return updated;
                            });
                        }
                    }

                    // For regular chat steps, ensure inputType and choices are applied after AI response
                    if (requestType === 'chat' && stepMessage) {
                        setMessages((prev) => {
                            const updated = [...prev];
                            const lastIdx = updated.length - 1;
                            updated[lastIdx] = {
                                ...updated[lastIdx],
                                inputType: stepMessage.inputType,
                                inputPlaceholder: stepMessage.inputPlaceholder,
                                choices: stepMessage.choices
                            };
                            return updated;
                        });
                    }

                    setIsTyping(false);
                },
                onError: (error) => {
                    console.error(error);
                    alert(error); // Replaced toast with alert
                    setIsTyping(false);
                    // Remove placeholder on error
                    setMessages((prev) => prev.slice(0, -1));
                }
            });
        } catch (error) {
            console.error('Chat error:', error);
            alert('오류가 발생했습니다. 다시 시도해주세요.'); // Replaced toast with alert
            setIsTyping(false);
            setMessages((prev) => prev.slice(0, -1));
        }
    };

    const lastMessage = messages[messages.length - 1];
    const inputType = lastMessage?.inputType;
    const showChoices = lastMessage?.role === 'assistant' && lastMessage.choices && !isTyping && (inputType === 'choice' || inputType === 'both');
    const showTextInput = lastMessage?.role === 'assistant' && !isTyping && (inputType === 'text' || inputType === 'both');

    return (
        <div className="flex flex-col h-full w-full">
            <div className="flex-1 overflow-y-auto px-4 relative" ref={scrollRef}>
                <div className="py-6 space-y-3 w-full max-w-full overflow-x-hidden">
                    {messages.map((message) => (
                        <div key={message.id}>
                            <ChatMessage message={message} />
                            {message.resultCard && <ResultCard card={message.resultCard} />}
                        </div>
                    ))}

                    {isTyping && !messages[messages.length - 1]?.content && (
                        <div className="flex justify-start mb-4">
                            <div className="bg-card rounded-2xl rounded-bl-md px-4 py-3 border border-border/50">
                                <div className="flex space-x-1.5">
                                    <div className="w-1.5 h-1.5 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                    <div className="w-1.5 h-1.5 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                    <div className="w-1.5 h-1.5 bg-muted-foreground/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="border-t border-border/30 bg-background/80 backdrop-blur-sm p-4 space-y-3">
                {showChoices && lastMessage.choices && (
                    <ChoiceButtons
                        choices={lastMessage.choices}
                        onSelect={handleChoiceSelect}
                        disabled={isTyping}
                    />
                )}

                {showTextInput && (
                    <ChatInput
                        placeholder={lastMessage.inputPlaceholder}
                        onSubmit={handleTextSubmit}
                        disabled={isTyping}
                    />
                )}
            </div>
        </div>
    );
}
