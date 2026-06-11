export interface College {
  id: string;
  name: string;
  departments: string[];
}

/**
 * 인천대학교 대학(학부) 및 소속 학과 데이터 계층 구조
 * 
 * * 팁: 각 대학 객체 블록(대괄호 { } 범위) 단위로 복사하거나, 
 *   드래그 후 Alt + Up/Down 단축키를 사용하여 순서를 쉽게 변경할 수 있습니다.
 */
export const INU_COLLEGES: College[] = [
  {
    id: 'humanities',
    name: '인문대학',
    departments: ['국어국문학과', '영어영문학과', '독어독문학과', '불어불문학과', '일어일문학과', '중어중문학과']
  },
  {
    id: 'natural-sciences',
    name: '자연과학대학',
    departments: ['수학과', '물리학과', '화학과', '패션산업학과']
  },
  {
    id: 'social-sciences',
    name: '사회과학대학',
    departments: ['사회복지학과', '미디어커뮤니케이션학과', '문헌정보학과', '창의인재개발학과']
  },
  {
    id: 'engineering',
    name: '공과대학',
    departments: ['기계공학과', '전기공학과', '전자공학과', '산업경영공학과', '신소재공학과', '안전공학과', '화학공학과']
  },
  {
    id: 'it',
    name: '정보기술대학',
    departments: ['컴퓨터공학부', '정보통신공학과', '임베디드시스템공학과']
  },
  {
    id: 'business',
    name: '경영대학',
    departments: ['경영학부', '세무회계학과']
  }
];
