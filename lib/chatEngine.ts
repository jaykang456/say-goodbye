import { ChatMessage, ChatStep, ConversationState } from './types/chat';

export class ChatEngine {
    private state: ConversationState = {
        step: 'greeting',
        situation: '',
        reason: '',
        partnerType: '',
        partnerDetail: '',
        tone: '',
        reasonType: '',
        excuseDetail: '',
        finalRequest: ''
    };

    getState(): ConversationState {
        return { ...this.state };
    }

    getInitialMessage(): ChatMessage {
        return {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: '안녕하세요. 이별 상담을 도와드리는 전문 상담사입니다.\n\n이별은 쉬운 결정이 아닙니다. 상대방도, 자신도 상처받지 않으면서 관계를 정리하려면 말 한마디의 무게가 다릅니다.\n\n저는 심리학적 관점에서 감정을 정리하고, 상황에 맞는 표현을 찾아드리겠습니다. 공격이나 책임 전가 없이, 명확하면서도 배려 있는 이별을 함께 준비해보겠습니다.\n\n먼저, 지금 상황을 자유롭게 설명해주세요.\n연애 기간, 현재 관계 상태, 이별을 고민하게 된 계기 등을 편하게 적어주시면 됩니다.',
            timestamp: new Date(),
            inputType: 'text',
            inputPlaceholder: '예: 2년 반 사귄 연인인데, 최근 몇 달간 대화가 줄고 만나도 어색해졌어요. 저는 이미 마음이 정리됐는데 상대는 모르는 것 같아요...'
        };
    }

    processUserInput(input: string, choiceValue?: string): { nextStep: ChatStep; state: ConversationState } {
        const userInput = choiceValue || input;

        switch (this.state.step) {
            case 'greeting':
                return this.handleSituationInput(input);
            case 'ask_situation':
                return this.handleSituationInput(input);
            case 'ask_reason':
                return this.handleReasonSelection(userInput, input);
            case 'ask_partner_type':
                return this.handlePartnerTypeSelection(userInput, input);
            case 'ask_partner_detail':
                return this.handlePartnerDetailInput(input);
            case 'ask_tone':
                return this.handleToneSelection(userInput);
            case 'ask_reason_type':
                return this.handleReasonTypeSelection(userInput);
            case 'ask_excuse_detail':
                return this.handleExcuseDetailInput(input);
            case 'ask_final_request':
                return this.handleFinalRequestInput(input);
            case 'generate_message':
                this.state.step = 'show_reactions';
                return { nextStep: 'show_reactions', state: this.getState() };
            case 'show_reactions':
                // User wants to restart, reset the engine
                this.reset();
                return { nextStep: 'greeting', state: this.getState() };
            default:
                this.reset();
                return { nextStep: 'greeting', state: this.getState() };
        }
    }

    private handleSituationInput(situation: string): { nextStep: ChatStep; state: ConversationState } {
        this.state.situation = situation;
        this.state.step = 'ask_reason';
        return { nextStep: 'ask_reason', state: this.getState() };
    }

    private handleReasonSelection(reason: string, rawInput: string): { nextStep: ChatStep; state: ConversationState } {
        if (reason === rawInput) {
            this.state.reason = 'custom';
            this.state.situation += `\n[이별 이유] ${rawInput}`;
        } else {
            this.state.reason = reason;
        }
        this.state.step = 'ask_partner_type';
        return { nextStep: 'ask_partner_type', state: this.getState() };
    }

    private handlePartnerTypeSelection(partnerType: string, rawInput: string): { nextStep: ChatStep; state: ConversationState } {
        if (partnerType === rawInput) {
            this.state.partnerType = 'custom';
            this.state.partnerDetail = rawInput;
        } else {
            this.state.partnerType = partnerType;
        }
        this.state.step = 'ask_partner_detail';
        return { nextStep: 'ask_partner_detail', state: this.getState() };
    }

    private handlePartnerDetailInput(detail: string): { nextStep: ChatStep; state: ConversationState } {
        if (detail !== 'skip' && detail.trim()) {
            this.state.partnerDetail = (this.state.partnerDetail ? this.state.partnerDetail + '\n' : '') + detail;
        }
        this.state.step = 'ask_tone';
        return { nextStep: 'ask_tone', state: this.getState() };
    }

    private handleToneSelection(tone: string): { nextStep: ChatStep; state: ConversationState } {
        this.state.tone = tone;
        this.state.step = 'ask_reason_type';
        return { nextStep: 'ask_reason_type', state: this.getState() };
    }

    private handleReasonTypeSelection(reasonType: string): { nextStep: ChatStep; state: ConversationState } {
        this.state.reasonType = reasonType;
        if (reasonType === 'excuse') {
            this.state.step = 'ask_excuse_detail';
            return { nextStep: 'ask_excuse_detail', state: this.getState() };
        } else {
            this.state.step = 'ask_final_request';
            return { nextStep: 'ask_final_request', state: this.getState() };
        }
    }

