'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

type Theme = 'light' | 'dark';
type ViewMode = 'dashboard' | 'ai-analysis';

interface AppContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  selectedCollege: string;
  setSelectedCollege: (college: string) => void;
  selectedDept: string;
  setSelectedDept: (dept: string) => void;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // 테마 상태 (기본값: 'light')
  const [theme, setThemeState] = useState<Theme>('light');
  
  // 대학 및 학과 선택 상태
  const [selectedCollege, setSelectedCollege] = useState<string>('');
  const [selectedDept, setSelectedDept] = useState<string>('');
  
  // 뷰 모드 상태 (대시보드 또는 AI 분석)
  const [viewMode, setViewMode] = useState<ViewMode>('dashboard');

  // 테마 상태가 변경될 때 HTML class 조작
  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // 로컬 스토리지 또는 시스템 테마 설정을 감지하여 초기 테마 세팅
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as Theme | null;
    if (savedTheme) {
      setThemeState(savedTheme);
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setThemeState('dark');
    }
  }, []);

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    localStorage.setItem('theme', newTheme);
  };

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
  };

  // 대학을 변경할 때 학과 선택은 초기화
  const handleSelectCollege = (college: string) => {
    setSelectedCollege(college);
    setSelectedDept('');
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        selectedCollege,
        setSelectedCollege: handleSelectCollege,
        selectedDept,
        setSelectedDept,
        viewMode,
        setViewMode,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
