'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/utils/supabase/client';
import { useAppContext } from '@/context/AppContext';

export function useCourseData() {
  const [courses, setCourses] = useState<any[]>([]);
  const [filteredCourses, setFilteredCourses] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<any>(null);

  const { selectedCollege, selectedDept } = useAppContext();

  useEffect(() => {
    let isMounted = true;

    async function fetchAllCourses() {
      try {
        setIsLoading(true);
        console.log("Supabase 전체 데이터 순차 요청 시작...");

        let allData: any[] = [];
        let from = 0;
        let to = 999;
        let hasMore = true;

        // Supabase의 1000행 제한 벽을 깨기 위해, 데이터가 없을 때까지 1000개씩 계속 반복해서 긁어옵니다.
        while (hasMore) {
          const { data, error: fetchError } = await supabase
            .from('Schedule of Classes')
            .select('*')
            .range(from, to); // 0~999, 1000~1999, 2000~2999 순으로 요청

          if (fetchError) throw fetchError;

          if (data && data.length > 0) {
            allData = [...allData, ...data];

            // 가져온 데이터가 1000개보다 적다면 뒤에 더이상 데이터가 없다는 뜻이므로 반복문을 종료합니다.
            if (data.length < 1000) {
              hasMore = false;
            } else {
              from += 1000;
              to += 1000;
            }
          } else {
            hasMore = false;
          }
        }

        if (isMounted) {
          console.log("Supabase 전체 데이터 로드 완료! 총 합산 개수:", allData.length);
          setCourses(allData);
          setFilteredCourses(allData);
        }
      } catch (err: any) {
        console.error("Supabase 전체 데이터 로딩 에러:", err);
        if (isMounted) setError(err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    fetchAllCourses();

    return () => {
      isMounted = false;
    };
  }, []);

  // 사이드바 필터용 함수 (useCallback으로 안전하게 보호)
  const filterCourses = useCallback((college: string, department: string) => {
    setCourses((prevCourses) => {
      if (!college && !department) {
        setFilteredCourses(prevCourses);
        return prevCourses;
      }

      const filtered = prevCourses.filter((course) => {
        // 대학(원) 매칭
        const matchCollege = college 
          ? course['대학(원)'] === college || course['대학'] === college 
          : true;
          
        // 소속학과 매칭 (인천대 데이터의 실제 컬럼명 '학과(부)' 및 '소속' 추가 연동)
        const matchDept = department 
          ? course['소속학과'] === department || 
            course['학과'] === department || 
            course['학과(부)'] === department || 
            course['소속'] === department
          : true;
          
        return matchCollege && matchDept;
      });

      setFilteredCourses(filtered);
      return prevCourses;
    });
  }, []);

  // 사이드바 선택 상태(selectedCollege, selectedDept) 변경 시 실시간 필터 연동 자동 트리거
  useEffect(() => {
    if (courses.length > 0) {
      filterCourses(selectedCollege, selectedDept);
    }
  }, [selectedCollege, selectedDept, courses, filterCourses]);

  return {
    courses,
    filteredCourses,
    isLoading,
    error,
    filterCourses
  };
}