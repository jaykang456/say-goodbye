
import OpenAI from "openai";

// API Key can be configured via environment variable or passed in from UI for this MVP
let apiKey = process.env.NEXT_PUBLIC_OPENAI_API_KEY || "";


export interface ChatContext {
    situation: string; // Open-text situation
    details: {         // Structured details
        relationDuration?: string;
        partnerPersonality?: string;
        tone?: string;
    };
}

export const generateBreakupMessage = async (context: ChatContext, apiKey: string) => {
    // Re-initialize the client with the provided key on every request
    const openai = new OpenAI({
        apiKey: apiKey,
        dangerouslyAllowBrowser: true // Valid for this MVP architecture where key is passed from client
    });

    const prompt = `
    당신은 심리학적 통찰력을 가진 이별 상담사이자, 상황을 완벽하게 정리해주는 전문 에세이스트(Message Builder)입니다.
    사용자의 복잡한 마음과 상황을 듣고, 상대방에게 보낼 최적의 이별 메시지를 작성해주세요.
    
    [사용자 상황 입력]
    ${context.situation}
    
    [상세 정보]
    - 관계 기간: ${context.details.relationDuration || "모름"}
    - 상대방 성향: ${context.details.partnerPersonality || "모름"}
    - 희망하는 톤: ${context.details.tone || "정중하고 단호하게"}
    
    [분석 및 작성 지침]
    1. **공감과 분석**: 사용자가 입력한 상황에서 '핵심 갈등'과 '현재의 감정 상태'를 파악하십시오.
    2. **메시지 빌딩**: 파악한 감정을 바탕으로, 사용자가 차마 말로 정리하지 못한 마음을 차분하고 정돈된 문장으로 변환하십시오.
    3. **정서적 안정감**:
       - 절대 이모티콘을 사용하지 마십시오 (No Emojis).
       - 문체는 담백하고, 차분하며, 불필요한 미사여구를 배제하십시오.
    4. **맞춤형 표현**: 상세 정보를 반영하여, 상대방이 납득할 수 있는 예의 바른 마지막 인사를 건네십시오.
    5. **결과물 출력**: 군더더기 설명 없이, 바로 전송할 수 있는 **메시지 본문**만 출력하십시오.
  `;

    try {
        const response = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [
                { role: "system", content: "You are a helpful assistant." },
                { role: "user", content: prompt }
            ],
            temperature: 0.7,
        });

        return response.choices[0].message.content || "";
    } catch (error) {
        console.error("OpenAI Generation Error:", error);
        throw new Error("메시지 생성 중 오류가 발생했습니다.");
    }
};
