import { ConversationState } from './types/chat';

const CHAT_URL = '/api/chat';

interface Message {
    role: 'user' | 'assistant';
    content: string;
}

interface StreamChatParams {
    messages: Message[];
    type?: 'chat' | 'generate_message' | 'predict_reactions';
    context?: Partial<ConversationState>;
    onDelta: (text: string) => void;
    onDone: () => void;
    onError: (error: string) => void;
}

export async function streamChat({
    messages,
    type = 'chat',
    context,
    onDelta,
    onDone,
    onError,
}: StreamChatParams): Promise<void> {
    try {
        const response = await fetch(CHAT_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ messages, type, context }),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ error: response.statusText }));
            throw new Error(errorData.error || `오류가 발생했습니다: ${response.status}`);
        }

        const text = await response.text();

        // Simulate streaming for UX consistency
        const chunkSize = 5;
        let currentIdx = 0;

        // If text is empty, just finish
        if (!text) {
            onDone();
            return;
        }

        const interval = setInterval(() => {
            if (currentIdx >= text.length) {
                clearInterval(interval);
                onDone();
                return;
            }

            const chunk = text.slice(currentIdx, currentIdx + chunkSize);
            onDelta(chunk);
            currentIdx += chunkSize;
        }, 10);

    } catch (error) {
        console.error('Stream chat error:', error);
        onError(error instanceof Error ? error.message : '네트워크 오류가 발생했습니다.');
    }
}
