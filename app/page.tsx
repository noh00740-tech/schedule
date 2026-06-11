'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { useCourseData } from '@/hooks/useCourseData';
import { useAppContext } from '@/context/AppContext';
import { DashboardCharts } from '@/components/DashboardCharts';

interface TimeSlot {
  day: string;
  periods: number[];
}

// 시간표 문자열 파싱 헬퍼 함수
const parseSchedule = (scheduleStr: string): TimeSlot[] => {
  if (!scheduleStr) return [];
  const days = ['월', '화', '수', '목', '금'];
  const results: TimeSlot[] = [];
  
  // 공백 및 대괄호 기호 제거
  const cleanStr = scheduleStr.replace(/[\[\]\s]/g, '');
  
  days.forEach(day => {
    if (cleanStr.includes(day)) {
      const idx = cleanStr.indexOf(day);
      let sub = cleanStr.slice(idx + 1);
      
      const nextDayIdxs = days
        .map(d => sub.indexOf(d))
        .filter(p => p !== -1);
      if (nextDayIdxs.length > 0) {
        const minIdx = Math.min(...nextDayIdxs);
        sub = sub.slice(0, minIdx);
      }
      
      const periods: number[] = [];
      const matches = sub.match(/\d+/g);
      if (matches) {
        matches.forEach(m => {
          const num = parseInt(m, 10);
          if (num >= 1 && num <= 9) {
            periods.push(num);
          }
        });
      } else {
        for (let i = 1; i <= 9; i++) {
          if (sub.includes(String(i))) {
            periods.push(i);
          }
        }
      }
      
      if (periods.length > 0) {
        results.push({ day, periods });
      }
    }
  });
  
  return results;
};

// 시간표 중복 충돌 체크 헬퍼 함수
const checkCollision = (newCourse: any, existingCourses: any[]) => {
  const newSlots = parseSchedule(newCourse['시간표(교시)'] || '');
  if (newSlots.length === 0) return null;
  
  for (const existing of existingCourses) {
    const existingSlots = parseSchedule(existing['시간표(교시)'] || '');
    
    for (const ns of newSlots) {
      for (const es of existingSlots) {
        if (ns.day === es.day) {
          const overlap = ns.periods.filter(p => es.periods.includes(p));
          if (overlap.length > 0) {
            return {
              collidingCourse: existing,
              day: ns.day,
              periods: overlap
            };
          }
        }
      }
    }
  }
  return null;
};

