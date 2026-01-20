import { ChatChoice } from '@/lib/types/chat';
import { Button } from '@/components/ui/button';

interface ChoiceButtonsProps {
    choices: ChatChoice[];
    onSelect: (choice: ChatChoice) => void;
    disabled?: boolean;
}

export function ChoiceButtons({ choices, onSelect, disabled }: ChoiceButtonsProps) {
    return (
        <div className="flex flex-wrap gap-2">
            {choices.map((choice) => (
                <Button
                    key={choice.id}
                    variant="outline"
                    size="sm"
                    onClick={() => onSelect(choice)}
                    disabled={disabled}
                    className="rounded-full border-border hover:bg-muted hover:border-primary/30 transition-all text-sm font-normal"
                >
                    {choice.label}
                </Button>
            ))}
        </div>
    );
}
