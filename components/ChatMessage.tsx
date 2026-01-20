import { ChatMessage as ChatMessageType } from '@/lib/types/chat';
import { cn } from '@/lib/utils';
import { ResultCard } from './ResultCard';

interface ChatMessageProps {
    message: ChatMessageType;
}

export function ChatMessage({ message }: ChatMessageProps) {
    const isUser = message.role === 'user';

    return (
        <div className={cn('flex mb-3', isUser ? 'justify-end' : 'justify-start')}>
            <div
                className={cn(
                    'max-w-[85%] w-fit min-w-0 overflow-hidden rounded-2xl px-4 py-3 text-sm leading-relaxed break-all',
                    isUser
                        ? 'bg-primary text-primary-foreground rounded-br-md'
                        : 'bg-card border border-border/50 rounded-bl-md'
                )}
                style={{ wordBreak: 'break-all', overflowWrap: 'anywhere' }}
            >
                <p className="whitespace-pre-wrap">{message.content}</p>
            </div>
        </div>
    );
}