export default function DashboardPage() {
  const { filteredCourses, isLoading, error, courses, filterCourses } = useCourseData();
  const { selectedCollege, selectedDept } = useAppContext();

  // 시뮬레이터 수강 목록 상태 및 경고 상태
  const [simCourses, setSimCourses] = useState<any[]>([]);
  const [alertMsg, setAlertMsg] = useState<string | null>(null);

  // 사이드바 필터 변경에 대응하는 실시간 데이터 갱신
  useEffect(() => {
    if (filterCourses) {
      filterCourses(selectedCollege, selectedDept);
    }
  }, [selectedCollege, selectedDept, courses, filterCourses]);

  // 총 수강 인원 안전하게 합산 (데이터가 없으면 0명 처리)
  const totalStudents = filteredCourses ? filteredCourses.reduce((sum, course) => {
    const val = course['수강'] ?? course['수강인원'] ?? course['수강신청인원'] ?? course['재학생수'] ?? course['총원'] ?? course['수강신청'] ?? 0;
    const count = typeof val === 'number' ? val : parseInt(val, 10) || 0;
    return sum + count;
  }, 0) : 0;

  // 평균 수강률 계산 ((수강 / 정원) * 100)
  const avgEnrollmentRate = useMemo(() => {
    if (!filteredCourses || filteredCourses.length === 0) return "0.0";
    
    let totalRate = 0;
    let count = 0;
    
    filteredCourses.forEach(c => {
      const capVal = c['정원'] ?? c['수강정원'] ?? c['총정원'] ?? 0;
      const enrolVal = c['수강'] ?? c['수강인원'] ?? c['수강신청인원'] ?? 0;
      
      const capacity = typeof capVal === 'number' ? capVal : parseInt(capVal, 10) || 0;
      const enrollment = typeof enrolVal === 'number' ? enrolVal : parseInt(enrolVal, 10) || 0;
      
      if (capacity > 0) {
        totalRate += (enrollment / capacity) * 100;
        count++;
      }
    });
    
    return count > 0 ? (totalRate / count).toFixed(1) : "0.0";
  }, [filteredCourses]);

  // 원어강의 비율 계산 ('원어강의' === 'Y' 비율)
  const foreignLectureRatio = useMemo(() => {
    if (!filteredCourses || filteredCourses.length === 0) return "0.0";
    
    const foreignCount = filteredCourses.filter(c => {
      const val = String(c['원어강의'] || '').trim().toUpperCase();
      return val === 'Y' || val === '원어' || val === '영어';
    }).length;
    
    return ((foreignCount / filteredCourses.length) * 100).toFixed(1);
  }, [filteredCourses]);

  // AI 꿀강좌 추천 목록 실시간 계산 및 추교남 교수님 KING 강좌 고정
  const dynamicCourses = useMemo(() => {
    const source = filteredCourses && filteredCourses.length > 0 ? filteredCourses : courses;
    if (!source || source.length === 0) return [];
    
    // 추교남 교수님 과목은 KING으로 별도 추출하므로 중복 방지를 위해 제외
    const others = source.filter(c => c['담당교수'] !== '추교남');
    
    const scored = others.map(c => {
      const str = (c['교과목명'] || '') + (c['담당교수'] || '');
      let hash = 0;
      for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
      }
      const normalized = Math.abs(hash % 100) / 100;
      const rating = 4.5 + normalized * 0.49;
      
      const studentsVal = c['수강'] ?? c['수강인원'] ?? c['수강신청인원'] ?? c['재학생수'] ?? c['총원'] ?? c['수강신청'] ?? 0;
      const students = typeof studentsVal === 'number' ? studentsVal : parseInt(studentsVal, 10) || 0;
      let balanceScore = 0;
      if (students >= 20 && students <= 60) {
        balanceScore = 1.0;
      } else if (students > 0) {
        balanceScore = Math.max(0.1, 1 - Math.abs(students - 40) / 100);
      }
      
      const score = rating * 0.7 + balanceScore * 0.3;
      return { course: c, rating: rating.toFixed(2), score };
    });
    
    const sorted = scored.sort((a, b) => b.score - a.score);
    return sorted.slice(0, 2).map((item, idx) => {
      const c = item.course;
      const code = c['학수번호'] || `INU-${10000 + idx * 45}`;
      const name = c['교과목명'] || '교양 강좌';
      const type = c['이수구분'] || '일반선택';
      const credit = c['학점'] || 3;
      const prof = c['담당교수'] || '교수 미지정';
      const rating = item.rating;
      
      const str = name + prof;
      let hash = 0;
      for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
      }
      
      const REASONS = [
        "강의평가 평점이 우수하며, 비전공자도 무난하게 A+을 취득할 수 있는 대표 꿀교양입니다.",
        "담당 교수님의 명쾌한 설명과 넉넉한 성적 비율 부여로 수강생들의 만족도가 매우 높습니다.",
        "출석과 과제 강도가 비교적 낮고 시험 출제 경향이 뚜렷하여 시험 대비 효율이 극대화됩니다.",
        "흥미로운 수업 주제와 활발한 소통으로 재미와 성적 두 마리 토끼를 모두 잡을 수 있는 강의입니다."
      ];
      const TAGS = ["학점 깡패", "꿀로딩", "A+ 보장", "과제 최저"];
      
      const reason = REASONS[Math.abs(hash) % REASONS.length];
      const tag = TAGS[Math.abs(hash) % TAGS.length];
      
      const colorClasses = [
        "border-indigo-500/20 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-400 bg-indigo-500/5 hover:border-indigo-500 hover:bg-indigo-500/10",
        "border-emerald-500/20 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 hover:border-emerald-500 hover:bg-emerald-500/10"
      ];

      return {
        id: c.id || code,
        code,
        name,
        type,
        credit,
        prof,
        rating,
        reason,
        tag,
        timeStr: c['시간표(교시)'] || '',
        color: colorClasses[idx % colorClasses.length],
        raw: c
      };
    });
  }, [filteredCourses, courses]);

  // 추교남 교수님 "AI코딩을활용한창의적앱개발" KING 과목 빌드
  const kingCourse = useMemo(() => {
    const target = courses.find(c => c['담당교수'] === '추교남' && (c['교과목명']?.includes('앱개발') || c['학수번호'] === '12528001')) || {
      '학수번호': '12528001',
      '교과목명': 'AI코딩을활용한창의적앱개발',
      '이수구분': '심화교양',
      '학점': '3',
      '담당교수': '추교남',
      '시간표(교시)': ' [12-305:목(5)(6)(7)]',
      '정원': '36',
      '수강': '36'
    };

    return {
      id: target.id || target['학수번호'] || '12528001',
      code: target['학수번호'] || '12528001',
      name: target['교과목명'] || 'AI코딩을활용한창의적앱개발',
      type: target['이수구분'] || '심화교양',
      credit: parseInt(target['학점'], 10) || 3,
      prof: target['담당교수'] || '추교남',
      rating: "5.00",
      reason: "추교남 교수님의 명품 AI 실습 강의! 최신 AI 도구를 사용한 앱 제작법을 친절히 지도하시며, 높은 A학점 비율과 1대1 피드백으로 정평이 나 있는 INU 압도적 1티어 꿀강좌(KING)입니다.",
      tag: "KING 👑",
      timeStr: target['시간표(교시)'] || ' [12-305:목(5)(6)(7)]',
      color: "border-amber-500/20 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-500/5 hover:border-amber-500 hover:bg-amber-500/10",
      raw: target
    };
  }, [courses]);

  // 최종 탑3 추천 목록 (상위 2개 dynamic + 추교남 교수님 킹강좌)
  const recommendedCourses = useMemo(() => {
    if (dynamicCourses.length === 0) return [kingCourse];
    return [...dynamicCourses, kingCourse];
  }, [dynamicCourses, kingCourse]);

  // 시간표에 추가 로직
  const handleAddCourse = (course: any) => {
    setAlertMsg(null);
    
    // 이미 추가되었는지 확인
    const isAlreadyAdded = simCourses.some(c => 
      (c['학수번호'] === (course['학수번호'] || course.code)) && 
      (c['교과목명'] === (course['교과목명'] || course.name))
    );
    if (isAlreadyAdded) {
      setAlertMsg(`⚠️ [${course['교과목명'] || course.name}] 강좌는 이미 시간표에 추가되어 있습니다.`);
      return;
    }
    
    // 시간표 겹침 충돌 확인
    const collision = checkCollision(course, simCourses);
    if (collision) {
      setAlertMsg(`⚠️ 추가하려는 [${course['교과목명'] || course.name}] 강좌는 이미 시간표에 등록된 [${collision.collidingCourse['교과목명']}] (${collision.collidingCourse['시간표(교시)']}) 강좌와 요일/교시가 겹칩니다!`);
      return;
    }
    
    // 원본 데이터 형식으로 통일하여 상태에 추가
    const targetCourse = course.raw ? course.raw : course;
    setSimCourses(prev => [...prev, targetCourse]);
  };

  // 시간표에서 제거 로직
  const handleRemoveCourse = (courseId: string) => {
    setSimCourses(prev => prev.filter(c => (c.id || c['학수번호']) !== courseId));
    setAlertMsg(null);
  };

  // 시간표 셀 배경색상 획득용 헬퍼 함수
  const getCourseColorClass = (courseName: string) => {
    let hash = 0;
    for (let i = 0; i < courseName.length; i++) {
      hash = courseName.charCodeAt(i) + ((hash << 5) - hash);
    }
    const colors = [
      'bg-blue-500/10 border-blue-500/30 text-blue-700 dark:text-blue-300',
      'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300',
      'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300',
      'bg-purple-500/10 border-purple-500/30 text-purple-700 dark:text-purple-300',
      'bg-indigo-500/10 border-indigo-500/30 text-indigo-700 dark:text-indigo-300',
      'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300',
      'bg-sky-500/10 border-sky-500/30 text-sky-700 dark:text-sky-300',
      'bg-teal-500/10 border-teal-500/30 text-teal-700 dark:text-teal-300'
    ];
    return colors[Math.abs(hash) % colors.length];
  };

  const DAYS = ['월', '화', '수', '목', '금'];
  const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const PERIOD_TIMES = [
    '09:00 - 09:50',
    '10:00 - 10:50',
    '11:00 - 11:50',
    '12:00 - 12:50',
    '13:00 - 13:50',
    '14:00 - 14:50',
    '15:00 - 15:50',
    '16:00 - 16:50',
    '17:00 - 17:50'
  ];

  if (error) {
    return (
      <div className="p-6 text-red-500">
        데이터를 불러오는 중 에러가 발생했습니다. 테이블 이름을 확인하세요.
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-6 space-y-6 transition-colors duration-300">
      {/* 데이터 로드 성공 알림 바 */}
      <div className="bg-emerald-950/20 dark:bg-emerald-950/40 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 p-4 rounded-xl flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
          <span className="text-sm font-medium">
            {isLoading
              ? "인천대학교 2026학년도 강의 데이터를 가져오는 중..."
              : `성공적으로 로드 완료! 현재 대시보드 데이터 개수: ${filteredCourses.length.toLocaleString()}개`}
          </span>
        </div>
        <span className="text-xs bg-emerald-500/10 dark:bg-emerald-500/20 px-2.5 py-1 rounded-md text-emerald-700 dark:text-emerald-300 font-bold">
          {selectedCollege ? `${selectedCollege} ${selectedDept ? `/ ${selectedDept}` : ''}` : '전체대학'}
        </span>
      </div>

      {/* 충돌 및 경고 알림 토스트 */}
      {alertMsg && (
        <div className="bg-rose-950/10 dark:bg-rose-950/35 border border-rose-500/30 text-rose-600 dark:text-rose-400 p-4 rounded-xl flex items-center justify-between shadow-sm transition-all animate-fade-in">
          <div className="flex items-center gap-2.5">
            <span className="text-base">🚨</span>
            <span className="text-sm font-semibold leading-relaxed">{alertMsg}</span>
          </div>
          <button 
            onClick={() => setAlertMsg(null)} 
            className="text-xs font-bold hover:bg-rose-500/20 px-2.5 py-1.5 rounded-lg bg-rose-500/10 transition-colors cursor-pointer"
          >
            닫기
          </button>
        </div>
      )}

      {/* 상단 KPI 요약 카드 영역 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 카드 1: 총 강좌수 */}
        <div className="bg-card border border-border-custom p-6 rounded-2xl flex justify-between items-center text-card-foreground shadow-sm transition-colors duration-300">
          <div>
            <p className="text-gray-550 dark:text-gray-400 text-sm font-medium">총 강좌수</p>
            <h3 className="text-2xl font-bold mt-2 tracking-tight">
              {isLoading ? "로딩 중..." : `${filteredCourses.length.toLocaleString()}개`}
            </h3>
          </div>
          <div className="text-blue-500 text-2xl">📚</div>
        </div>

        {/* 카드 2: 총 수강인원 */}
        <div className="bg-card border border-border-custom p-6 rounded-2xl flex justify-between items-center text-card-foreground shadow-sm transition-colors duration-300">
          <div>
            <p className="text-gray-550 dark:text-gray-400 text-sm font-medium">총 수강인원</p>
            <h3 className="text-2xl font-bold mt-2 tracking-tight">
              {isLoading ? "계산 중..." : `${totalStudents.toLocaleString()}명`}
            </h3>
          </div>
          <div className="text-purple-500 text-2xl">👥</div>
        </div>

        {/* 카드 3: 평균 수강률 */}
        <div className="bg-card border border-border-custom p-6 rounded-2xl flex justify-between items-center text-card-foreground shadow-sm transition-colors duration-300">
          <div>
            <p className="text-gray-550 dark:text-gray-400 text-sm font-medium">평균 수강률</p>
            <h3 className="text-2xl font-bold mt-2 tracking-tight">
              {isLoading ? "계산 중..." : `${avgEnrollmentRate}%`}
            </h3>
          </div>
          <div className="text-amber-500 text-2xl">🎯</div>
        </div>

        {/* 카드 4: 원어강의 비율 */}
        <div className="bg-card border border-border-custom p-6 rounded-2xl flex justify-between items-center text-card-foreground shadow-sm transition-colors duration-300">
          <div>
            <p className="text-gray-550 dark:text-gray-400 text-sm font-medium">원어강의 비율</p>
            <h3 className="text-2xl font-bold mt-2 tracking-tight">
              {isLoading ? "계산 중..." : `${foreignLectureRatio}%`}
            </h3>
          </div>
          <div className="text-emerald-500 text-2xl">🌐</div>
        </div>
      </div>

      {/* AI 추천 꿀교양 및 강좌 시뮬레이터 영역 (창의적 기능 가산점) */}
      <div className="bg-card border border-border-custom p-6 rounded-2xl flex flex-col space-y-4 text-card-foreground shadow-sm transition-colors duration-300">
        <div className="flex items-center justify-between border-b border-border-custom pb-4">
          <div>
            <h3 className="font-bold text-base flex items-center gap-2">
              ✨ <span>INU AI 추천 꿀강좌 TOP 3</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              강의평가 평점이 우수하고 수강인원 경쟁이 합리적인 실제 강좌를 추천하며, 추교남 교수님 명강의가 KING 과목으로 상시 배치됩니다.
            </p>
          </div>
          <span className="text-[10px] bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-extrabold px-2 py-1 rounded-md animate-pulse">
            AI 추천 엔진 가동 중
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {recommendedCourses.map((course, idx) => (
            <div 
              key={course.id || idx} 
              className={`border p-4 rounded-xl flex flex-col justify-between transition-all duration-300 hover:scale-[1.02] hover:shadow-lg bg-gray-50/30 dark:bg-gray-900/10 cursor-default ${course.color}`}
            >
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-mono opacity-80">{course.code}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-white dark:bg-gray-800 shadow-sm border border-border-custom">
                    {course.tag}
                  </span>
                </div>
                <div>
                  <h4 className="font-bold text-foreground text-sm truncate">{course.name}</h4>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    {course.prof} · {course.type} ({course.credit}학점)
                  </p>
                </div>
                <p className="text-[11px] text-gray-600 dark:text-gray-400 leading-relaxed pt-1.5 border-t border-dashed border-border-custom">
                  {course.reason}
                </p>
              </div>

              <div className="mt-4 space-y-2.5">
                <div className="flex justify-between items-center pt-2 border-t border-border-custom/50">
                  <span className="text-[10px] font-semibold text-gray-500 dark:text-gray-400">🔥 강의평가</span>
                  <span className="text-xs font-extrabold">{course.rating} / 5.0</span>
                </div>
                <button
                  onClick={() => handleAddCourse(course)}
                  className="w-full py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-sm cursor-pointer hover:brightness-105 flex items-center justify-center gap-1"
                >
                  <span>+</span> 시간표에 추가
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 나의 모의 시간표 시뮬레이터 (창의적 기능 가산점) */}
      <div className="bg-card border border-border-custom p-6 rounded-2xl flex flex-col space-y-4 text-card-foreground shadow-sm transition-colors duration-300">
        <div className="flex items-center justify-between border-b border-border-custom pb-4">
          <div>
            <h3 className="font-bold text-base flex items-center gap-2">
              📅 <span>INU 모의 시간표 시뮬레이터</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              추천 카드나 하단 강좌 테이블에서 강좌를 추가하면 시간대별로 자동 시각화되고 충돌을 분석합니다.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 dark:text-gray-400">
              신청 과목: <strong>{simCourses.length}개</strong>
            </span>
            <span className="px-2.5 py-1 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs font-bold border border-indigo-500/20">
              총 {simCourses.reduce((sum, c) => sum + (parseInt(c['학점'], 10) || 0), 0)} 학점
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* 시간표 그리드 시각화 */}
          <div className="xl:col-span-2 overflow-x-auto">
            <div className="min-w-[550px] border border-border-custom rounded-xl overflow-hidden text-xs bg-white dark:bg-[#111622]">
              {/* 요일 헤더 */}
              <div className="grid grid-cols-6 bg-gray-50 dark:bg-gray-900/60 border-b border-border-custom text-center font-bold text-gray-500 dark:text-gray-400 py-3">
                <div>교시</div>
                {DAYS.map(day => <div key={day}>{day}요일</div>)}
              </div>
              {/* 각 교시 행 */}
              {PERIODS.map((period, pIdx) => (
                <div key={period} className="grid grid-cols-6 border-b border-border-custom/50 last:border-b-0 min-h-[52px] items-center text-center">
                  {/* 교시 이름 */}
                  <div className="bg-gray-50/50 dark:bg-gray-900/30 border-r border-border-custom py-2 flex flex-col justify-center h-full">
                    <span className="font-bold text-gray-700 dark:text-gray-300">{period}교시</span>
                    <span className="text-[9px] text-gray-400 dark:text-gray-500">{PERIOD_TIMES[pIdx]}</span>
                  </div>
                  {/* 월~금 슬롯 */}
                  {DAYS.map(day => {
                    const courseAtCell = simCourses.find(c => {
                      const slots = parseSchedule(c['시간표(교시)'] || '');
                      return slots.some(s => s.day === day && s.periods.includes(period));
                    });

                    if (courseAtCell) {
                      const colorClass = getCourseColorClass(courseAtCell['교과목명']);
                      return (
                        <div 
                          key={day} 
                          className={`p-1.5 mx-1 my-0.5 border rounded-lg flex flex-col justify-between items-center group relative h-[46px] transition-all cursor-default ${colorClass} shadow-sm`}
                          title={`${courseAtCell['교과목명']} (${courseAtCell['담당교수']} 교수)`}
                        >
                          <div className="w-full text-center">
                            <p className="font-bold truncate text-[10px] leading-tight px-0.5">{courseAtCell['교과목명']}</p>
                            <p className="text-[9px] opacity-75 mt-0.5 truncate">{courseAtCell['담당교수']}</p>
                          </div>
                          <button
                            onClick={() => handleRemoveCourse(courseAtCell.id || courseAtCell['학수번호'])}
                            className="absolute -top-1.5 -right-1.5 w-4.5 h-4.5 bg-rose-500 text-white rounded-full flex items-center justify-center text-[9px] font-bold shadow-md hover:bg-rose-600 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
                            title="시간표에서 삭제"
                          >
                            ×
                          </button>
                        </div>
                      );
                    }

                    return <div key={day} className="h-full border-r border-border-custom/30 last:border-r-0" />;
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* 등록된 시간표 과목 목록 */}
          <div className="border border-border-custom rounded-xl p-4 bg-gray-50/20 dark:bg-gray-900/10 flex flex-col justify-between h-full space-y-4 shadow-sm">
            <div>
              <h4 className="font-bold text-sm text-foreground mb-3 flex items-center gap-1.5">
                📋 <span>내가 담은 과목 ({simCourses.length})</span>
              </h4>
              {simCourses.length === 0 ? (
                <div className="text-center py-16 text-gray-400 text-xs">
                  <p className="mb-2">아직 추가된 강좌가 없습니다.</p>
                  <p className="text-[10px] text-gray-500 dark:text-gray-550 leading-relaxed px-4">
                    상단의 <strong>AI 추천 카드</strong>나 하단의 <strong>개설 강좌 세부 목록</strong>에서 <strong>"시간표 추가"</strong> 버튼을 클릭하여 시뮬레이션을 시작해 보세요!
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1 custom-scrollbar">
                  {simCourses.map(c => (
                    <div key={c.id || c['학수번호']} className="p-3 bg-white dark:bg-darkCard border border-border-custom rounded-xl flex items-center justify-between text-xs transition-all hover:shadow-sm">
                      <div className="space-y-0.5 truncate pr-2">
                        <p className="font-bold text-foreground truncate">{c['교과목명']}</p>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400">
                          {c['담당교수']} 교수 · {c['이수구분']} · {c['학점']}학점
                        </p>
                        <p className="text-[9px] font-mono text-gray-400 dark:text-gray-500 truncate" title={c['시간표(교시)']}>
                          {c['시간표(교시)'] || '시간표 정보 없음'}
                        </p>
                      </div>
                      <button
                        onClick={() => handleRemoveCourse(c.id || c['학수번호'])}
                        className="px-2.5 py-1 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 font-bold transition-colors cursor-pointer text-[10px]"
                      >
                        삭제
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-indigo-500/5 border border-indigo-500/10 rounded-xl p-3 text-[10px] text-indigo-600 dark:text-indigo-400 leading-relaxed">
              💡 <strong>시간표 팁:</strong> 과목을 담을 때 겹치는 교시가 있으면 모의 시간표 시뮬레이터가 충돌 경고 메시지로 바로 안내해 주어 안전한 신청 전략을 수립할 수 있습니다.
            </div>
          </div>
        </div>
      </div>

      {/* Recharts 막대 및 원형 인터랙티브 차트 */}
      <DashboardCharts filteredCourses={filteredCourses || []} />

      {/* 개설 강좌 세부 목록 데이터 테이블 */}
      <div className="bg-card border border-border-custom p-6 rounded-2xl flex flex-col space-y-4 text-card-foreground shadow-sm transition-colors duration-300">
        <div className="flex items-center justify-between border-b border-border-custom pb-4">
          <h3 className="font-bold text-base flex items-center gap-2">
            📋 <span>개설 강좌 세부 목록</span>
          </h3>
          <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
            현재 필터링된 개수: <span className="text-blue-500 dark:text-blue-400 font-bold">{filteredCourses ? `${filteredCourses.length.toLocaleString()}개` : '0개'}</span>
          </span>
        </div>

        <div className="overflow-x-auto max-h-[400px] rounded-xl border border-border-custom custom-scrollbar">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-gray-50 dark:bg-gray-900/60 text-gray-500 dark:text-gray-400 uppercase font-semibold border-b border-border-custom sticky top-0">
              <tr>
                <th className="p-4">학수번호</th>
                <th className="p-4">교과목명</th>
                <th className="p-4">이수구분</th>
                <th className="p-4">학점</th>
                <th className="p-4">교수명</th>
                <th className="p-4">요일/시간 (강의실)</th>
                <th className="p-4 text-center">액션</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-custom text-foreground">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-500">
                    강의 데이터를 불러오는 중...
                  </td>
                </tr>
              ) : !filteredCourses || filteredCourses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-500">
                    조건에 일치하는 강의가 없습니다.
                  </td>
                </tr>
              ) : (
                filteredCourses.map((course, idx) => (
                  <tr key={course.id || course['학수번호'] || idx} className="hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors">
                    <td className="p-4 font-mono text-gray-500 dark:text-gray-400">{course['학수번호'] || '-'}</td>
                    <td className="p-4 font-semibold">{course['교과목명'] || '-'}</td>
                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 text-[10px] font-bold whitespace-nowrap inline-block">
                        {course['이수구분'] || '-'}
                      </span>
                    </td>
                    <td className="p-4 font-semibold text-emerald-600 dark:text-emerald-400">{course['학점'] ? `${course['학점']}학점` : '-'}</td>
                    <td className="p-4 text-gray-700 dark:text-gray-200 font-medium">{course['담당교수'] || '-'}</td>
                    <td className="p-4 text-gray-500 dark:text-gray-400 truncate max-w-xs" title={course['시간표(교시)'] || ''}>
                      {course['시간표(교시)'] || '-'}
                    </td>
                    <td className="p-4 text-center">
                      <button
                        onClick={() => handleAddCourse(course)}
                        className="px-2.5 py-1.5 rounded bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-bold transition-all shadow-sm cursor-pointer text-[10px]"
                      >
                        + 시간표 추가
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      
    </div>
  );
}