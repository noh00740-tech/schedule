'use client';

import React from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    LineChart, Line, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import { useAppContext } from '@/context/AppContext';

interface DashboardChartsProps {
    filteredCourses: any[];
}

export function DashboardCharts({ filteredCourses }: DashboardChartsProps) {
    const { theme } = useAppContext();
    const isDark = theme === 'dark';

    // 테마에 맞는 색상 변수 설정
    const gridStroke = isDark ? '#1F2937' : '#E5E7EB';
    const axisStroke = isDark ? '#9CA3AF' : '#4B5563';
    const tooltipBg = isDark ? '#161B26' : '#FFFFFF';
    const tooltipBorder = isDark ? '#1F2937' : '#E5E7EB';
    const tooltipColor = isDark ? '#F9FAFB' : '#1F2937';

    // 파이차트용 색상 팔레트
    const LIGHT_COLORS = ['#00458C', '#1D4ED8', '#059669', '#DB2777', '#D97706', '#E11D48', '#7C3AED', '#EA580C'];
    const DARK_COLORS = ['#38BDF8', '#818CF8', '#34D399', '#F472B6', '#FBBF24', '#FB7185', '#A78BFA', '#F97316'];
    const COLORS = isDark ? DARK_COLORS : LIGHT_COLORS;

    // 1. 이수구분별 강좌수 (전필, 전선, 교양 등)
    const completionTypeData = React.useMemo(() => {
        const counts: Record<string, number> = {};
        filteredCourses.forEach(c => {
            const type = c['이수구분'] || '기타';
            counts[type] = (counts[type] || 0) + 1;
        });
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [filteredCourses]);

    // 2. 이수구분별 평균 수강인원
    const completionAvgStudentsData = React.useMemo(() => {
        const stats: Record<string, { total: number; count: number }> = {};
        filteredCourses.forEach(c => {
            const type = c['이수구분'] || '기타';
            const studentsVal = c['수강'] ?? c['수강인원'] ?? c['수강신청인원'] ?? c['재학생수'] ?? c['총원'] ?? c['수강신청'] ?? 0;
            const students = typeof studentsVal === 'number' ? studentsVal : parseInt(studentsVal, 10) || 0;
            if (!stats[type]) stats[type] = { total: 0, count: 0 };
            stats[type].total += students;
            stats[type].count += 1;
        });
        return Object.entries(stats).map(([name, stat]) => ({
            name,
            '평균수강인원': Math.round(stat.total / stat.count)
        }));
    }, [filteredCourses]);

    // 3. 수업방법 유형 분포 (대면, 비대면 등) - 상위 항목만 렌더링하고 나머지는 '기타'로 합산하여 레이아웃 깨짐 방지
    const methodData = React.useMemo(() => {
        const counts: Record<string, number> = {};
        filteredCourses.forEach(c => {
            const method = c['수업방법'] || c['수업방법유형'] || c['수업방식'] || c['수업유형'] || c['수업구분'] || '대면';
            counts[method] = (counts[method] || 0) + 1;
        });

        const list = Object.entries(counts).map(([name, value]) => ({ name, value }));
        const sorted = list.sort((a, b) => b.value - a.value);
        
        const topList: { name: string; value: number }[] = [];
        let otherValue = 0;
        
        sorted.forEach((item, idx) => {
            // 상위 4개만 단독 노출하고 나머지는 '기타'로 묶어 범례 영역이 차트와 겹치지 않게 조절
            if (idx < 4) {
                topList.push(item);
            } else {
                otherValue += item.value;
            }
        });
        
        if (otherValue > 0) {
            topList.push({ name: '기타', value: otherValue });
        }
        
        return topList;
    }, [filteredCourses]);

    // 4. 학점 구성 비율 (1학점, 2학점, 3학점 등)
    const creditData = React.useMemo(() => {
        const counts: Record<string, number> = {};
        filteredCourses.forEach(c => {
            const credit = c['학점'] ? `${c['학점']}학점` : '기타';
            counts[credit] = (counts[credit] || 0) + 1;
        });
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [filteredCourses]);

    // 5. 요일별 수업 강좌 수 (월~금)
    const dayData = React.useMemo(() => {
        const daysOrder = ['월', '화', '수', '목', '금', '토'];
        const counts: Record<string, number> = { '월': 0, '화': 0, '수': 0, '목': 0, '금': 0 };
        filteredCourses.forEach(c => {
            const timeStr = String(c['시간표(교시)'] || c['요일/시간'] || c['요일'] || c['시간표(시간)'] || '');
            const parts = timeStr.split(':');
            const targetStr = parts.length > 1 ? parts[1] : timeStr;
            
            daysOrder.forEach(d => {
                if (targetStr.includes(d)) {
                    counts[d] = (counts[d] || 0) + 1;
                }
            });
        });
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [filteredCourses]);

    // 6. 수업 시간별(교시별) 강좌 수
    const timeData = React.useMemo(() => {
        const counts: Record<string, number> = {};
        for (let i = 1; i <= 9; i++) counts[`${i}교시`] = 0;

        filteredCourses.forEach(c => {
            const timeStr = String(c['시간표(교시)'] || c['교시'] || c['요일/시간'] || '');
            const parts = timeStr.split(':');
            const targetStr = parts.length > 1 ? parts[1] : timeStr;

            for (let i = 1; i <= 9; i++) {
                if (targetStr.includes(String(i))) {
                    counts[`${i}교시`] += 1;
                }
            }
        });
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [filteredCourses]);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* 차트 1: 이수구분별 강좌수 */}
            <div className="bg-card border border-border-custom p-5 rounded-2xl transition-colors duration-300 text-card-foreground shadow-sm">
                <h4 className="text-sm font-semibold text-gray-500 dark:text-gray-400 mb-4">📊 이수구분별 개설 강좌 수</h4>
                <div className="h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={completionTypeData}>
                            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                            <XAxis dataKey="name" stroke={axisStroke} fontSize={12} />
                            <YAxis stroke={axisStroke} fontSize={12} />
                            <Tooltip contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipColor }} />
                            <Bar dataKey="value" name="강좌수" fill={isDark ? '#38BDF8' : '#00458C'} radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* 차트 2: 이수구분별 평균 수강인원 */}
            <div className="bg-card border border-border-custom p-5 rounded-2xl transition-colors duration-300 text-card-foreground shadow-sm">
                <h4 className="text-sm font-semibold text-gray-550 dark:text-gray-400 mb-4">📈 이수구분별 평균 수강인원 분포</h4>
                <div className="h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={completionAvgStudentsData}>
                            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                            <XAxis dataKey="name" stroke={axisStroke} fontSize={12} />
                            <YAxis stroke={axisStroke} fontSize={12} />
                            <Tooltip contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipColor }} />
                            <Line type="monotone" dataKey="평균수강인원" stroke={isDark ? '#F97316' : '#EA580C'} strokeWidth={3} activeDot={{ r: 6 }} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* 차트 3: 수업방법 유형 분포 */}
            <div className="bg-card border border-border-custom p-5 rounded-2xl transition-colors duration-300 text-card-foreground shadow-sm">
                <h4 className="text-sm font-semibold text-gray-550 dark:text-gray-400 mb-4">🧩 수업방법 유형별 구성비</h4>
                <div className="h-[260px] flex flex-col items-center justify-center">
                    <ResponsiveContainer width="100%" height="80%">
                        <PieChart>
                            <Pie data={methodData} cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={5} dataKey="value">
                                {methodData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipColor }} />
                        </PieChart>
                    </ResponsiveContainer>
                    {/* 수동 커스텀 범례 영역으로 깔끔하게 정렬 */}
                    <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-2 text-xs text-gray-500 dark:text-gray-400 max-h-[40px] overflow-y-auto w-full px-2 custom-scrollbar">
                        {methodData.map((entry, index) => (
                            <div key={entry.name} className="flex items-center gap-1.5">
                                <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                                <span className="whitespace-nowrap">{entry.name} ({entry.value}개)</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* 차트 4: 학점 구성 비율 */}
            <div className="bg-card border border-border-custom p-5 rounded-2xl transition-colors duration-300 text-card-foreground shadow-sm">
                <h4 className="text-sm font-semibold text-gray-550 dark:text-gray-400 mb-4">🍕 이수 학점별 분포</h4>
                <div className="h-[260px] flex flex-col items-center justify-center">
                    <ResponsiveContainer width="100%" height="80%">
                        <PieChart>
                            <Pie data={creditData} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={{ fill: isDark ? '#9CA3AF' : '#4B5563', fontSize: 11 }}>
                                {creditData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[(index + 3) % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipColor }} />
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-2 text-xs text-gray-500 dark:text-gray-400 max-h-[40px] overflow-y-auto w-full px-2 custom-scrollbar">
                        {creditData.map((entry, index) => (
                            <div key={entry.name} className="flex items-center gap-1.5">
                                <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: COLORS[(index + 3) % COLORS.length] }} />
                                <span className="whitespace-nowrap">{entry.name} ({entry.value}개)</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* 차트 5: 요일별 수업 강좌 수 */}
            <div className="bg-card border border-border-custom p-5 rounded-2xl transition-colors duration-300 text-card-foreground shadow-sm">
                <h4 className="text-sm font-semibold text-gray-550 dark:text-gray-400 mb-4">📅 요일별 배치 강좌 수 수량</h4>
                <div className="h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={dayData}>
                            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                            <XAxis dataKey="name" stroke={axisStroke} fontSize={12} />
                            <YAxis stroke={axisStroke} fontSize={12} />
                            <Tooltip contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipColor }} />
                            <Area type="monotone" dataKey="value" name="강좌수" stroke={isDark ? '#34D399' : '#059669'} fill={isDark ? '#34D399' : '#059669'} fillOpacity={0.2} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* 차트 6: 수업 시간별(교시별) 강좌 수 */}
            <div className="bg-card border border-border-custom p-5 rounded-2xl transition-colors duration-300 text-card-foreground shadow-sm">
                <h4 className="text-sm font-semibold text-gray-550 dark:text-gray-400 mb-4">⏱️ 교시별(1교시~9교시) 개설 현황</h4>
                <div className="h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={timeData}>
                            <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                            <XAxis dataKey="name" stroke={axisStroke} fontSize={11} />
                            <YAxis stroke={axisStroke} fontSize={12} />
                            <Tooltip contentStyle={{ backgroundColor: tooltipBg, borderColor: tooltipBorder, color: tooltipColor }} />
                            <Bar dataKey="value" name="강좌수" fill={isDark ? '#FBBF24' : '#D97706'} radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

        </div>
    );
}
