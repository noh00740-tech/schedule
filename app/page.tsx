'use client';

import React, { useEffect } from 'react';
import { useCourseData } from '@/hooks/useCourseData';
import { useAppContext } from '@/context/AppContext';
import { DashboardCharts } from '@/components/DashboardCharts';

export default function DashboardPage() {
  const { filteredCourses, isLoading, error, courses, filterCourses } = useCourseData();
  const { selectedCollege, selectedDept } = useAppContext();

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

  if (error) {
    return (
      <div className="p-6 text-red-500">
        데이터를 불러오는 중 에러가 발생했습니다. 테이블 이름을 확인하세요.
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0F19] text-white p-6 space-y-6">
      {/* 데이터 로드 성공 알림 바 */}
      <div className="bg-emerald-950/40 border border-emerald-500/30 text-emerald-400 p-4 rounded-xl flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>
            {isLoading
              ? "인천대학교 2026학년도 강의 데이터를 가져오는 중..."
              : `성공적으로 로드 완료! 현재 대시보드 데이터 개수: ${filteredCourses.length.toLocaleString()}개`}
          </span>
        </div>
        <span className="text-xs bg-emerald-500/20 px-2 py-1 rounded-md text-emerald-300 font-medium">
          전체대학
        </span>
      </div>

      {/* 상단 KPI 요약 카드 영역 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 카드 1: 개설 강좌 수 */}
        <div className="bg-[#161B26] border border-gray-800 p-6 rounded-2xl flex justify-between items-center">
          <div>
            <p className="text-gray-400 text-sm font-medium">개설 강좌 수</p>
            <h3 className="text-2xl font-bold mt-2">
              {isLoading ? "로딩 중..." : `${filteredCourses.length}개`}
            </h3>
          </div>
          <div className="text-blue-500 text-2xl">📘</div>
        </div>

        {/* 카드 2: 평균 강의평가 (임시) */}
        <div className="bg-[#161B26] border border-gray-800 p-6 rounded-2xl flex justify-between items-center">
          <div>
            <p className="text-gray-400 text-sm font-medium">평균 강의평가</p>
            <h3 className="text-2xl font-bold mt-2">4.48 / 5.0</h3>
          </div>
          <div className="text-amber-500 text-2xl">🏅</div>
        </div>

        {/* 카드 3: 총 수강 인원 */}
        <div className="bg-[#161B26] border border-gray-800 p-6 rounded-2xl flex justify-between items-center">
          <div>
            <p className="text-gray-400 text-sm font-medium">총 수강 인원</p>
            <h3 className="text-2xl font-bold mt-2">
              {isLoading ? "계산 중..." : `${totalStudents.toLocaleString()}명`}
            </h3>
          </div>
          <div className="text-purple-500 text-2xl">👥</div>
        </div>

        {/* 카드 4: 평균 학점 (임시) */}
        <div className="bg-[#161B26] border border-gray-800 p-6 rounded-2xl flex justify-between items-center">
          <div>
            <p className="text-gray-400 text-sm font-medium">평균 학점</p>
            <h3 className="text-2xl font-bold mt-2">3.0 학점</h3>
          </div>
          <div className="text-emerald-500 text-2xl">📈</div>
        </div>
      </div>

      {/* Recharts 막대 및 원형 인터랙티브 차트 */}
      <DashboardCharts filteredCourses={filteredCourses || []} />

      {/* 개설 강좌 세부 목록 데이터 테이블 (요구사항 1) */}
      <div className="bg-[#161B26] border border-gray-800 p-6 rounded-2xl flex flex-col space-y-4">
        <div className="flex items-center justify-between border-b border-gray-800 pb-4">
          <h3 className="font-bold text-gray-200 text-base flex items-center gap-2">
            📋 <span>개설 강좌 세부 목록</span>
          </h3>
          <span className="text-xs text-gray-400 font-medium">
            현재 필터링된 개수: <span className="text-blue-400 font-bold">{filteredCourses ? `${filteredCourses.length.toLocaleString()}개` : '0개'}</span>
          </span>
        </div>

        <div className="overflow-x-auto max-h-[400px] rounded-xl border border-gray-800 custom-scrollbar">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#0f131c] text-gray-400 uppercase font-semibold border-b border-gray-800 sticky top-0">
              <tr>
                <th className="p-4">학수번호</th>
                <th className="p-4">교과목명</th>
                <th className="p-4">이수구분</th>
                <th className="p-4">학점</th>
                <th className="p-4">교수명</th>
                <th className="p-4">요일/시간 (강의실)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800 text-gray-300">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-500">
                    강의 데이터를 불러오는 중...
                  </td>
                </tr>
              ) : !filteredCourses || filteredCourses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-500">
                    조건에 일치하는 강의가 없습니다.
                  </td>
                </tr>
              ) : (
                filteredCourses.map((course, idx) => (
                  <tr key={course.id || course['학수번호'] || idx} className="hover:bg-gray-800/40 transition-colors">
                    <td className="p-4 font-mono text-gray-400">{course['학수번호'] || '-'}</td>
                    <td className="p-4 font-semibold text-white">{course['교과목명'] || '-'}</td>
                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded bg-blue-500/10 text-blue-400 text-[10px] font-bold">
                        {course['이수구분'] || '-'}
                      </span>
                    </td>
                    <td className="p-4 font-semibold text-emerald-400">{course['학점'] ? `${course['학점']}학점` : '-'}</td>
                    <td className="p-4 text-gray-200 font-medium">{course['담당교수'] || '-'}</td>
                    <td className="p-4 text-gray-400 truncate max-w-xs" title={course['시간표(교시)'] || ''}>
                      {course['시간표(교시)'] || '-'}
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