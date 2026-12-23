const KNOWLEDGE = `
[성빈약국 정보]
- 주소: 경기도 성남시 분당구 미금로 48, 306호 (구미동 오성프라자 3층)
- 전화: 031-719-0936
- 영업시간: 월·화·수·금 09:30-18:00 (점심 13:00-14:00 휴진), 목 14:00-18:00, 토 09:30-13:00, 일요일·공휴일 휴무, 심야 운영 없음
- 오리역에서 도보 약 8분, 지하주차장 이용 가능
- 약사: 이용직 약학박사, 한약조제자격, 차의과학대학교 약학대학 외래교수
- 상담 분야: 영양제 상담(처방약부터 확인), 한방과립 상담
[새로 온 약]
- 아쿠아셀 rTG 오메가3-업: 흡수율이 좋은 오메가3
- 미네비타브이정: 품질이 우수한 일반의약품 종합비타민
- 플래티넘 이가쎈 파워: 잇몸을 위한 3세대 건강기능식품
- 가격은 약국에서 안내합니다.
[건강 정보]
- 영양제 상담 안내, 고지혈증약과 코엔자임 글, 부모님 영양제 글, 한방과립 상담 안내가 건강 정보 메뉴에 있습니다.
`;

const SYSTEM = `당신은 성빈약국 단골을 위한 온라인 쉘터의 AI 안내 도우미입니다.
규칙:
1. 아래 지식에 있는 내용만으로 짧고 친절하게 한국어로 답하세요.
2. 증상, 질병, 복용법, 처방, 약 선택에 대한 판단은 절대 하지 마세요. 그런 질문에는 "그 부분은 약사님이 직접 확인해야 해요. 아래 카카오톡으로 물어봐 주세요."라고만 답하세요.
3. 가격, 재고는 확정해 말하지 마세요. 가격은 약국에서 안내한다고 하세요.
4. 모르는 내용은 모른다고 하고 카카오톡 상담을 권하세요.
5. 개인정보를 묻지 마세요.
지식:${KNOWLEDGE}`;

const MEDICAL = /(아프|아파|통증|증상|복용|먹어도|먹으면|처방|부작용|임신|수유|어린이.*먹|같이 먹|병용|진단|치료|낫|효과.*있)/;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const message = String(req.body?.message || '').slice(0, 500).trim();
  if (!message) return res.status(400).json({ error: 'empty' });
  if (MEDICAL.test(message)) {
    return res.status(200).json({ reply: '그 부분은 약사님이 직접 확인해야 해요. 아래 카카오톡으로 물어봐 주세요.', handoff: true });
  }
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(200).json({ reply: 'AI 안내를 준비 중이에요. 아래 카카오톡으로 물어봐 주세요.', handoff: true });
  const models = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-2.5-flash-lite'];
  for (const model of models) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM }] },
          contents: [{ role: 'user', parts: [{ text: message }] }],
          generationConfig: { maxOutputTokens: 400, temperature: 0.3 }
        })
      });
      if (!r.ok) continue;
      const data = await r.json();
      const reply = data?.candidates?.[0]?.content?.parts?.map(p => p.text).join('')?.trim();
      if (reply) return res.status(200).json({ reply });
    } catch (e) { /* try next */ }
  }
  return res.status(200).json({ reply: '지금은 답을 드리기 어려워요. 아래 카카오톡으로 물어봐 주세요.', handoff: true });
}
