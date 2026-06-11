import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { filteredCourses, selectedCollege, selectedDept } = body;

    const coursesList = filteredCourses || [];
    const totalCourses = coursesList.length;

    // Calculate total students using the exact fallback criteria
    const totalStudents = coursesList.reduce((sum: number, course: any) => {
      const val = course['수강'] ?? course['수강인원'] ?? course['수강신청인원'] ?? course['재학생수'] ?? course['총원'] ?? course['수강신청'] ?? 0;
      const count = typeof val === 'number' ? val : parseInt(val, 10) || 0;
      return sum + count;
    }, 0);

    // Calculate distributions on the backend
    const collegeCounts: Record<string, number> = {};
    const completionTypeCounts: Record<string, number> = {};

    coursesList.forEach((c: any) => {
      const col = c['대학(원)'] || c['대학'] || '기타';
      collegeCounts[col] = (collegeCounts[col] || 0) + 1;

      const comp = c['이수구분'] || '기타';
      completionTypeCounts[comp] = (completionTypeCounts[comp] || 0) + 1;
    });

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.error('GEMINI_API_KEY가 설정되어 있지 않습니다.');
      return NextResponse.json(
        { error: 'Gemini API Key가 .env.local 파일에 정의되어 있지 않습니다. 설정 후 서버를 재부팅 해주세요.' },
        { status: 500 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
당신은 인천대학교 스마트 강의 대시보드의 전문 AI 교육 분석가입니다.
제공된 인천대학교 강의 개설 및 수강생 분반 통계 데이터를 다각도로 분석하여, 학생들의 효율적인 수강 신청 계획 수립을 위한 [인천대학교 강의 트렌드 리포트]를 마크다운 형식으로 요약 작성해 주세요.

[인천대학교 강의 개설 및 수강 통계 요약]
- 선택된 필터 대학: ${selectedCollege || '전체 대학'}
- 선택된 필터 학과: ${selectedDept || '전체 학과'}
- 총 개설 강좌 수: ${totalCourses}개
- 총 수강 인원 규모: ${totalStudents}명
- 단과대학별 분포 지표: ${JSON.stringify(collegeCounts)}
- 이수구분(전공/교양 등) 분포 지표: ${JSON.stringify(completionTypeCounts)}

[작성 명세 조건]
1. 제목: 🎓 인천대학교 [선택된대학/학과] AI 강의 트렌드 리포트 (현재 상태에 맞게 동적 기입)
2. 개설 규모 요약: 총 개설 강좌 수 및 수강인원 규모의 의미를 가볍게 해석
3. 주요 트렌드 분석: 데이터를 근거로 한 3가지 핵심 트렌드 (단과대 편중성, 요일/이수구분별 특징 등) 도출 및 개별 항목 1줄 요약 설명
4. 맞춤형 전략 제언: 수강신청을 앞둔 학우들이 수강신청을 성공하기 위해 참고할 만한 실용적 제언 1가지 제시

친근하고 신뢰감 있는 톤앤매너로 작성해 주세요. 마크다운 양식을 적극 활용하여 가독성을 극대화해 주시기 바랍니다.
`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: prompt,
    });

    const reportText = response.text || 'AI 분석 리포트를 생성하는 데 실패했습니다.';
    return NextResponse.json({ report: reportText });

  } catch (error: any) {
    console.error('Gemini API 연동 중 오류 발생:', error);
    return NextResponse.json(
      { error: error.message || 'AI 분석 리포트를 생성하는 중에 예외가 발생했습니다.' },
      { status: 500 }
    );
  }
}
