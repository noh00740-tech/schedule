'use client';

import React from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    LineChart, Line, PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';

interface DashboardChartsProps {
    filteredCourses: any[];
}

const COLORS = ['#00458C', '#0066CC', '#3399FF', '#66B2FF', '#99CCFF', '#CCE5FF', '#FF8042', '#FFBB28', '#00C49F'];

export function DashboardCharts({ filteredCourses }: DashboardChartsProps) {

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

    // 3. 수업방법 유형 분포 (대면, 비대면 등)
    const methodData = React.useMemo(() => {
        const counts: Record<string, number> = {};
        filteredCourses.forEach(c => {
            const method = c['수업방법'] || c['수업방법유형'] || c['수업방식'] || c['수업유형'] || c['수업구분'] || '대면';
            counts[method] = (counts[method] || 0) + 1;
        });
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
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
            <div className="bg-[#161B26] border border-gray-800 p-5 rounded-2xl">
                <h4 className="text-sm font-semibold text-gray-400 mb-4">📊 이수구분별 개설 강좌 수</h4>
                <div className="h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={completionTypeData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#222D3D" />
                            <XAxis dataKey="name" stroke="#9CA3AF" fontSize={12} />
                            <YAxis stroke="#9CA3AF" fontSize={12} />
                            <Tooltip contentStyle={{ backgroundColor: '#1F2937', borderColor: '#4B5563', color: '#fff' }} />
                            <Bar dataKey="value" name="강좌수" fill="#3399FF" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* 차트 2: 이수구분별 평균 수강인원 */}
            <div className="bg-[#161B26] border border-gray-800 p-5 rounded-2xl">
                <h4 className="text-sm font-semibold text-gray-400 mb-4">📈 이수구분별 평균 수강인원 분포</h4>
                <div className="h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={completionAvgStudentsData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#222D3D" />
                            <XAxis dataKey="name" stroke="#9CA3AF" fontSize={12} />
                            <YAxis stroke="#9CA3AF" fontSize={12} />
                            <Tooltip contentStyle={{ backgroundColor: '#1F2937', borderColor: '#4B5563', color: '#fff' }} />
                            <Line type="monotone" dataKey="평균수강인원" stroke="#FF8042" strokeWidth={3} activeDot={{ r: 6 }} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* 차트 3: 수업방법 유형 분포 */}
            <div className="bg-[#161B26] border border-gray-800 p-5 rounded-2xl">
                <h4 className="text-sm font-semibold text-gray-400 mb-4">🧩 수업방법 유형별 구성비</h4>
                <div className="h-[260px] flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie data={methodData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                                {methodData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip contentStyle={{ backgroundColor: '#1F2937', borderColor: '#4B5563', color: '#fff' }} />
                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* 차트 4: 학점 구성 비율 */}
            <div className="bg-[#161B26] border border-gray-800 p-5 rounded-2xl">
                <h4 className="text-sm font-semibold text-gray-400 mb-4">🍕 이수 학점별 분포</h4>
                <div className="h-[260px] flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie data={creditData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={{ fill: '#9CA3AF', fontSize: 11 }}>
                                {creditData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[(index + 3) % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip contentStyle={{ backgroundColor: '#1F2937', borderColor: '#4B5563', color: '#fff' }} />
                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* 차트 5: 요일별 수업 강좌 수 */}
            <div className="bg-[#161B26] border border-gray-800 p-5 rounded-2xl">
                <h4 className="text-sm font-semibold text-gray-400 mb-4">📅 요일별 배치 강좌 수 수량</h4>
                <div className="h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={dayData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#222D3D" />
                            <XAxis dataKey="name" stroke="#9CA3AF" fontSize={12} />
                            <YAxis stroke="#9CA3AF" fontSize={12} />
                            <Tooltip contentStyle={{ backgroundColor: '#1F2937', borderColor: '#4B5563', color: '#fff' }} />
                            <Area type="monotone" dataKey="value" name="강좌수" stroke="#00C49F" fill="#00C49F" fillOpacity={0.2} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* 차트 6: 수업 시간별(교시별) 강좌 수 */}
            <div className="bg-[#161B26] border border-gray-800 p-5 rounded-2xl">
                <h4 className="text-sm font-semibold text-gray-400 mb-4">⏱️ 교시별(1교시~9교시) 개설 현황</h4>
                <div className="h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={timeData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#222D3D" />
                            <XAxis dataKey="name" stroke="#9CA3AF" fontSize={11} />
                            <YAxis stroke="#9CA3AF" fontSize={12} />
                            <Tooltip contentStyle={{ backgroundColor: '#1F2937', borderColor: '#4B5563', color: '#fff' }} />
                            <Bar dataKey="value" name="강좌수" fill="#FFBB28" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

        </div>
    );
}
