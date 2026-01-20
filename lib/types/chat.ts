export type ChatStep =
    | 'greeting'
    | 'ask_situation'
    | 'ask_reason'
    | 'ask_partner_type'
    | 'ask_partner_detail'
    | 'ask_tone'
    | 'ask_reason_type'
    | 'ask_excuse_detail'
    | 'ask_final_request'
    | 'generate_message'
    | 'show_reactions';

export interface ChatChoice {
    id: string;
    label: string;
    value: string;
}

export interface ChatMessage {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    inputType?: 'text' | 'choice' | 'both';
    inputPlaceholder?: string;
    choices?: ChatChoice[];
    resultCard?: ResultCard;
}

export interface ReactionPrediction {
    type: string;
    message: string;
    response: string;
}

export interface ResultCard {
    title: string;
    content: string;
    reactions?: ReactionPrediction[];
}

export interface ConversationState {
    step: ChatStep;
    situation: string;
    reason: string;
    partnerType: string;
    partnerDetail: string;
    tone: string;
    reasonType: string;
    excuseDetail: string;
    finalRequest: string;
}
