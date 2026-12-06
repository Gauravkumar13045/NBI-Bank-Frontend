import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";

const EMPTY_TREND = [];

const formatMoney = (value) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(Number(value || 0));

const formatCompactMoney = (value) =>
    new Intl.NumberFormat("en-IN", {
        notation: "compact",
        maximumFractionDigits: 1,
    }).format(Number(value || 0));

function ChartTooltip({ active, payload, label }) {
    if (!active || !payload?.length) {
        return null;
    }

    return (
        <div className="rounded-xl border border-[#494133] bg-[#0f0f0f] px-4 py-3 shadow-[0_0_20px_rgba(216,180,92,0.12)]">
            <p className="mb-2 text-xs font-semibold text-white">{label}</p>
            {payload.map((entry) => (
                <div key={entry.dataKey} className="flex items-center justify-between gap-5 py-0.5">
                    <span className="flex items-center gap-2 text-xs text-gray-400">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
                        {entry.name}
                    </span>
                    <span className="text-xs font-semibold text-white">{formatMoney(entry.value)}</span>
                </div>
            ))}
        </div>
    );
}

function ChartLegend() {
    return (
        <div className="mb-3 flex flex-wrap items-center gap-5">
            <span className="flex items-center gap-2 text-xs text-gray-300">
                <span className="h-2 w-2 rounded-full bg-[#D8B45C]" />
                Income
            </span>
            <span className="flex items-center gap-2 text-xs text-gray-300">
                <span className="h-2 w-2 rounded-full bg-[#FF4D4D]" />
                Expenses
            </span>
        </div>
    );
}

export default function IncomeExpenseChart({
    data = EMPTY_TREND,
    chartType = "area",
    loading = false,
    available = true,
    periodLabel = "Last 30 days",
}) {
    const ChartComponent =
        chartType === "line" ? LineChart : chartType === "bar" ? BarChart : AreaChart;
    const hasActivity = data.some(
        (point) => Number(point.income) > 0 || Number(point.expense) > 0
    );

    return (
        <div className="rounded-lg border border-[#494133] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                    <p className="font-medium text-white">Income vs Expenses</p>
                    <p className="mt-1 text-xs text-gray-500">{periodLabel}</p>
                </div>
                <ChartLegend />
            </div>

            <div className="relative h-[280px] w-full sm:h-[320px]">
                <ResponsiveContainer width="100%" height="100%">
                    <ChartComponent data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                        {chartType === "area" && (
                            <defs>
                                <linearGradient id="analyticsIncomeGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#D8B45C" stopOpacity={0.4} />
                                    <stop offset="95%" stopColor="#D8B45C" stopOpacity={0} />
                                </linearGradient>
                                <linearGradient id="analyticsExpenseGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#FF4D4D" stopOpacity={0.28} />
                                    <stop offset="95%" stopColor="#FF4D4D" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                        )}
                        <CartesianGrid vertical={false} stroke="#242424" />
                        <XAxis
                            dataKey="label"
                            tick={{ fill: "#777", fontSize: 10 }}
                            axisLine={false}
                            tickLine={false}
                            minTickGap={18}
                        />
                        <YAxis
                            tick={{ fill: "#777", fontSize: 10 }}
                            axisLine={false}
                            tickLine={false}
                            tickFormatter={formatCompactMoney}
                            width={48}
                        />
                        <Tooltip content={<ChartTooltip />} />
                        {chartType === "line" ? (
                            <>
                                <Line
                                    type="monotone"
                                    dataKey="income"
                                    name="Income"
                                    stroke="#D8B45C"
                                    strokeWidth={2}
                                    dot={false}
                                    activeDot={{ r: 4 }}
                                />
                                <Line
                                    type="monotone"
                                    dataKey="expense"
                                    name="Expenses"
                                    stroke="#FF4D4D"
                                    strokeWidth={2}
                                    dot={false}
                                    activeDot={{ r: 4 }}
                                />
                            </>
                        ) : chartType === "bar" ? (
                            <>
                                <Bar dataKey="income" name="Income" fill="#D8B45C" radius={[3, 3, 0, 0]} />
                                <Bar dataKey="expense" name="Expenses" fill="#FF4D4D" radius={[3, 3, 0, 0]} />
                            </>
                        ) : (
                            <>
                                <Area
                                    type="monotone"
                                    dataKey="income"
                                    name="Income"
                                    stroke="#D8B45C"
                                    strokeWidth={2}
                                    fill="url(#analyticsIncomeGradient)"
                                    dot={false}
                                    activeDot={{ r: 4 }}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="expense"
                                    name="Expenses"
                                    stroke="#FF4D4D"
                                    strokeWidth={2}
                                    fill="url(#analyticsExpenseGradient)"
                                    dot={false}
                                    activeDot={{ r: 4 }}
                                />
                            </>
                        )}
                    </ChartComponent>
                </ResponsiveContainer>

                {!loading && !hasActivity && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <span className="rounded-full border border-white/10 bg-[#0f0f0f]/90 px-4 py-2 text-xs text-gray-400">
                            {available
                                ? "No completed transactions in this period"
                                : "Analytics unavailable"}
                        </span>
                    </div>
                )}
                {loading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-[#0f0f0f]/60">
                        <span className="text-xs text-gray-400">Loading analytics…</span>
                    </div>
                )}
            </div>
        </div>
    );
}
