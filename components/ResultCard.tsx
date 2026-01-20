import { ResultCard as ResultCardType } from '@/lib/types/chat';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Copy, Check } from 'lucide-react';
import { useState } from 'react';

interface ResultCardProps {
    card: ResultCardType;
}

export function ResultCard({ card }: ResultCardProps) {
    const [copied, setCopied] = useState<string | null>(null);

    const handleCopy = async (text: string, id: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(id);
            // Removed toast for simplicity as sonner/use-toast might not be configured
            setTimeout(() => setCopied(null), 2000);
        } catch {
            // ignore error
        }
    };

    return (
        <Card className="my-4 mx-2 bg-card border-border/50">
            <CardHeader className="pb-3">
                <CardTitle className="text-base font-medium tracking-tight">{card.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {card.content && (
                    <div className="relative">
                        <div
                            className="bg-muted/30 rounded-lg p-4 pr-12 text-sm leading-relaxed whitespace-pre-wrap border border-border/30"
                            style={{ wordBreak: 'break-all', overflowWrap: 'anywhere' }}
                        >
                            {card.content}
                        </div>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="absolute top-2 right-2 h-8 w-8 hover:bg-muted"
                            onClick={() => handleCopy(card.content, 'main')}
                        >
                            {copied === 'main' ? (
                                <Check className="h-4 w-4 text-primary" />
                            ) : (
                                <Copy className="h-4 w-4 text-muted-foreground" />
                            )}
                        </Button>
                    </div>
                )}

                {card.reactions && card.reactions.length > 0 && (
                    <div className="space-y-3">
                        {card.reactions.map((reaction, index) => (
                            <div
                                key={index}
                                className="border border-border/30 rounded-lg p-4 space-y-3"
                            >
                                <div className="font-medium text-sm">
                                    {reaction.type}
                                </div>
                                <div
                                    className="bg-muted/20 rounded-lg p-3 text-sm text-muted-foreground border-l-2 border-muted-foreground/20"
                                    style={{ wordBreak: 'break-all', overflowWrap: 'anywhere' }}
                                >
                                    "{reaction.message}"
                                </div>
                                <div className="relative">
                                    <div
                                        className="bg-muted/30 rounded-lg p-3 pr-10 text-sm border border-border/30"
                                        style={{ wordBreak: 'break-all', overflowWrap: 'anywhere' }}
                                    >
                                        <span className="font-medium">대응:</span>{' '}
                                        {reaction.response}
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="absolute top-1.5 right-1.5 h-7 w-7 hover:bg-muted"
                                        onClick={() => handleCopy(reaction.response, `reaction-${index}`)}
                                    >
                                        {copied === `reaction-${index}` ? (
                                            <Check className="h-3.5 w-3.5 text-primary" />
                                        ) : (
                                            <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                                        )}
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