    private handleExcuseDetailInput(detail: string): { nextStep: ChatStep; state: ConversationState } {
        if (detail !== 'skip' && detail.trim()) {
            this.state.excuseDetail = detail;
        }
        this.state.step = 'ask_final_request';
        return { nextStep: 'ask_final_request', state: this.getState() };
    }

    private handleFinalRequestInput(request: string): { nextStep: ChatStep; state: ConversationState } {
        if (request !== 'skip' && request.trim()) {
            this.state.finalRequest = request;
        }
        this.state.step = 'generate_message';
        return { nextStep: 'generate_message', state: this.getState() };
    }

    getStepMessage(step: ChatStep): ChatMessage | null {
        switch (step) {
            case 'ask_reason':
                return {
                    id: crypto.randomUUID(),
                    role: 'assistant',
                    content: '',
                    timestamp: new Date(),
                    inputType: 'both',
                    inputPlaceholder: '선택지에 없는 이유라면 여기에 자유롭게 적어주세요...',
                    choices: [
                        { id: '1', label: '마음이 멀어졌어요', value: 'distance' },
                        { id: '2', label: '가치관/미래관 차이', value: 'values' },
                        { id: '3', label: '감정이 식었어요', value: 'feelings' },
                        { id: '4', label: '신뢰가 깨졌어요', value: 'trust' }
                    ]
                };
            case 'ask_partner_type':
                return {
                    id: crypto.randomUUID(),
                    role: 'assistant',
                    content: '',
                    timestamp: new Date(),
                    inputType: 'both',
                    inputPlaceholder: '상대방의 성향을 구체적으로 설명해주셔도 됩니다...',
                    choices: [
                        { id: '1', label: '감정적인 편', value: 'emotional' },
                        { id: '2', label: '이성적인 편', value: 'rational' },
                        { id: '3', label: '회피하는 편', value: 'avoidant' },
                        { id: '4', label: '집착이 강함', value: 'controlling' }
                    ]
                };
            case 'ask_partner_detail':
                return {
                    id: crypto.randomUUID(),
                    role: 'assistant',
                    content: '',
                    timestamp: new Date(),
                    inputType: 'both',
                    inputPlaceholder: '상대방에 대해 더 알려주세요...',
                    choices: [
                        { id: '1', label: '특별히 없어요, 넘어갈게요', value: 'skip' }
                    ]
                };
            case 'ask_tone':
                return {
                    id: crypto.randomUUID(),
                    role: 'assistant',
                    content: '',
                    timestamp: new Date(),
                    inputType: 'choice',
                    choices: [
                        { id: '1', label: '부드럽게', value: 'soft' },
                        { id: '2', label: '사실 중심으로', value: 'factual' },
                        { id: '3', label: '단호하게', value: 'firm' }
                    ]
                };
            case 'ask_reason_type':
                return {
                    id: crypto.randomUUID(),
                    role: 'assistant',
                    content: '',
                    timestamp: new Date(),
                    inputType: 'choice',
                    choices: [
                        { id: '1', label: '솔직하게 진심 전하기', value: 'truth' },
                        { id: '2', label: '적당한 이유로 둘러대기', value: 'excuse' }
                    ]
                };
            case 'ask_excuse_detail':
                return {
                    id: crypto.randomUUID(),
                    role: 'assistant',
                    content: '',
                    timestamp: new Date(),
                    inputType: 'both',
                    inputPlaceholder: '예: 이사, 이직, 유학, 바쁜 업무 등 상황을 적어주세요...',
                    choices: [
                        { id: '1', label: '특별히 없어요 (상황 탓으로 유도)', value: 'skip' }
                    ]
                };
            case 'ask_final_request':
                return {
                    id: crypto.randomUUID(),
                    role: 'assistant',
                    content: '',
                    timestamp: new Date(),
                    inputType: 'both',
                    inputPlaceholder: '메시지에 꼭 반영하고 싶은 점을 적어주세요...',
                    choices: [
                        { id: '1', label: '특별히 없어요', value: 'skip' }
                    ]
                };
            case 'generate_message':
                return {
                    id: crypto.randomUUID(),
                    role: 'assistant',
                    content: '',
                    timestamp: new Date(),
                    inputType: 'choice',
                    choices: [
                        { id: '1', label: '상대 반응 예측 및 대응 가이드 보기', value: 'show_reactions' }
                    ]
                };
            case 'show_reactions':
                return {
                    id: crypto.randomUUID(),
                    role: 'assistant',
                    content: '',
                    timestamp: new Date(),
                    inputType: 'choice',
                    choices: [
                        { id: '1', label: '처음부터 다시 상담하기', value: 'restart' }
                    ]
                };
            default:
                return null;
        }
    }

    reset(): void {
        this.state = {
            step: 'greeting',
            situation: '',
            reason: '',
            partnerType: '',
            partnerDetail: '',
            tone: '',
            reasonType: '',
            excuseDetail: '',
            finalRequest: ''
        };
    }

    getCurrentStep(): ChatStep {
        return this.state.step;
    }
}

export const chatEngine = new ChatEngine();
