import { useEffect, useRef } from "react";
import { ArcElement, Chart, DoughnutController, Tooltip } from "chart.js";

Chart.register(ArcElement, DoughnutController, Tooltip);

const EMPTY_CATEGORIES = [];
const FALLBACK_COLORS = [
    "#D8B45C",
    "#ef4444",
    "#f97316",
    "#8b5cf6",
    "#22c55e",
    "#3b82f6",
    "#ec4899",
    "#14b8a6",
    "#a78bfa",
    "#6b7280",
];

const formatMoney = (amount) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(Number(amount || 0));

export default function DounutChart({
    categories = EMPTY_CATEGORIES,
    total = 0,
    periodLabel = "Last 30 days",
    loading = false,
}) {
    const chartRef = useRef(null);
    const chartInstance = useRef(null);

    useEffect(() => {
        if (!chartRef.current) {
            return undefined;
        }

        chartInstance.current = new Chart(chartRef.current, {
            type: "doughnut",
            data: {
                labels: [],
                datasets: [{
                    data: [],
                    backgroundColor: [],
                    borderColor: "#0f0f0f",
                    borderWidth: 3,
                    hoverOffset: 8,
                }],
            },
            options: {
                cutout: "72%",
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        enabled: true,
                        backgroundColor: "#000000",
                        borderColor: "#d8b45c",
                        borderWidth: 1,
                        callbacks: {
                            label: (context) =>
                                `${context.label}: ${formatMoney(context.raw)}`,
                        },
                    },
                },
                animation: { duration: 450 },
            },
        });

        return () => {
            chartInstance.current?.destroy();
            chartInstance.current = null;
        };
    }, []);

    useEffect(() => {
        if (!chartInstance.current) {
            return;
        }

        chartInstance.current.data.labels = categories.map((item) => item.name);
        chartInstance.current.data.datasets[0].data = categories.map((item) =>
            Number(item.amount || 0)
        );
        chartInstance.current.data.datasets[0].backgroundColor = categories.map(
            (item, index) => item.color || FALLBACK_COLORS[index % FALLBACK_COLORS.length]
        );
        chartInstance.current.update();
    }, [categories]);

    return (
        <div className="flex h-full w-full flex-col rounded-2xl border border-[#494133] bg-[#0f0f0f] p-5">
            <div className="mb-3 flex items-start justify-between gap-3">
                <div>
                    <p className="text-sm font-semibold tracking-widest text-white">
                        CATEGORY BREAKDOWN
                    </p>
                    <p className="mt-1 text-xs text-gray-500">{periodLabel} · expenses</p>
                </div>
                <span className="rounded-full border border-[#d8b45c]/25 bg-[#d8b45c]/10 px-2.5 py-1 text-[10px] font-medium text-[#d8b45c]">
                    Live
                </span>
            </div>

            <div className="relative mx-auto my-3 h-48 w-48 max-w-full">
                <canvas ref={chartRef} aria-label="Expense categories chart" role="img" />
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-[10px] tracking-wider text-gray-500">TOTAL SPEND</span>
                    <span className="mt-1 text-lg font-bold text-white">
                        {total == null
                            ? loading
                                ? "Loading…"
                                : "Unavailable"
                            : formatMoney(total)}
                    </span>
                </div>
            </div>

            {loading ? (
                <p className="py-4 text-center text-xs text-gray-500">Loading category data…</p>
            ) : categories.length === 0 ? (
                <p className="py-4 text-center text-xs text-gray-500">
                    {total == null
                        ? "Analytics unavailable."
                        : "No completed expenses in this period."}
                </p>
            ) : (
                <div className="mt-2 flex flex-col gap-3">
                    {categories.map((category, index) => {
                        const color =
                            category.color || FALLBACK_COLORS[index % FALLBACK_COLORS.length];

                        return (
                            <div key={category.name} className="flex items-center gap-2">
                                <span
                                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                                    style={{ backgroundColor: color }}
                                />
                                <div className="min-w-0 flex-1">
                                    <div className="mb-1 flex items-center justify-between gap-2">
                                        <span className="truncate text-xs text-gray-200">
                                            {category.name}
                                        </span>
                                        <span className="whitespace-nowrap text-[11px] text-gray-400">
                                            {formatMoney(category.amount)}
                                        </span>
                                    </div>
                                    <div className="h-1.5 w-full rounded-full bg-[#222]">
                                        <div
                                            className="h-1.5 rounded-full transition-all duration-500"
                                            style={{
                                                width: `${Math.min(Number(category.percentage || 0), 100)}%`,
                                                backgroundColor: color,
                                            }}
                                        />
                                    </div>
                                </div>
                                <span className="w-10 shrink-0 text-right text-[10px] text-gray-500">
                                    {Number(category.percentage || 0).toFixed(0)}%
                                </span>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
