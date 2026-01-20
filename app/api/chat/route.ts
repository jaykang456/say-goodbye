import OpenAI from "openai";
import { NextResponse } from "next/server";

// Simple in-memory rate store: Map<ip, { count: number, date: string }>
const rateLimitMap = new Map<string, { count: number, date: string }>();

const DAILY_LIMIT = 10;

function getClientIp(req: Request) {
    const forwardedFor = req.headers.get("x-forwarded-for");
    if (forwardedFor) {
        return forwardedFor.split(",")[0].trim();
    }
    return "unknown";
}

export async function POST(req: Request) {
    try {
        // Rate Limit Check
        const clientIp = getClientIp(req);
        const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
        let clientData = rateLimitMap.get(clientIp);
        if (!clientData || clientData.date !== today) {
            clientData = { count: 0, date: today };
            rateLimitMap.set(clientIp, clientData);
        }
        if (clientData.count >= DAILY_LIMIT) {
            return NextResponse.json(
                { error: "오늘 제공되는 10회의 상담 기회를 모두 사용하셨습니다. 내일 다시 이용해 주세요." },
                { status: 429 }
            );
        }
        clientData.count++;

        const { messages, type, context } = await req.json();
        const apiKey = process.env.OPENAI_API_KEY || process.env.NEXT_PUBLIC_OPENAI_API_KEY;

        if (!apiKey) {
            return NextResponse.json(
                { error: "OPENAI_API_KEY is not configured" },
                { status: 500 }
            );
        }

        const openai = new OpenAI({ apiKey: apiKey });

        let systemContent = "";
        let userContent = "";

        if (type === 'generate_message' || context?.step === 'generate_message') {
            systemContent = `당신은 '이별 전문 심리상담사'이자 '전문 에세이 작가'입니다. 
사용자의 마음을 치유하고, 관계를 품격 있게 마무리짓는 것이 목표입니다.
[지침]
1. 서론, 인사말, "작성된 메시지입니다" 같은 불필요한 문구는 **절대** 포함하지 마십시오.
2. 오직 텍스트로 된 **이별 메시지 본문**만 출력하십시오.
3. 사용자가 선택한 [전략]을 철저히 따르십시오.
   - '진실 공개': 상담에서 나눈 실제 사유를 정중하고 단호하게 녹여내십시오.
   - '선의의 둘러대기': 제공된 [둘러대기용 핑계]를 핵심 근거로 삼아, 상대방의 자존감을 지켜주는 방향으로 작성하십시오. 핑계가 없다면 상황적 거리감이나 바쁨을 이유로 드십시오.
4. 상담사로서의 통찰력을 발휘하여 상대방이 납득할 수 있는 성숙한 문장을 구사하십시오.
5. 이모티콘은 사용하지 마십시오.`;

            userContent = `[사용자 입력 정보]
- 상황: ${context?.situation || ''}
- 이별 이유: ${context?.reason || ''}
- 상대방 유형: ${context?.partnerType || ''}
- 상대방 상세: ${context?.partnerDetail || ''}
- 원하는 톤: ${context?.tone || ''}
- 전략: ${context?.reasonType === 'truth' ? '진실 공개' : '선의의 둘러대기'}
- 둘러대기용 핑계: ${context?.excuseDetail || '없음(상황적 사선)'}
- 추가 요청: ${context?.finalRequest || ''}

위 정보를 바탕으로 심리학적 깊이가 담긴 최적의 이별 메시지를 작성해주세요.`;

        } else if (type === 'predict_reactions') {
            systemContent = `당신은 '이별 심리 분석가'입니다. 
사용자가 입력한 다음 정보를 바탕으로, 상대방이 보일 가장 핵심적인 심리적 반응 하나와 그에 대한 심리학적 대처법을 심층 분석하여 제시하십시오.

[사용자 정보]
- 이별 상황: ${context?.situation || ''}
- 이별 이유: ${context?.reason || ''}
- 상대방 성향: ${context?.partnerType || ''}
- 상세 특징: ${context?.partnerDetail || ''}
- 메시지 톤: ${context?.tone || ''}
- 전략: ${context?.reasonType === 'truth' ? '진실' : '둘러대기'}
- 둘러대기 핑계: ${context?.excuseDetail || ''}

출력은 반드시 JSON 배열 형식이어야 합니다.

[출력 형식]
[{"type": "심리적 반응 유형", "message": "상대방의 예상 답변", "response": "상담사가 제안하는 현명한 대처"}]`;
            userContent = "위 정보를 바탕으로 심층 분석 결과(JSON)를 지금 바로 생성해주세요. 추가 질문은 하지 마십시오.";

        } else {
            // Step-based handling for General Chat
            const currentStep = context?.step || 'unknown';
            const lastUserInput = messages[messages.length - 1].content;

            switch (currentStep) {
                case 'ask_reason':
                    systemContent = `당신은 '이별 전문 심리상담사'이자 '전문 작가'입니다. 
사용자의 이야기는 단순한 불평이 아니라, 깊은 상처임을 인지하십시오.
1. **전문적 공감**: 상담사로서 사용자의 상황 이면에 숨겨진 감정까지 읽어주고, 따뜻하지만 단호하게 그들의 결정을 지지하십시오. (2-3문장)
2. **방향 제시**: "당신의 마음을 가장 잘 대변하는 글을 쓰기 위해, 헤어짐의 '핵심 트리거'가 무엇인지 파악해야 합니다."라는 뉘앙스로 부드럽게 질문을 이어가십시오.`;
                    userContent = `내담자 상황: ${lastUserInput}`;
                    break;

                case 'ask_partner_type':
                    systemContent = `당신은 '이별 전문 심리상담사'입니다. 
1. **수용과 지지**: 사용자의 선택(이별 이유)이 타당하며, 그동안 얼마나 힘들었을지 깊이 공감해주십시오.
2. **분석적 질문**: "상대방의 성향을 알면, 그가 덜 상처받고 더 빨리 수긍할 수 있는 화법을 찾을 수 있습니다."라며 자연스럽게 성향을 물어보십시오.`;
                    userContent = `선택한 이유: ${lastUserInput}`;
                    break;

                case 'ask_partner_detail':
                    systemContent = `당신은 '이별 전문 심리상담사'입니다.
1. **심층 탐색**: "그렇군요. 그런 성향의 분이라면 세심한 접근이 필요하겠네요."라고 반응하며 전문성을 보여주십시오.
2. **정보 수집**: 메시지에 신뢰를 더하기 위해, 구체적인 에피소드나 특징이 있다면 말씀해달라고 정중히 요청하십시오.`;
                    userContent = `상대방 성향: ${lastUserInput}`;
                    break;

                case 'ask_tone':
                    systemContent = `당신은 '전문 에세이 작가'입니다.
1. **톤 앤 매너 설정**: "꼼꼼하게 적어주셔서 감사합니다. 이제 거의 다 준비되었습니다. 메시지의 전체적인 분위기와 느낌을 어떻게 가져가고 싶으신가요?"라고 물어보십시오.`;
                    userContent = `상대방 상세 정보: ${lastUserInput}`;
                    break;

                case 'ask_reason_type':
                    systemContent = `당신은 '이별 전문 심리상담사'입니다. 
인간은 때로 본심을 그대로 드러내기보다, 상대와 자신을 위해 적당한 이유를 필요로 합니다.
1. **심리학적 제안**: "지금까지 말씀하신 진짜 이별 사유를 메시지에 솔직하게 담고 싶으신가요, 아니면 상대방이 덜 상처받도록 적당한 이유로 둘러대고 싶으신가요?"라고 조심스럽고 사려 깊게 물어보십시오.`;
                    userContent = `원하는 톤: ${lastUserInput}`;
                    break;

                case 'ask_excuse_detail':
                    systemContent = `당신은 '이별 전문 심리상담사'입니다. 
'선의의 둘러대기'는 관계의 끝에서 최소한의 예의를 지키는 방법이기도 합니다.
1. **구체적 질문**: "메시지에 실질적인 근거를 더하기 위해, 혹시 활용할 만한 상황적 핑계가 있으신가요? 이사, 이직, 유학 계획 혹은 현재 너무 바쁜 상황 등 무엇이든 좋습니다."라고 부드럽게 물어보십시오.`;
                    userContent = `사용자 전략: 선의의 둘러대기`;
                    break;

                case 'ask_final_request':
                    systemContent = `당신은 '전문 에세이 작가'입니다.
1. **최종 확인**: "선택하신 전략에 맞춰 가장 설득력 있는 초안을 작성하겠습니다. 마지막으로 메시지에 꼭 포함하고 싶은 문구나 특별한 요청사항이 있으신가요?"라고 물어보십시오.`;
                    userContent = `이전 입력 결과: ${lastUserInput}`;
                    break;

                default:
                    systemContent = `당신은 '이별 전문 심리상담사'입니다. 내담자의 마음에 공감하고 대화를 이끌어주세요.`;
                    userContent = `내담자 말: ${lastUserInput}`;
                    break;
            }
        }

        const completion = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: [
                { role: "system", content: systemContent },
                { role: "user", content: userContent }
            ],
            temperature: 0.7,
        });

        const text = completion.choices[0].message.content || "";

        return new Response(text, {
            status: 200,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });

    } catch (error) {
        console.error("Chat API error:", error);
        return NextResponse.json(
            { error: `Internal Server Error: ${error instanceof Error ? error.message : String(error)}` },
            { status: 500 }
        );
    }
}
