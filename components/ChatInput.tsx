import { useState, KeyboardEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ArrowUp } from 'lucide-react';

interface ChatInputProps {
    placeholder?: string;
    onSubmit: (text: string) => void;
    disabled?: boolean;
}

export function ChatInput({ placeholder, onSubmit, disabled }: ChatInputProps) {
    const [text, setText] = useState('');

    const handleSubmit = () => {
        const trimmed = text.trim();
        if (trimmed && !disabled) {
            onSubmit(trimmed);
            setText('');
        }
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit();
        }
    };

    return (
        <div className="flex gap-2 items-end">
            <Textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={placeholder || '메시지를 입력하세요...'}
                disabled={disabled}
                className="min-h-[44px] max-h-[120px] resize-none bg-muted/50 border-border/50 focus:border-primary/30 rounded-xl text-base"
                rows={1}
            />
            <Button
                onClick={handleSubmit}
                disabled={!text.trim() || disabled}
                size="icon"
                className="h-11 w-11 rounded-xl shrink-0"
            >
                <ArrowUp className="h-5 w-5" />
            </Button>
        </div>
    );
}
