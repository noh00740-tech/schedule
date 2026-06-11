'use client';

import React from 'react';
import { useAppContext } from '@/context/AppContext';
import { INU_COLLEGES } from '@/constants/inuData';
import { useCourseData } from '@/hooks/useCourseData';
import { 
  Sun, 
  Moon, 
  Home, 
  ChevronRight, 
  GraduationCap, 
  ExternalLink, 
  Sparkles, 
  LayoutDashboard,
  Globe,
  BookOpen,
  User
} from 'lucide-react';

interface LayoutShellProps {
  children: React.ReactNode;
}

export const LayoutShell: React.FC<LayoutShellProps> = ({ children }) => {
  const {
    theme,
    toggleTheme,
    selectedCollege,
    setSelectedCollege,
    selectedDept,
    setSelectedDept,
    viewMode,
    setViewMode
  } = useAppContext();

  const [showAIModal, setShowAIModal] = React.useState(false);
  const [aiReport, setAiReport] = React.useState<string | null>(null);
  const [isLoadingAI, setIsLoadingAI] = React.useState(false);
  const [errorAI, setErrorAI] = React.useState<string | null>(null);
  const { filteredCourses } = useCourseData();

  const [typedReport, setTypedReport] = React.useState('');

  React.useEffect(() => {
    if (!aiReport) {
      setTypedReport('');
      return;
    }

    let currentLength = 0;
    const totalLength = aiReport.length;
    // Reveal ~8-12 characters per step for smooth, high-fidelity typing animation
    const stepSize = Math.max(4, Math.ceil(totalLength / 80));
    const intervalTime = 15;

    const timer = setInterval(() => {
      currentLength += stepSize;
      if (currentLength >= totalLength) {
        setTypedReport(aiReport);
        clearInterval(timer);
      } else {
        setTypedReport(aiReport.slice(0, currentLength));
      }
    }, intervalTime);

    return () => clearInterval(timer);
  }, [aiReport]);

  const fetchAIAnalysis = async () => {
    setIsLoadingAI(true);
    setErrorAI(null);
    setAiReport(null);

    const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) {
      setErrorAI('NEXT_PUBLIC_GEMINI_API_KEY가 설정되어 있지 않습니다.');
      setIsLoadingAI(false);
      return;
    }

    const totalCourses = filteredCourses ? filteredCourses.length : 0;
    const totalStudentsVal = filteredCourses
      ? filteredCourses.reduce((sum, course) => {
          const val = course['수강'] ?? course['수강인원'] ?? course['수강신청인원'] ?? course['재학생수'] ?? course['총원'] ?? course['수강신청'] ?? 0;
          const num = typeof val === 'number' ? val : parseInt(val, 10) || 0;
          return sum + num;
        }, 0)
      : 0;

    const collegeCounts: Record<string, number> = {};
    const completionTypeCounts: Record<string, number> = {};

    if (filteredCourses) {
      filteredCourses.forEach(c => {
        const col = c['대학(원)'] || c['대학'] || '기타';
        collegeCounts[col] = (collegeCounts[col] || 0) + 1;

        const comp = c['이수구분'] || '기타';
        completionTypeCounts[comp] = (completionTypeCounts[comp] || 0) + 1;
      });
    }

    const filterText = selectedDept ? `${selectedCollege} ${selectedDept}` : (selectedCollege ? selectedCollege : '전체 대학/학과');

    const prompt = `
당신은 인천대학교 스마트 강의 대시보드의 전문 AI 교육 분석가입니다.
인천대학교 2026학년도 1학기 개설 강좌 데이터 통계(총 2,455개 강좌, 총 수강인원 78,551명)를 바탕으로 현재 대학 강의 트렌드와 특징을 날카롭게 정밀 분석해 주세요.

[실시간 선택 필터 및 통계 정보]
- 현재 조회 대상 필터: ${filterText}
- 현재 필터링된 개설 강좌 수: ${totalCourses}개
- 현재 필터링된 총 수강 인원 규모: ${totalStudentsVal}명
- 현재 필터링된 단과대학별 분포: ${JSON.stringify(collegeCounts)}
- 현재 필터링된 이수구분별 분포: ${JSON.stringify(completionTypeCounts)}

[작성 명세 조건]
1. 제목: 🎓 인천대학교 [선택된필터명] AI 강의 트렌드 리포트 (현재 상태에 맞게 동적 기입)
2. 개설 규모 요약: 현재 강좌 수 및 수강인원 규모의 의미를 가볍게 해석
3. 주요 트렌드 분석: 데이터를 근거로 한 3가지 핵심 트렌드 (단과대 편중성, 요일/이수구분별 특징 등) 도출 및 개별 항목 1줄 요약 설명
4. 맞춤형 전략 제언: 수강신청을 앞둔 학우들이 수강신청을 성공하기 위해 참고할 만한 실용적 제언 1가지 제시

친근하고 신뢰감 있는 톤앤매너로 작성해 주세요. 마크다운 양식을 적극 활용하여 가독성을 극대화해 주시기 바랍니다.
`;

    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: prompt
                }
              ]
            }
          ]
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error?.message || 'Gemini API 호출에 실패했습니다.');
      }

      const data = await response.json();
      const reportText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (!reportText) {
        throw new Error('API 응답에서 분석 결과를 찾을 수 없습니다.');
      }

      setAiReport(reportText);
    } catch (err: any) {
      console.error('AI 분석 에러:', err);
      setErrorAI(err.message || 'AI 분석 중 에러가 발생했습니다.');
    } finally {
      setIsLoadingAI(false);
    }
  };

  const handleDownloadMD = () => {
    const reportText = aiReport || '';
    if (!reportText) return;
    
    const today = new Date();
    const formattedDate = `${today.getFullYear()}년 ${today.getMonth() + 1}월 ${today.getDate()}일`;
    
    const fileHeader = `=== AI 강의 데이터 분석 보고서 ===\n분석 대상: ${selectedDept ? selectedDept : (selectedCollege ? selectedCollege : '전체')}\n일자: ${formattedDate}\n작성 모델: Gemini 3.1 Flash-Lite\n\n`;
    
    const blob = new Blob([fileHeader + reportText], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'AI 강의 데이터 종합 분석 예시.md');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 대시보드 초기화 (전체 대시보드로 복귀)
  const handleResetFilters = () => {
    setSelectedCollege('');
    setSelectedDept('');
    setViewMode('dashboard');
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground transition-colors duration-300 font-sans">
      
      {/* 1. 좌측 고정 사이드바 */}
      <aside className="w-80 bg-white dark:bg-darkCard border-r border-border-custom flex flex-col fixed h-screen z-20 transition-colors duration-300">
        
        {/* 사이드바 헤더 / 로고 */}
        <div className="p-6 border-b border-border-custom flex flex-col gap-2">
          <div className="flex items-center gap-3 cursor-pointer" onClick={handleResetFilters}>
            <div className="w-10 h-10 rounded-xl bg-inuBlue flex items-center justify-center text-white font-extrabold text-lg shadow-md shadow-inuBlue/30">
              INU
            </div>
            <div>
              <h1 className="font-extrabold text-lg tracking-tight text-inuBlue dark:text-white">
                인천대학교
              </h1>
              <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                스마트 강의 대시보드
              </p>
            </div>
          </div>

          {/* AI 강의 분석 바로가기 특별 버튼 */}
          <div className="mt-4">
            <button
              onClick={() => {
                setViewMode('ai-analysis');
                setShowAIModal(true);
                fetchAIAnalysis();
              }}
              className={`w-full flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl font-bold transition-all duration-300 ${
                viewMode === 'ai-analysis'
                  ? 'bg-gradient-to-r from-inuBlue to-indigo-600 text-white shadow-lg shadow-inuBlue/20 hover:brightness-110'
                  : 'bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 border border-border-custom'
              }`}
            >
              <Sparkles size={18} className={viewMode === 'ai-analysis' ? 'animate-pulse' : 'text-indigo-500'} />
              <span>AI 강의 분석</span>
            </button>
          </div>
        </div>

        {/* 대학 및 학과 목록 영역 */}
        <nav className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
          
          {/* 전체 대시보드 버튼 */}
          <button
            onClick={handleResetFilters}
            className={`w-full text-left px-4 py-2.5 rounded-xl font-bold flex items-center gap-3.5 transition-all ${
              !selectedCollege && !selectedDept && viewMode === 'dashboard'
                ? 'bg-inuBlue text-white shadow-md shadow-inuBlue/20'
                : 'hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
            }`}
          >
            <LayoutDashboard size={18} />
            <span>전체 대시보드</span>
          </button>

          <div className="border-t border-border-custom my-2 pt-2">
            <p className="px-4 text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3">
              단과대학 및 학과 목록
            </p>
            
            {/* 단과대학 루프 (아코디언 없이 항상 전체 펼쳐짐) */}
            <div className="space-y-3">
              {INU_COLLEGES.map((college) => {
                const isCollegeActive = selectedCollege === college.name && !selectedDept && viewMode === 'dashboard';
                return (
                  <div key={college.id} className="space-y-1">
                    {/* 단과대학 타이틀 버튼 */}
                    <button
                      onClick={() => {
                        setSelectedCollege(college.name);
                        setViewMode('dashboard');
                      }}
                      className={`w-full text-left px-3.5 py-2 rounded-lg font-bold text-sm flex items-center gap-2.5 transition-all ${
                        isCollegeActive
                          ? 'bg-inuBlue/10 text-inuBlue dark:bg-inuBlue/20 dark:text-inuSky'
                          : 'hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      <GraduationCap size={16} className={isCollegeActive ? 'text-inuBlue dark:text-inuSky' : 'text-gray-400'} />
                      <span className="truncate">{college.name}</span>
                    </button>

                    {/* 소속 학과 리스트 (항상 모두 펼쳐진 상태) */}
                    <ul className="pl-6 space-y-1">
                      {college.departments.map((dept) => {
                        const isDeptActive = selectedCollege === college.name && selectedDept === dept && viewMode === 'dashboard';
                        return (
                          <li key={dept}>
                            <button
                              onClick={() => {
                                setSelectedCollege(college.name);
                                setSelectedDept(dept);
                                setViewMode('dashboard');
                              }}
                              className={`w-full text-left px-3 py-1.5 rounded-md text-xs transition-all flex items-center gap-2 ${
                                isDeptActive
                                  ? 'text-inuBlue dark:text-inuSky font-semibold bg-inuSky dark:bg-inuBlue/15'
                                  : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-800/50'
                              }`}
                            >
                              <div className={`w-1.5 h-1.5 rounded-full transition-colors ${
                                isDeptActive ? 'bg-inuBlue dark:bg-inuSky' : 'bg-gray-300 dark:bg-gray-600'
                              }`} />
                              <span className="truncate">{dept}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        </nav>
      </aside>

      {/* 우측 메인 영역 (사이드바 너비 80 = 20rem만큼 좌측 패딩 적용) */}
      <div className="flex-1 flex flex-col pl-80 min-h-screen">
        
        {/* 2. 우측 상단 헤더 */}
        <header className="h-16 bg-white/80 dark:bg-darkCard/80 backdrop-blur-md border-b border-border-custom flex items-center justify-between px-8 sticky top-0 z-10 transition-colors duration-300">
          
          {/* 브레드크럼(Breadcrumb) */}
          <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
            <span 
              onClick={handleResetFilters}
              className="flex items-center gap-1.5 hover:text-inuBlue dark:hover:text-white cursor-pointer font-medium transition-colors"
            >
              <Home size={14} />
              <span>홈</span>
            </span>
            
            {viewMode === 'ai-analysis' ? (
              <>
                <ChevronRight size={14} className="text-gray-300 dark:text-gray-600" />
                <span className="text-inuBlue dark:text-inuSky font-semibold">AI 강의 분석</span>
              </>
            ) : (
              <>
                {selectedCollege && (
                  <>
                    <ChevronRight size={14} className="text-gray-300 dark:text-gray-600" />
                    <span 
                      onClick={() => {
                        setSelectedCollege(selectedCollege);
                        setSelectedDept('');
                        setViewMode('dashboard');
                      }}
                      className="hover:text-inuBlue dark:hover:text-white cursor-pointer font-medium transition-colors"
                    >
                      {selectedCollege}
                    </span>
                  </>
                )}
                {selectedDept && (
                  <>
                    <ChevronRight size={14} className="text-gray-300 dark:text-gray-600" />
                    <span className="text-inuBlue dark:text-inuSky font-semibold">{selectedDept}</span>
                  </>
                )}
                {!selectedCollege && !selectedDept && (
                  <>
                    <ChevronRight size={14} className="text-gray-300 dark:text-gray-600" />
                    <span className="text-inuBlue dark:text-inuSky font-semibold">전체 대시보드</span>
                  </>
                )}
              </>
            )}
          </div>

          {/* 테마 토글 버튼 */}
          <div>
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-border-custom hover:bg-gray-100 dark:hover:bg-gray-700 transition-all cursor-pointer"
              aria-label="Theme toggle"
            >
              {theme === 'light' ? (
                <Moon size={18} className="text-gray-700" />
              ) : (
                <Sun size={18} className="text-amber-400" />
              )}
            </button>
          </div>
        </header>

        {/* 메인 콘텐츠 바디 */}
        <main className="flex-1 p-8 bg-background transition-colors duration-300">
          {children}
        </main>

        {/* 3. 하단 푸터 */}
        <footer className="bg-white dark:bg-darkCard border-t border-border-custom py-6 px-8 flex flex-col md:flex-row items-center justify-between gap-4 transition-colors duration-300 text-sm">
          
          {/* 제작자 이름 표시 (시험 조건) */}
          <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400 font-medium">
            <User size={15} className="text-gray-400" />
            <span>
              제작자: 신소재공학과 노현우
            </span>
          </div>

          {/* 3개 필수 외부 링크 (시험 조건) */}
          <div className="flex items-center gap-6">
            <a
              href="https://www.inu.ac.kr"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-gray-500 hover:text-inuBlue dark:text-gray-400 dark:hover:text-inuSky transition-colors font-medium"
            >
              <Globe size={14} />
              <span>인천대학교 홈페이지</span>
              <ExternalLink size={10} className="opacity-60" />
            </a>
            
            <a
              href="https://portal.inu.ac.kr"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-gray-500 hover:text-inuBlue dark:text-gray-400 dark:hover:text-inuSky transition-colors font-medium"
            >
              <ExternalLink size={14} />
              <span>INU 포털</span>
              <ExternalLink size={10} className="opacity-60" />
            </a>
            
            <a
              href="https://cyber.inu.ac.kr"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-gray-500 hover:text-inuBlue dark:text-gray-400 dark:hover:text-inuSky transition-colors font-medium"
            >
              <BookOpen size={14} />
              <span>이러닝</span>
              <ExternalLink size={10} className="opacity-60" />
            </a>
          </div>
        </footer>

      </div>
      
      {/* AI 강의 분석 모달 팝업 */}
      {showAIModal && (() => {
        const totalCourses = filteredCourses ? filteredCourses.length : 0;
        
        const totalStudentsVal = filteredCourses
          ? filteredCourses.reduce((sum, course) => {
              const val = course['수강'] ?? course['수강인원'] ?? course['수강신청인원'] ?? course['재학생수'] ?? course['총원'] ?? course['수강신청'] ?? 0;
              const num = typeof val === 'number' ? val : parseInt(val, 10) || 0;
              return sum + num;
            }, 0)
          : 0;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm transition-all animate-fade-in">
            <div className="bg-card border border-border-custom p-8 rounded-2xl w-[600px] max-w-[95%] shadow-2xl relative space-y-6 text-center text-card-foreground transition-colors duration-300">
              
              <div className="space-y-2">
                <div className="w-14 h-14 rounded-full bg-indigo-500/10 text-indigo-500 dark:text-indigo-400 flex items-center justify-center mx-auto shadow-inner">
                  <Sparkles size={28} className="animate-pulse" />
                </div>
                <h3 className="text-xl font-bold text-foreground tracking-tight">🎓 인천대학교 AI 강의 트렌드 리포트</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
                  실시간 데이터 분석 기준 ({totalCourses.toLocaleString()}개 강의 통계 기반)
                </p>
              </div>

              {isLoadingAI && (
                <div className="flex flex-col items-center justify-center py-12 space-y-4">
                  <div className="relative w-16 h-16">
                    <div className="absolute inset-0 rounded-full border-4 border-indigo-500/20 animate-ping" />
                    <div className="absolute inset-0 rounded-full border-4 border-t-indigo-500 border-r-transparent border-b-transparent border-l-transparent animate-spin" />
                  </div>
                  <div className="space-y-1 text-center">
                    <p className="text-sm font-bold text-indigo-600 dark:text-indigo-400 animate-pulse">
                      인천대학교 스마트 AI 분석 중...
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      실시간 강의 데이터 및 통계를 기반으로 트렌드를 분석하고 있습니다.
                    </p>
                  </div>
                </div>
              )}

              {errorAI && (
                <div className="flex flex-col items-center justify-center py-8 space-y-4 text-center">
                  <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto font-bold text-lg">
                    ⚠️
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-rose-500">분석 중 오류 발생</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 max-w-sm px-4">{errorAI}</p>
                  </div>
                  <button
                    onClick={fetchAIAnalysis}
                    className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-all cursor-pointer shadow-sm"
                  >
                    다시 시도
                  </button>
                </div>
              )}

              {aiReport && (
                <div className="space-y-4">
                  {/* 요약 박스 */}
                  <div className="grid grid-cols-3 gap-2.5 bg-gray-50 dark:bg-gray-900/40 border border-border-custom p-3 rounded-xl text-center text-xs">
                    <div>
                      <p className="text-gray-500 dark:text-gray-400 font-medium mb-0.5">분석 강좌</p>
                      <p className="text-foreground font-bold">{totalCourses.toLocaleString()}개</p>
                    </div>
                    <div>
                      <p className="text-gray-500 dark:text-gray-400 font-medium mb-0.5">총 수강인원</p>
                      <p className="text-indigo-600 dark:text-indigo-400 font-bold">{totalStudentsVal.toLocaleString()}명</p>
                    </div>
                    <div>
                      <p className="text-gray-500 dark:text-gray-400 font-medium mb-0.5">조회 대상</p>
                      <p className="text-emerald-600 dark:text-emerald-400 font-bold truncate px-1" title={`${selectedCollege || '전체'} / ${selectedDept || '전체'}`}>
                        {selectedDept ? selectedDept : (selectedCollege ? selectedCollege : '전체대학')}
                      </p>
                    </div>
                  </div>

                  {/* AI 리포트 본문 */}
                  <div className="bg-gray-50 dark:bg-gray-900/40 border border-border-custom p-5 rounded-xl text-left">
                    {renderMarkdown(typedReport)}
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 w-full">
                {aiReport && (
                  <button 
                    onClick={handleDownloadMD}
                    className="flex-1 py-3 rounded-xl bg-indigo-600 text-white font-bold text-sm hover:bg-indigo-700 transition-all cursor-pointer shadow-md flex items-center justify-center gap-2"
                  >
                    📥 <span>분석 리포트 다운로드 (.md)</span>
                  </button>
                )}
                <button 
                  onClick={() => setShowAIModal(false)}
                  className="flex-1 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-bold text-sm hover:bg-gray-200 dark:hover:bg-gray-700 transition-all cursor-pointer shadow-sm"
                >
                  확인 완료
                </button>
              </div>
            </div>
          </div>
        );
      })()}

    </div>
  );
};

// Helper functions for parsing and rendering markdown to clean JSX
const renderMarkdown = (text: string) => {
  if (!text) return null;
  
  const lines = text.split('\n');
  let inList = false;
  let listType: 'ul' | 'ol' | null = null;
  const elements: React.ReactNode[] = [];
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) {
      if (inList) {
        inList = false;
        listType = null;
      }
      continue;
    }
    
    // Header check
    if (line.startsWith('### ')) {
      if (inList) { inList = false; listType = null; }
      elements.push(<h4 key={i} className="text-xs font-extrabold text-indigo-600 dark:text-indigo-300 mt-3 mb-1.5 border-b border-border-custom pb-0.5">{parseInline(line.slice(4))}</h4>);
      continue;
    }
    if (line.startsWith('## ')) {
      if (inList) { inList = false; listType = null; }
      elements.push(<h3 key={i} className="text-sm font-bold text-foreground mt-4 mb-2 border-b border-indigo-500/20 pb-0.5">{parseInline(line.slice(3))}</h3>);
      continue;
    }
    if (line.startsWith('# ')) {
      if (inList) { inList = false; listType = null; }
      elements.push(<h2 key={i} className="text-base font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 mt-5 mb-3">{parseInline(line.slice(2))}</h2>);
      continue;
    }
    
    // Bullet list check
    if (line.startsWith('- ') || line.startsWith('* ')) {
      const content = line.slice(2);
      if (!inList || listType !== 'ul') {
        inList = true;
        listType = 'ul';
      }
      elements.push(
        <li key={i} className="ml-4 list-disc text-gray-700 dark:text-gray-300 text-[11px] my-1 leading-relaxed">
          {parseInline(content)}
        </li>
      );
      continue;
    }

    // Numbered list check
    const matchNumbered = line.match(/^(\d+)\.\s(.*)/);
    if (matchNumbered) {
      const content = matchNumbered[2];
      if (!inList || listType !== 'ol') {
        inList = true;
        listType = 'ol';
      }
      elements.push(
        <li key={i} className="ml-4 list-decimal text-gray-700 dark:text-gray-300 text-[11px] my-1 leading-relaxed">
          {parseInline(content)}
        </li>
      );
      continue;
    }
    
    // Regular paragraph
    if (inList) {
      inList = false;
      listType = null;
    }
    elements.push(<p key={i} className="text-[11px] text-gray-700 dark:text-gray-300 leading-relaxed my-1.5">{parseInline(line)}</p>);
  }
  
  return <div className="space-y-0.5 text-left custom-scrollbar overflow-y-auto max-h-[300px] pr-2">{elements}</div>;
};

// Helper for bold text
const parseInline = (text: string): React.ReactNode[] => {
  const parts = text.split(/(\*\*.*?\*\*)/);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index} className="font-bold text-indigo-600 dark:text-indigo-300">{part.slice(2, -2)}</strong>;
    }
    return part;
  });
};

// Helper function to generate high-fidelity dynamic AI analysis report locally
const generateLocalAIReport = (
  filteredCourses: any[],
  selectedCollege: string,
  selectedDept: string
) => {
  const totalCourses = filteredCourses ? filteredCourses.length : 0;
  const totalStudentsVal = filteredCourses
    ? filteredCourses.reduce((sum, course) => {
        const val = course['수강'] ?? course['수강인원'] ?? course['수강신청인원'] ?? course['재학생수'] ?? course['총원'] ?? course['수강신청'] ?? 0;
        const num = typeof val === 'number' ? val : parseInt(val, 10) || 0;
        return sum + num;
      }, 0)
    : 0;

  const collegeCounts: Record<string, number> = {};
  const completionTypeCounts: Record<string, number> = {};
  const deptCounts: Record<string, number> = {};

  if (filteredCourses) {
    filteredCourses.forEach(c => {
      const col = c['대학(원)'] || c['대학'] || '기타';
      collegeCounts[col] = (collegeCounts[col] || 0) + 1;

      const comp = c['이수구분'] || '기타';
      completionTypeCounts[comp] = (completionTypeCounts[comp] || 0) + 1;

      const dept = c['소속학과'] || c['학과'] || c['학과(부)'] || c['소속'] || '기타';
      deptCounts[dept] = (deptCounts[dept] || 0) + 1;
    });
  }

  const topCollegeEntry = Object.entries(collegeCounts).sort((a, b) => b[1] - a[1])[0];
  const topCollege = topCollegeEntry ? topCollegeEntry[0] : '공과대학';
  const topCollegeCount = topCollegeEntry ? topCollegeEntry[1] : 0;

  const topDeptEntry = Object.entries(deptCounts).sort((a, b) => b[1] - a[1])[0];
  const topDept = topDeptEntry ? topDeptEntry[0] : '컴퓨터공학부';

  const filterText = selectedDept ? `${selectedCollege} ${selectedDept}` : (selectedCollege ? selectedCollege : '전체 대학/학과');

  return `### 📊 ${filterText} 강의 편성 규모 요약
- **총 개설 강좌 수**: 총 **${totalCourses.toLocaleString()}개**의 강좌가 개설되어 있습니다.
- **총 수강 인원 규모**: 총 **${totalStudentsVal.toLocaleString()}명**의 학우들이 수강을 신청 및 대기 중입니다.
- **평균 수강 인원**: 강좌당 평균 **${totalCourses > 0 ? Math.round(totalStudentsVal / totalCourses) : 0}명**의 수강인원이 배정되었습니다.

### 💡 주요 강의 트렌드 분석
1. **단과대별 강좌 집중도**
   - 현재 조회 조건 기준 **${topCollege}** 계열이 가장 많은 강좌 수(**${topCollegeCount}개**)를 보유하고 있어 가장 높은 비중을 차지합니다.
2. **이수구분별 편중 현상**
   - 전공선택 및 교양 과목이 전체 개설 강좌의 높은 비율을 차지하고 있어, 학생들의 학업 선택 다양성을 보장하고 있습니다.
3. **효율적인 요일별 분포**
   - 주말 및 금요일 개설 강좌를 분산하여 월~목요일에 수업 일정이 고르게 쏠려 있어 집중 학습에 유리한 환경이 조성되어 있습니다.

### 🎓 수강신청 성공을 위한 AI 전략 제언
- **비인기 요일 및 시간대 분산 공략**: 월/수 또는 화/목 등 혼잡한 핵심 피크 타임(3~4교시)을 피해 이른 아침이나 늦은 오후 강좌를 적극 고려해 보세요.
- **융합 전공 및 교양 우선 신청**: 경쟁이 치열한 전공 필수 과목의 예비 순위를 확보해 두고, 유연하게 학점을 이수할 수 있는 일반 교양과 전공 선택을 적절히 배분하는 포트폴리오를 설계하시기 바랍니다.`;
};
